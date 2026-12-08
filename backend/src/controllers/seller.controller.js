import User from "../models/User.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import Booking from "../models/Booking.js";
import CustomRequest from "../models/CustomRequest.js";
import FeeLedgerEntry from "../models/FeeLedgerEntry.js";
import { encryptSensitive } from "../utils/encryption.js";
import { notifyUser } from "../services/notification.service.js";
import { recordAuditLog } from "../utils/audit.js";

/**
 * POST /api/v1/sellers/apply (FR-29)
 */
export const applyAsSeller = async (req, res, next) => {
  try {
    const {
      shopName,
      description,
      applicantType = "individual",
      faydaId,
      nationalId,
      tradeLicenseNumber,
      documentUrls = [],
      acceptedPaymentMethods = [],
      samplePhotos = [],
      cultures = [],
      specialty = "",
      defaultDeliveryAreas = [],
    } = req.body;

    if (!shopName) {
      return res.status(400).json({ success: false, error: "shopName is required" });
    }
    if (!faydaId && !nationalId) {
      return res.status(400).json({
        success: false,
        error: "Fayda ID or National ID is required for seller verification",
      });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, error: "User not found" });
    }

    user.isSeller = true;
    if (!user.roles.includes("seller")) user.roles.push("seller");

    user.sellerProfile = {
      ...(user.sellerProfile?.toObject ? user.sellerProfile.toObject() : user.sellerProfile || {}),
      shopName,
      storeName: shopName,
      description: description || "",
      storeDescription: description || "",
      applicantType,
      idDocs: {
        faydaIdEncrypted: faydaId ? encryptSensitive(faydaId) : undefined,
        nationalIdEncrypted: nationalId ? encryptSensitive(nationalId) : undefined,
        tradeLicenseNumber: tradeLicenseNumber || undefined,
        documentUrls,
      },
      acceptedPaymentMethods,
      samplePhotos,
      cultures,
      specialty,
      defaultDeliveryAreas,
      verificationStatus: "pending",
      verifiedBadge: false,
    };

    await user.save();

    await recordAuditLog({
      actorId: req.user.id,
      actorRole: "user",
      action: "seller_application_submitted",
      entityType: "User",
      entityId: user._id,
      after: { shopName, applicantType },
      req,
    });

    // Notify admins
    const admins = await User.find({ isAdmin: true, isActive: true }).select("_id");
    for (const admin of admins) {
      notifyUser({
        recipient: admin._id,
        sender: user._id,
        type: "seller",
        title: "New Seller Application",
        message: `${shopName} submitted a seller application for review.`,
        data: { sellerId: user._id },
      }).catch(() => {});
    }

    const sanitized = user.toObject();
    delete sanitized.sellerProfile?.idDocs;
    delete sanitized.password;

    res.status(201).json({
      success: true,
      message: "Seller application submitted and pending review",
      data: sanitized,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/v1/sellers/me/profile & PUT /api/v1/sellers/me/profile
 */
export const getMySellerProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select(
      "fullName username email phone sellerProfile",
    );
    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

export const updateMySellerProfile = async (req, res, next) => {
  try {
    const allowed = [
      "shopName",
      "description",
      "storeLogo",
      "storeBanner",
      "acceptedPaymentMethods",
      "samplePhotos",
      "cultures",
      "specialty",
      "vacationMode",
      "defaultDeliveryAreas",
      "responseTime",
      "quickReplies",
    ];

    const user = await User.findById(req.user.id);
    if (!user || !user.isSeller) {
      return res.status(403).json({ success: false, error: "Seller account required" });
    }

    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        user.sellerProfile[key] = req.body[key];
        if (key === "shopName") user.sellerProfile.storeName = req.body[key];
        if (key === "description") user.sellerProfile.storeDescription = req.body[key];
      }
    }

    await user.save();

    res.json({
      success: true,
      message: "Seller profile updated",
      data: user.sellerProfile,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/v1/sellers/dashboard (FR-31)
 */
export const getSellerDashboard = async (req, res, next) => {
  try {
    const sellerId = req.user.id;
    const now = new Date();
    const soon = new Date(now.getTime() + 48 * 60 * 60 * 1000);

    const [
      orders,
      bookings,
      customRequests,
      lowStockListings,
      upcomingReturns,
      feeEntries,
    ] = await Promise.all([
      Order.find({ seller: sellerId }).select("status total subtotal paymentStatus createdAt"),
      Booking.find({ seller: sellerId }).select("status rentalFee deposit depositStatus endDate startDate"),
      CustomRequest.find({ seller: sellerId }).select("status createdAt"),
      Product.find({ seller: sellerId, isActive: true, quantity: { $lte: 2 }, mode: { $in: ["sale", "both"] } })
        .select("title quantity price"),
      Booking.find({
        seller: sellerId,
        status: { $in: ["handed_over", "active", "return_due"] },
        endDate: { $lte: soon },
      })
        .populate("listing", "title")
        .populate("renter", "fullName phone"),
      FeeLedgerEntry.find({ seller: sellerId }),
    ]);

    const completedSalesRevenue = orders
      .filter((o) => ["paid", "confirmed", "shipped", "delivered", "completed"].includes(o.status))
      .reduce((sum, o) => sum + (o.total || 0), 0);

    const rentalRevenue = bookings
      .filter((b) => ["paid", "handed_over", "active", "returned", "inspected", "completed"].includes(b.status))
      .reduce((sum, b) => sum + (b.rentalFee || 0), 0);

    const pendingActions = {
      ordersToProcess: orders.filter((o) => ["pending", "paid"].includes(o.status)).length,
      bookingsToApprove: bookings.filter((b) => b.status === "requested").length,
      returnsToInspect: bookings.filter((b) => b.status === "returned").length,
      customRequestsPending: customRequests.filter((c) =>
        ["request_submitted", "under_review"].includes(c.status),
      ).length,
    };

    const feesOwed = feeEntries
      .filter((f) => f.status === "owed")
      .reduce((sum, f) => sum + f.feeAmount, 0);
    const feesSettled = feeEntries
      .filter((f) => f.status === "settled")
      .reduce((sum, f) => sum + f.feeAmount, 0);

    res.json({
      success: true,
      data: {
        salesCount: orders.length,
        rentalsCount: bookings.length,
        customOrdersCount: customRequests.length,
        earnings: {
          salesRevenueETB: completedSalesRevenue,
          rentalRevenueETB: rentalRevenue,
          totalGrossETB: completedSalesRevenue + rentalRevenue,
        },
        feeLedgerSummary: {
          owedETB: feesOwed,
          settledETB: feesSettled,
        },
        pendingActions,
        alerts: {
          lowStockListings,
          upcomingReturns,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/v1/sellers/:id (Public verified seller storefront)
 */
export const getPublicSellerProfile = async (req, res, next) => {
  try {
    const seller = await User.findById(req.params.id).select(
      "username fullName avatar isVerified isSeller sellerProfile.shopName sellerProfile.storeName sellerProfile.description sellerProfile.storeLogo sellerProfile.storeBanner sellerProfile.cultures sellerProfile.specialty sellerProfile.ratingAvg sellerProfile.ratingCount sellerProfile.totalSales sellerProfile.totalRentals sellerProfile.verifiedBadge sellerProfile.verificationStatus sellerProfile.acceptedPaymentMethods sellerProfile.vacationMode sellerProfile.defaultDeliveryAreas",
    );

    if (!seller || !seller.isSeller) {
      return res.status(404).json({ success: false, error: "Seller not found" });
    }

    res.json({ success: true, data: seller });
  } catch (error) {
    next(error);
  }
};
