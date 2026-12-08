import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import AvailabilityBlock from "../models/AvailabilityBlock.js";
import Product from "../models/Product.js";
import User from "../models/User.js";
import Dispute from "../models/Dispute.js";
import Order from "../models/Order.js";
import { getPaymentProvider } from "../services/payments/index.js";
import { recordSellerFee } from "../services/fee.service.js";
import { getSetting, resolveCommissionRate } from "../services/settings.service.js";
import { notifyUser } from "../services/notification.service.js";
import { formatDualDate } from "../utils/ethiopianCalendar.js";
import { convertEtbPrices } from "../utils/currency.js";
import logger from "../utils/logger.js";

const DAY_MS = 24 * 60 * 60 * 1000;

const generateBookingNumber = () => {
  const d = new Date();
  const yy = d.getFullYear().toString().slice(-2);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `RENT-${yy}${mm}${dd}-${rand}`;
};

const addDays = (date, days) => new Date(new Date(date).getTime() + days * DAY_MS);

/**
 * Check if any booking or availability block overlaps [start, end] (including buffer days).
 */
const checkAvailabilityConflict = async ({
  listingId,
  variantId = null,
  startDate,
  endDate,
  bufferDays = 0,
  excludeBookingId = null,
  session = null,
}) => {
  const bufferedStart = addDays(startDate, -bufferDays);
  const bufferedEnd = addDays(endDate, bufferDays);

  const blockQuery = {
    listing: listingId,
    startDate: { $lte: bufferedEnd },
    endDate: { $gte: bufferedStart },
  };
  if (variantId) {
    blockQuery.$or = [{ variantId }, { variantId: null }];
  }
  if (excludeBookingId) {
    blockQuery.bookingId = { $ne: excludeBookingId };
  }

  const bookingQuery = {
    listing: listingId,
    status: {
      $in: ["requested", "approved", "paid", "handed_over", "active", "return_due"],
    },
    startDate: { $lte: bufferedEnd },
    endDate: { $gte: bufferedStart },
  };
  if (variantId) bookingQuery.variantId = variantId;
  if (excludeBookingId) bookingQuery._id = { $ne: excludeBookingId };

  const [conflictBlock, conflictBooking] = await Promise.all([
    AvailabilityBlock.findOne(blockQuery).session(session),
    Booking.findOne(bookingQuery).session(session),
  ]);

  return Boolean(conflictBlock || conflictBooking);
};

/**
 * Helper to execute a callback inside a MongoDB transaction if supported,
 * or directly if running against standalone MongoDB.
 */
const runWithOptionalTransaction = async (fn) => {
  if (mongoose.connection.readyState !== 1) {
    return fn(null);
  }
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } catch (err) {
    // Fallback if MongoDB is standalone (no replica set)
    if (
      err.message?.includes("Transaction numbers are only allowed on a replica set") ||
      err.code === 20
    ) {
      return fn(null);
    }
    throw err;
  } finally {
    await session.endSession();
  }
};

/**
 * POST /api/v1/bookings (FR-18..FR-22, BR-9, BR-18)
 */
export const createBooking = async (req, res, next) => {
  try {
    const {
      listingId,
      variantId = null,
      startDate,
      endDate,
      deliveryType = "pickup",
      deliveryArea = "",
      deliveryAddress = null,
      paymentMethod = "cash",
      idempotencyKey,
    } = req.body;

    if (!listingId || !startDate || !endDate) {
      return res.status(400).json({
        success: false,
        error: "listingId, startDate, and endDate are required",
      });
    }

    if (idempotencyKey) {
      const existing = await Booking.findOne({ idempotencyKey });
      if (existing) {
        return res.json({ success: true, data: existing, idempotent: true });
      }
    }

    // BR-9: Renter with unpaid damage/late balance cannot make new bookings
    const renter = await User.findById(req.user.id);
    if ((renter?.renterReliability?.unpaidBalance || 0) > 0) {
      return res.status(403).json({
        success: false,
        error: `Cannot create booking while you have an unpaid damage or late balance of ${renter.renterReliability.unpaidBalance} ETB`,
      });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
      return res.status(400).json({ success: false, error: "Invalid rental date range" });
    }

    const days = Math.max(1, Math.ceil((end - start) / DAY_MS) + 1);

    // BR-18: Rentals only within seller's local delivery area (no international shipping)
    if (
      deliveryAddress?.country &&
      deliveryAddress.country.trim().toLowerCase() !== "ethiopia"
    ) {
      return res.status(400).json({
        success: false,
        error: "Rentals are only offered within the seller's local delivery area",
      });
    }

    const product = await Product.findById(listingId);
    if (!product || !product.isActive || product.moderationStatus !== "approved") {
      return res.status(404).json({ success: false, error: "Rentable listing not found" });
    }
    if (!["rent", "both"].includes(product.mode)) {
      return res.status(400).json({ success: false, error: "Listing is not available for rent" });
    }

    const seller = await User.findById(product.seller).select("sellerProfile.vacationMode");
    if (seller?.sellerProfile?.vacationMode?.enabled) {
      return res.status(400).json({
        success: false,
        error: "Seller is currently on vacation mode and not accepting bookings",
      });
    }

    const terms = product.rentalTerms || {};
    if (days < (terms.minDays || 1) || days > (terms.maxDays || 30)) {
      return res.status(400).json({
        success: false,
        error: `Rental duration must be between ${terms.minDays || 1} and ${terms.maxDays || 30} days`,
      });
    }

    let dailyRate = terms.dailyRate || 0;
    if (variantId) {
      const variant = product.variants?.id(variantId);
      if (!variant) {
        return res.status(404).json({ success: false, error: "Selected variant not found" });
      }
      if (variant.rentalPricePerDay !== undefined && variant.rentalPricePerDay !== null) {
        dailyRate = variant.rentalPricePerDay;
      }
    }

    let rentalFee = dailyRate * days;
    if (terms.weeklyRate && days >= 7) {
      const weeks = Math.floor(days / 7);
      const remDays = days % 7;
      rentalFee = weeks * terms.weeklyRate + remDays * dailyRate;
    }

    const cleaningFee = terms.cleaningFee || 0;
    const deposit = terms.deposit || 0;

    let deliveryFee = 0;
    if (deliveryType === "delivery" && deliveryArea && product.deliveryOptions?.localDelivery?.areas?.length) {
      const matched = product.deliveryOptions.localDelivery.areas.find(
        (a) => a.name?.toLowerCase() === deliveryArea.toLowerCase(),
      );
      if (matched) deliveryFee = matched.fee || 0;
    }

    const feeRate = await resolveCommissionRate({
      sellerId: product.seller,
      categoryId: product.categoryId,
    });
    // BR-6: platform fee is on the rental fee, NOT on deposit
    const platformFee = Math.round((rentalFee + cleaningFee) * feeRate * 100) / 100;
    const total = rentalFee + cleaningFee + deliveryFee + deposit;

    const bookingMode = terms.bookingMode || "request";
    const initialStatus = bookingMode === "instant" ? "approved" : "requested";
    const approvalHours = terms.approvalTimeoutHours || 24;
    const approvalDeadline =
      bookingMode === "request" ? new Date(Date.now() + approvalHours * 3600 * 1000) : null;

    const createdBooking = await runWithOptionalTransaction(async (session) => {
      const hasConflict = await checkAvailabilityConflict({
        listingId,
        variantId,
        startDate: start,
        endDate: end,
        bufferDays: terms.bufferDays || 0,
        session,
      });

      if (hasConflict) {
        const conflictErr = new Error("Selected dates overlap with an existing booking, buffer, or blocked dates");
        conflictErr.statusCode = 409;
        throw conflictErr;
      }

      const [booking] = await Booking.create(
        [
          {
            bookingNumber: generateBookingNumber(),
            renter: req.user.id,
            seller: product.seller,
            listing: product._id,
            variantId: variantId || null,
            startDate: start,
            endDate: end,
            days,
            rentalFee,
            cleaningFee,
            deliveryFee,
            platformFee,
            feeRate,
            deposit,
            depositStatus: "agreed",
            lateFeePerDay: terms.lateFeePerDay || 0,
            total,
            bookingMode,
            approvalDeadline,
            paymentMethod,
            status: initialStatus,
            deliveryType,
            deliveryArea,
            deliveryAddress,
            rentToBuy: {
              eligible: Boolean(terms.rentToBuyEnabled),
              creditedAmount: terms.rentToBuyEnabled
                ? Math.round(rentalFee * ((terms.rentToBuyCreditPercent || 50) / 100))
                : 0,
            },
            idempotencyKey: idempotencyKey || undefined,
            history: [
              {
                status: initialStatus,
                actor: req.user.id,
                note:
                  bookingMode === "instant"
                    ? "Instant booking approved"
                    : "Booking request submitted",
              },
            ],
          },
        ],
        { session },
      );

      // Reserve calendar dates & buffer
      const buffer = terms.bufferDays || 0;
      await AvailabilityBlock.create(
        [
          {
            listing: product._id,
            variantId: variantId || null,
            startDate: addDays(start, -buffer),
            endDate: addDays(end, buffer),
            reason: "booking",
            bookingId: booking._id,
            createdBy: req.user.id,
            note: `Booking #${booking.bookingNumber}`,
          },
        ],
        { session },
      );

      return booking;
    });

    // Create simulated payment record for rental + deposit
    const payment = await getPaymentProvider("simulated").createPaymentRecord({
      refType: "booking",
      refId: createdBooking._id,
      milestone: "full",
      payer: req.user.id,
      payee: product.seller,
      method: paymentMethod,
      amount: total,
      currency: "ETB",
      idempotencyKey: idempotencyKey ? `pay:${idempotencyKey}` : undefined,
    });

    await notifyUser({
      recipient: product.seller,
      sender: req.user.id,
      type: "booking",
      title: bookingMode === "instant" ? "New Instant Rental Booking" : "New Rental Request",
      message: `Booking #${createdBooking.bookingNumber} for "${product.title}" (${days} days).`,
      data: { bookingId: createdBooking._id, status: createdBooking.status },
    });

    const rates = await getSetting("exchangeRates");

    res.status(201).json({
      success: true,
      message:
        bookingMode === "instant"
          ? "Booking confirmed! Proceed with payment."
          : "Booking request submitted for seller approval",
      data: {
        booking: createdBooking,
        payment,
        dates: {
          start: formatDualDate(start),
          end: formatDualDate(end),
        },
        totalConverted: convertEtbPrices(total, rates),
      },
    });
  } catch (error) {
    logger.error("Create booking error:", error);
    next(error);
  }
};

export const getBookings = async (req, res, next) => {
  try {
    const { role = "renter", status, page = 1, limit = 20 } = req.query;
    const query = {};
    if (role === "seller") query.seller = req.user.id;
    else if (role === "all") query.$or = [{ renter: req.user.id }, { seller: req.user.id }];
    else query.renter = req.user.id;

    if (status) query.status = status;

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const [bookings, total] = await Promise.all([
      Booking.find(query)
        .populate("listing", "title titleAm images rentalTerms replacementValue")
        .populate("renter", "username fullName phone avatar renterReliability")
        .populate("seller", "username fullName phone sellerProfile.shopName sellerProfile.acceptedPaymentMethods")
        .sort("-createdAt")
        .limit(parseInt(limit, 10))
        .skip(skip),
      Booking.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: bookings,
      pagination: {
        total,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        pages: Math.ceil(total / parseInt(limit, 10)),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate("listing", "title titleAm images rentalTerms replacementValue deliveryOptions")
      .populate("renter", "username fullName phone email renterReliability")
      .populate("seller", "username fullName phone sellerProfile.shopName sellerProfile.acceptedPaymentMethods");

    if (!booking) {
      return res.status(404).json({ success: false, error: "Booking not found" });
    }
    if (
      booking.renter._id.toString() !== req.user.id &&
      booking.seller._id.toString() !== req.user.id &&
      !req.user.isAdmin
    ) {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }

    res.json({
      success: true,
      data: {
        ...booking.toObject(),
        datesDual: {
          start: formatDualDate(booking.startDate),
          end: formatDualDate(booking.endDate),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/v1/bookings/:id/approve (FR-21)
 */
export const respondToBooking = async (req, res, next) => {
  try {
    const { action = "approve", note = "" } = req.body;
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ success: false, error: "Booking not found" });
    }
    if (booking.seller.toString() !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json({ success: false, error: "Only the seller can approve or decline" });
    }
    if (booking.status !== "requested") {
      return res.status(400).json({
        success: false,
        error: `Booking cannot be responded to in status '${booking.status}'`,
      });
    }

    if (action === "decline") {
      booking.status = "cancelled";
      booking.cancelledAt = new Date();
      booking.cancellationReason = note || "Declined by seller";
      await AvailabilityBlock.deleteMany({ bookingId: booking._id });
    } else {
      booking.status = "approved";
    }

    booking.history.push({
      status: booking.status,
      actor: req.user.id,
      note: note || (action === "decline" ? "Booking declined" : "Booking approved"),
    });
    await booking.save();

    await notifyUser({
      recipient: booking.renter,
      sender: req.user.id,
      type: "booking",
      title: action === "decline" ? "Booking Declined" : "Booking Approved",
      message:
        action === "decline"
          ? `Your booking #${booking.bookingNumber} was declined.`
          : `Your booking #${booking.bookingNumber} was approved! Please submit payment.`,
      data: { bookingId: booking._id, status: booking.status },
    });

    res.json({ success: true, data: booking });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/v1/bookings/:id/handover (FR-24)
 */
export const recordHandover = async (req, res, next) => {
  try {
    const { photos = [], notes = "" } = req.body;
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ success: false, error: "Booking not found" });
    }

    const isSeller = booking.seller.toString() === req.user.id;
    const isRenter = booking.renter.toString() === req.user.id;
    if (!isSeller && !isRenter && !req.user.isAdmin) {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }

    if (!["paid", "handed_over", "approved"].includes(booking.status)) {
      return res.status(400).json({
        success: false,
        error: "Booking must be paid before handover",
      });
    }

    if (isSeller) {
      booking.handoverChecklist.sellerPhotos = [
        ...(booking.handoverChecklist.sellerPhotos || []),
        ...photos,
      ];
      booking.handoverChecklist.sellerConfirmedAt = new Date();
    }
    if (isRenter) {
      booking.handoverChecklist.buyerPhotos = [
        ...(booking.handoverChecklist.buyerPhotos || []),
        ...photos,
      ];
      booking.handoverChecklist.buyerConfirmedAt = new Date();
    }
    if (notes) booking.handoverChecklist.notes = notes;

    if (booking.handoverChecklist.sellerConfirmedAt && booking.handoverChecklist.buyerConfirmedAt) {
      booking.handoverChecklist.completedAt = new Date();
      booking.status = "active";
    } else {
      booking.status = "handed_over";
    }

    booking.history.push({
      status: booking.status,
      actor: req.user.id,
      note: "Handover checklist updated",
    });
    await booking.save();

    res.json({ success: true, data: booking });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/v1/bookings/:id/return (FR-24, FR-58, BR-3)
 */
export const recordReturn = async (req, res, next) => {
  try {
    const { photos = [], notes = "", returnLogistics } = req.body;
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ success: false, error: "Booking not found" });
    }

    const isSeller = booking.seller.toString() === req.user.id;
    const isRenter = booking.renter.toString() === req.user.id;
    if (!isSeller && !isRenter && !req.user.isAdmin) {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }

    if (isSeller) {
      booking.returnChecklist.sellerPhotos = [
        ...(booking.returnChecklist.sellerPhotos || []),
        ...photos,
      ];
    }
    if (isRenter) {
      booking.returnChecklist.buyerPhotos = [
        ...(booking.returnChecklist.buyerPhotos || []),
        ...photos,
      ];
    }
    if (notes) booking.returnChecklist.notes = notes;
    if (returnLogistics) booking.returnLogistics = { ...booking.returnLogistics, ...returnLogistics };

    booking.returnChecklist.returnedAt = new Date();
    booking.status = "returned";

    // BR-3: Inspection window (default 48h configurable by admin)
    const rentalDefaults = await getSetting("rentalDefaults");
    const windowHours = rentalDefaults?.inspectionWindowHours || 48;
    booking.inspection.deadline = new Date(Date.now() + windowHours * 3600 * 1000);

    booking.history.push({
      status: "returned",
      actor: req.user.id,
      note: "Item returned; awaiting seller inspection",
    });
    await booking.save();

    await notifyUser({
      recipient: booking.seller,
      sender: req.user.id,
      type: "rental",
      title: "Rental Item Returned",
      message: `Booking #${booking.bookingNumber} marked returned. Please inspect within ${windowHours} hours.`,
      data: { bookingId: booking._id },
    });

    res.json({ success: true, data: booking });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/v1/bookings/:id/inspect (FR-25, BR-3, BR-6)
 */
export const inspectReturnedBooking = async (req, res, next) => {
  try {
    const {
      conditionOk = true,
      damageNotes = "",
      evidencePhotos = [],
      deductionAmount = 0,
    } = req.body;

    const booking = await Booking.findById(req.params.id).populate("listing", "categoryId");
    if (!booking) {
      return res.status(404).json({ success: false, error: "Booking not found" });
    }
    if (booking.seller.toString() !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json({ success: false, error: "Only seller can inspect return" });
    }
    if (booking.status !== "returned") {
      return res.status(400).json({
        success: false,
        error: "Booking must be in 'returned' state to inspect",
      });
    }

    const kept = conditionOk ? 0 : Math.min(booking.deposit, Math.max(0, Number(deductionAmount) || 0));

    booking.inspection = {
      ...booking.inspection,
      inspectedAt: new Date(),
      conditionOk: Boolean(conditionOk),
      damageNotes,
      evidencePhotos,
      deductionAmount: kept,
      outcome: kept === 0 ? "full_return" : kept >= booking.deposit ? "full_kept" : "partial_deduction",
    };

    booking.depositKeptAmount = kept;
    booking.depositStatus = kept > 0 ? "partly_kept" : "returned";
    booking.depositNote = damageNotes;
    booking.status = "completed";
    booking.history.push({
      status: "completed",
      actor: req.user.id,
      note:
        kept > 0
          ? `Inspected with damage deduction of ${kept} ETB`
          : "Inspected OK; full deposit returned",
    });

    await booking.save();

    // BR-6: Fee ledger recorded on rentalFee + cleaningFee ONLY (not deposit)
    await recordSellerFee({
      sellerId: booking.seller,
      refType: "booking",
      refId: booking._id,
      refNumber: booking.bookingNumber,
      baseAmount: booking.rentalFee + booking.cleaningFee,
      categoryId: booking.listing?.categoryId,
      explicitRate: booking.feeRate,
    });

    await User.findByIdAndUpdate(booking.seller, {
      $inc: { "sellerProfile.totalRentals": 1 },
    });

    await notifyUser({
      recipient: booking.renter,
      sender: req.user.id,
      type: "rental",
      title: "Rental Inspection Completed",
      message:
        kept > 0
          ? `Seller deducted ${kept} ETB from your ${booking.deposit} ETB deposit. You may dispute if needed.`
          : `Inspection passed! Full deposit (${booking.deposit} ETB) marked returned.`,
      data: { bookingId: booking._id, deductionAmount: kept },
    });

    res.json({ success: true, data: booking });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/v1/bookings/:id/extend (FR-27)
 */
export const requestExtension = async (req, res, next) => {
  try {
    const { requestedEndDate } = req.body;
    const booking = await Booking.findById(req.params.id).populate("listing", "rentalTerms");
    if (!booking) {
      return res.status(404).json({ success: false, error: "Booking not found" });
    }
    if (booking.renter.toString() !== req.user.id) {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }
    if (!["paid", "handed_over", "active"].includes(booking.status)) {
      return res.status(400).json({ success: false, error: "Booking is not active" });
    }

    const newEnd = new Date(requestedEndDate);
    if (Number.isNaN(newEnd.getTime()) || newEnd <= booking.endDate) {
      return res.status(400).json({
        success: false,
        error: "requestedEndDate must be after the current endDate",
      });
    }

    const extraDays = Math.ceil((newEnd - booking.endDate) / DAY_MS);
    const conflict = await checkAvailabilityConflict({
      listingId: booking.listing._id,
      variantId: booking.variantId,
      startDate: addDays(booking.endDate, 1),
      endDate: newEnd,
      bufferDays: booking.listing.rentalTerms?.bufferDays || 0,
      excludeBookingId: booking._id,
    });

    if (conflict) {
      return res.status(409).json({
        success: false,
        error: "Requested extension dates conflict with another booking or blocked dates",
      });
    }

    const dailyRate = booking.listing.rentalTerms?.dailyRate || booking.rentalFee / booking.days;
    const extraFee = Math.round(extraDays * dailyRate * 100) / 100;

    booking.extensions.push({
      requestedEndDate: newEnd,
      extraDays,
      extraFee,
      status: "pending",
    });
    await booking.save();

    await notifyUser({
      recipient: booking.seller,
      sender: req.user.id,
      type: "rental",
      title: "Rental Extension Requested",
      message: `Renter requested ${extraDays} extra day(s) for booking #${booking.bookingNumber}.`,
      data: { bookingId: booking._id },
    });

    res.status(201).json({ success: true, data: booking });
  } catch (error) {
    next(error);
  }
};

export const respondExtension = async (req, res, next) => {
  try {
    const { id, extId } = req.params;
    const { action = "approve" } = req.body;
    const booking = await Booking.findById(id).populate("listing", "rentalTerms");
    if (!booking) {
      return res.status(404).json({ success: false, error: "Booking not found" });
    }
    if (booking.seller.toString() !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }

    const ext = booking.extensions.id(extId);
    if (!ext || ext.status !== "pending") {
      return res.status(404).json({ success: false, error: "Pending extension not found" });
    }

    ext.respondedAt = new Date();
    if (action === "approve") {
      ext.status = "approved";
      booking.endDate = ext.requestedEndDate;
      booking.days += ext.extraDays;
      booking.rentalFee += ext.extraFee;
      booking.total += ext.extraFee;

      const buffer = booking.listing?.rentalTerms?.bufferDays || 0;
      await AvailabilityBlock.updateMany(
        { bookingId: booking._id },
        { endDate: addDays(ext.requestedEndDate, buffer) },
      );

      await getPaymentProvider("simulated").createPaymentRecord({
        refType: "booking",
        refId: booking._id,
        milestone: "extension",
        payer: booking.renter,
        payee: booking.seller,
        method: booking.paymentMethod,
        amount: ext.extraFee,
      });
    } else {
      ext.status = "declined";
    }

    await booking.save();
    res.json({ success: true, data: booking });
  } catch (error) {
    next(error);
  }
};

export const cancelBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ success: false, error: "Booking not found" });
    }
    if (
      booking.renter.toString() !== req.user.id &&
      booking.seller.toString() !== req.user.id &&
      !req.user.isAdmin
    ) {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }

    if (["handed_over", "active", "returned", "inspected", "completed"].includes(booking.status)) {
      return res.status(400).json({
        success: false,
        error: "Cannot cancel booking once item is handed over",
      });
    }

    booking.status = "cancelled";
    booking.cancelledAt = new Date();
    booking.cancellationReason = req.body.reason || "Cancelled";
    booking.history.push({
      status: "cancelled",
      actor: req.user.id,
      note: booking.cancellationReason,
    });
    await booking.save();

    await AvailabilityBlock.deleteMany({ bookingId: booking._id });

    res.json({ success: true, message: "Booking cancelled", data: booking });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/v1/bookings/:id/accrue-late-fee (BR-4, BR-5)
 */
export const accrueLateFee = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id).populate(
      "listing",
      "replacementValue rentalTerms",
    );
    if (!booking) {
      return res.status(404).json({ success: false, error: "Booking not found" });
    }
    if (booking.seller.toString() !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }

    const now = new Date();
    if (now <= booking.endDate) {
      return res.json({ success: true, message: "Booking is not overdue", data: booking });
    }

    const daysLate = Math.max(1, Math.floor((now - booking.endDate) / DAY_MS));
    const perDay = booking.lateFeePerDay || booking.listing?.rentalTerms?.lateFeePerDay || 0;
    const replacementCap = booking.listing?.replacementValue || Infinity;

    // BR-4: Late return fee capped at replacementValue
    const accrued = Math.min(replacementCap, daysLate * perDay);
    booking.lateFeeAccrued = accrued;
    if (booking.status === "active") booking.status = "return_due";

    // BR-5: Unreturned items beyond threshold convert to dispute
    const defaults = await getSetting("rentalDefaults");
    const thresholdDays = defaults?.overdueDisputeDays || 7;
    if (daysLate >= thresholdDays && booking.status !== "disputed") {
      booking.status = "disputed";
      await Dispute.create({
        disputeNumber: `DSP-${Date.now().toString().slice(-6)}`,
        refType: "booking",
        refId: booking._id,
        openedBy: booking.seller,
        againstUser: booking.renter,
        category: "unreturned",
        reason: `Item unreturned ${daysLate} days past end date (BR-5 auto-escalation).`,
      });
    }

    await booking.save();
    res.json({ success: true, data: booking });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/v1/bookings/:id/rent-to-buy (FR-28)
 */
export const convertRentToBuy = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id).populate("listing");
    if (!booking) {
      return res.status(404).json({ success: false, error: "Booking not found" });
    }
    if (booking.renter.toString() !== req.user.id) {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }
    if (!booking.listing?.rentalTerms?.rentToBuyEnabled) {
      return res.status(400).json({
        success: false,
        error: "Rent-to-buy is not enabled for this listing",
      });
    }

    const salePrice = booking.listing.discountPrice || booking.listing.price;
    const creditPercent = booking.listing.rentalTerms.rentToBuyCreditPercent ?? 50;
    const credit = Math.round((booking.rentalFee * creditPercent) / 100);
    const balanceDue = Math.max(0, salePrice - credit);

    const order = await Order.create({
      orderNumber: `SAB-RTB-${Date.now().toString().slice(-6)}`,
      buyer: booking.renter,
      seller: booking.seller,
      items: [
        {
          product: booking.listing._id,
          variantId: booking.variantId,
          name: booking.listing.title,
          price: salePrice,
          quantity: 1,
          total: salePrice,
          image: booking.listing.images?.[0],
        },
      ],
      subtotal: salePrice,
      discount: credit,
      total: balanceDue,
      currency: "ETB",
      paymentMethod: booking.paymentMethod,
      notes: `Converted from rental booking #${booking.bookingNumber} (credit ${credit} ETB)`,
      history: [{ status: "pending", actor: req.user.id, note: "Rent-to-buy conversion" }],
    });

    booking.rentToBuy.convertedOrderId = order._id;
    booking.status = "completed";
    await booking.save();

    res.status(201).json({
      success: true,
      message: "Rental converted to purchase order",
      data: { booking, order, creditApplied: credit, balanceDue },
    });
  } catch (error) {
    next(error);
  }
};
