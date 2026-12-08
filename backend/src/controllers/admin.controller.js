import User from "../models/User.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import Booking from "../models/Booking.js";
import CustomRequest from "../models/CustomRequest.js";
import Dispute from "../models/Dispute.js";
import Review from "../models/Review.js";
import FeeLedgerEntry from "../models/FeeLedgerEntry.js";
import Payment from "../models/Payment.js";
import Collection from "../models/Collection.js";
import Content from "../models/Content.js";
import AuditLog from "../models/AuditLog.js";
import Notification from "../models/Notification.js";
import { getAllSettings, setSetting } from "../services/settings.service.js";
import { notifyUser } from "../services/notification.service.js";
import { emitToUser } from "../services/realtime.js";
import { recordAuditLog } from "../utils/audit.js";
import { decryptSensitive } from "../utils/encryption.js";
import logger from "../utils/logger.js";

/**
 * GET /api/v1/admin/stats (FR-46)
 */
export const getDashboardStats = async (req, res, next) => {
  try {
    const [
      totalUsers,
      totalSellers,
      pendingSellers,
      totalProducts,
      pendingListings,
      totalOrders,
      totalBookings,
      totalCustomRequests,
      openDisputes,
      totalDisputes,
      orderGmvAgg,
      rentalGmvAgg,
      topCategories,
      topCultures,
      feeSummary,
    ] = await Promise.all([
      User.countDocuments({ isActive: true }),
      User.countDocuments({ isSeller: true, "sellerProfile.verificationStatus": "approved" }),
      User.countDocuments({ isSeller: true, "sellerProfile.verificationStatus": "pending" }),
      Product.countDocuments({ isActive: true }),
      Product.countDocuments({ moderationStatus: "pending_review", isActive: true }),
      Order.countDocuments(),
      Booking.countDocuments(),
      CustomRequest.countDocuments(),
      Dispute.countDocuments({ status: { $in: ["open", "under_review"] } }),
      Dispute.countDocuments(),
      Order.aggregate([
        { $match: { status: { $nin: ["cancelled", "refunded"] } } },
        { $group: { _id: null, gmv: { $sum: "$total" } } },
      ]),
      Booking.aggregate([
        { $match: { status: { $nin: ["cancelled"] } } },
        { $group: { _id: null, gmv: { $sum: "$rentalFee" } } },
      ]),
      Product.aggregate([
        { $match: { isActive: true } },
        { $group: { _id: "$category", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 5 },
      ]),
      Product.aggregate([
        { $match: { isActive: true } },
        { $unwind: "$cultures" },
        { $group: { _id: "$cultures", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 5 },
      ]),
      FeeLedgerEntry.aggregate([
        { $group: { _id: "$status", total: { $sum: "$feeAmount" }, count: { $sum: 1 } } },
      ]),
    ]);

    const orderGmv = orderGmvAgg[0]?.gmv || 0;
    const rentalGmv = rentalGmvAgg[0]?.gmv || 0;
    const totalTransactions = totalOrders + totalBookings + totalCustomRequests;
    const disputeRate =
      totalTransactions > 0 ? Math.round((totalDisputes / totalTransactions) * 10000) / 100 : 0;

    res.json({
      success: true,
      data: {
        overview: {
          totalUsers,
          totalSellers,
          pendingSellers,
          totalProducts,
          pendingListings,
          totalOrders,
          totalBookings,
          totalCustomRequests,
          openDisputes,
          disputeRatePercent: disputeRate,
          gmv: {
            ordersETB: orderGmv,
            rentalsETB: rentalGmv,
            totalETB: orderGmv + rentalGmv,
          },
          fees: feeSummary,
        },
        topCategories,
        topCultures,
      },
    });
  } catch (error) {
    logger.error("Get dashboard stats error:", error);
    next(error);
  }
};

// ---------------- User Management (FR-37, FR-49) ----------------

export const getUsers = async (req, res, next) => {
  try {
    const {
      search,
      role,
      verified,
      active,
      limit = 20,
      page = 1,
      sort = "-createdAt",
    } = req.query;

    const query = {};
    if (search) {
      query.$or = [
        { username: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
        { fullName: { $regex: search, $options: "i" } },
      ];
    }
    if (role === "seller") query.isSeller = true;
    if (role === "buyer") query.isSeller = false;
    if (role === "admin") query.isAdmin = true;
    if (verified !== undefined) query.isVerified = verified === "true";
    if (active !== undefined) query.isActive = active === "true";

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const [users, total] = await Promise.all([
      User.find(query)
        .select("-password -resetPasswordToken -resetPasswordExpire")
        .sort(sort)
        .limit(parseInt(limit, 10))
        .skip(skip),
      User.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: users,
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

export const getUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select(
      "-password -resetPasswordToken -resetPasswordExpire",
    );
    if (!user) {
      return res.status(404).json({ success: false, error: "User not found" });
    }

    const [productCount, orderCount, bookingCount, activityLogs] = await Promise.all([
      Product.countDocuments({ seller: user._id, isActive: true }),
      Order.countDocuments({ buyer: user._id }),
      Booking.countDocuments({ renter: user._id }),
      AuditLog.find({ actor: user._id }).sort("-createdAt").limit(25),
    ]);

    res.json({
      success: true,
      data: {
        ...user.toObject(),
        stats: { productCount, orderCount, bookingCount },
        activityLogs,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body };
    delete updates.password;

    // FR-49: Only super_admin may grant/change admin roles or tiers
    const touchesAdminRole =
      updates.isAdmin !== undefined ||
      updates.adminSecurity !== undefined ||
      (Array.isArray(updates.roles) &&
        updates.roles.some((r) => ["admin", "super_admin", "staff_admin"].includes(r)));

    if (touchesAdminRole && !req.user.isSuperAdmin) {
      return res.status(403).json({
        success: false,
        error: "Only a super-admin can modify admin roles or tiers (FR-49)",
      });
    }

    const before = await User.findById(id).select("-password").lean();
    if (!before) {
      return res.status(404).json({ success: false, error: "User not found" });
    }

    const user = await User.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    }).select("-password");

    await recordAuditLog({
      actorId: req.user.id,
      actorRole: req.user.isSuperAdmin ? "super_admin" : "staff_admin",
      action: "admin_user_updated",
      entityType: "User",
      entityId: id,
      before: { roles: before.roles, isActive: before.isActive, status: before.status },
      after: { roles: user.roles, isActive: user.isActive, status: user.status },
      req,
    });

    res.json({ success: true, message: "User updated successfully", data: user });
  } catch (error) {
    next(error);
  }
};

export const suspendUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason = "", suspend } = req.body;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, error: "User not found" });
    }
    if (user.isAdmin && !req.user.isSuperAdmin) {
      return res.status(403).json({
        success: false,
        error: "Only super-admin can suspend an admin user",
      });
    }

    const newActive = suspend !== undefined ? !Boolean(suspend) : !user.isActive;
    user.isActive = newActive;
    user.status = newActive ? "active" : "suspended";
    user.suspensionReason = newActive ? undefined : reason;
    await user.save();

    await recordAuditLog({
      actorId: req.user.id,
      actorRole: "admin",
      action: newActive ? "user_reinstated" : "user_suspended",
      entityType: "User",
      entityId: user._id,
      note: reason,
      req,
    });

    if (!user.isActive) {
      await notifyUser({
        recipient: user._id,
        sender: req.user.id,
        type: "system",
        title: "Account Suspended",
        message: `Your account has been suspended. Reason: ${reason || "Policy violation"}`,
        priority: "high",
      });
    }

    res.json({
      success: true,
      message: `User ${user.isActive ? "reinstated" : "suspended"} successfully`,
      data: { isActive: user.isActive, status: user.status },
    });
  } catch (error) {
    next(error);
  }
};

// ---------------- Seller Verification & Controls (FR-30, FR-38) ----------------

export const getSellerApplications = async (req, res, next) => {
  try {
    const { status } = req.query;
    const query = { isSeller: true };
    if (status) query["sellerProfile.verificationStatus"] = status;

    const sellers = await User.find(query)
      .select(
        "+sellerProfile.idDocs.faydaIdEncrypted +sellerProfile.idDocs.nationalIdEncrypted +sellerProfile.idDocs.tradeLicenseNumber +sellerProfile.idDocs.documentUrls",
      )
      .sort("-updatedAt");

    const data = sellers.map((s) => {
      const obj = s.toObject();
      delete obj.password;
      if (obj.sellerProfile?.idDocs) {
        obj.sellerProfile.idDocsPreview = {
          hasFaydaId: Boolean(obj.sellerProfile.idDocs.faydaIdEncrypted),
          faydaIdDecrypted: obj.sellerProfile.idDocs.faydaIdEncrypted
            ? decryptSensitive(obj.sellerProfile.idDocs.faydaIdEncrypted)
            : null,
          nationalIdDecrypted: obj.sellerProfile.idDocs.nationalIdEncrypted
            ? decryptSensitive(obj.sellerProfile.idDocs.nationalIdEncrypted)
            : null,
          tradeLicenseNumber: obj.sellerProfile.idDocs.tradeLicenseNumber || null,
          documentUrls: obj.sellerProfile.idDocs.documentUrls || [],
        };
        delete obj.sellerProfile.idDocs;
      }
      return obj;
    });

    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const reviewSellerApplication = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      decision,
      reason = "",
      verifiedBadge = true,
      autoApproveListings,
      feeOverride,
    } = req.body;

    if (!["approved", "rejected", "more_info_requested", "suspended"].includes(decision)) {
      return res.status(400).json({
        success: false,
        error: "decision must be approved, rejected, more_info_requested, or suspended",
      });
    }

    const seller = await User.findById(id);
    if (!seller || !seller.isSeller) {
      return res.status(404).json({ success: false, error: "Seller not found" });
    }

    const beforeStatus = seller.sellerProfile?.verificationStatus;
    seller.sellerProfile.verificationStatus = decision;
    if (decision === "approved") {
      seller.sellerProfile.verifiedBadge = Boolean(verifiedBadge);
      seller.sellerProfile.isActive = true;
      seller.isVerified = true;
    } else if (decision === "rejected") {
      seller.sellerProfile.rejectionReason = reason;
      seller.sellerProfile.verifiedBadge = false;
    } else if (decision === "more_info_requested") {
      seller.sellerProfile.infoRequestNote = reason;
    } else if (decision === "suspended") {
      seller.sellerProfile.isActive = false;
    }

    if (autoApproveListings !== undefined) {
      seller.sellerProfile.autoApproveListings = Boolean(autoApproveListings);
    }
    if (feeOverride !== undefined) {
      seller.sellerProfile.feeOverride = feeOverride === null ? undefined : Number(feeOverride);
    }

    await seller.save();

    await recordAuditLog({
      actorId: req.user.id,
      actorRole: "admin",
      action: `seller_${decision}`,
      entityType: "User",
      entityId: seller._id,
      before: { verificationStatus: beforeStatus },
      after: { verificationStatus: decision, feeOverride },
      note: reason,
      req,
    });

    await notifyUser({
      recipient: seller._id,
      sender: req.user.id,
      type: "seller",
      title: `Seller Application ${decision.replace(/_/g, " ")}`,
      message: reason || `Your seller status is now '${decision}'.`,
      priority: "high",
      data: { decision },
    });

    res.json({ success: true, data: seller });
  } catch (error) {
    next(error);
  }
};

// ---------------- Listing Moderation (FR-39, BR-7) ----------------

export const getProducts = async (req, res, next) => {
  try {
    const {
      search,
      category,
      moderationStatus,
      restricted,
      status,
      limit = 20,
      page = 1,
      sort = "-createdAt",
    } = req.query;

    const query = {};
    if (search) query.title = { $regex: search, $options: "i" };
    if (category) query.category = category;
    if (moderationStatus) query.moderationStatus = moderationStatus;
    if (restricted !== undefined) query.restricted = restricted === "true";
    if (status === "active") query.isActive = true;
    else if (status === "inactive") query.isActive = false;

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const [products, total] = await Promise.all([
      Product.find(query)
        .populate("seller", "username fullName email sellerProfile.shopName")
        .sort(sort)
        .limit(parseInt(limit, 10))
        .skip(skip),
      Product.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: products,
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

export const moderateListing = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      moderationStatus,
      restricted,
      heritageExportBlocked,
      isFeatured,
      note = "",
    } = req.body;

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ success: false, error: "Listing not found" });
    }

    const before = {
      moderationStatus: product.moderationStatus,
      restricted: product.restricted,
      heritageExportBlocked: product.heritageExportBlocked,
      isFeatured: product.isFeatured,
    };

    if (moderationStatus) {
      product.moderationStatus = moderationStatus;
      product.moderatedBy = req.user.id;
      product.moderatedAt = new Date();
      product.moderationNote = note;
      if (moderationStatus === "removed") product.isActive = false;
      if (moderationStatus === "approved") product.isActive = true;
    }
    if (restricted !== undefined) product.restricted = Boolean(restricted);
    if (heritageExportBlocked !== undefined) {
      product.heritageExportBlocked = Boolean(heritageExportBlocked);
      if (product.deliveryOptions?.internationalShipping) {
        product.deliveryOptions.internationalShipping.blockedByAdmin = Boolean(heritageExportBlocked);
      }
    }
    if (isFeatured !== undefined) product.isFeatured = Boolean(isFeatured);

    await product.save();

    await recordAuditLog({
      actorId: req.user.id,
      actorRole: "admin",
      action: "listing_moderated",
      entityType: "Product",
      entityId: product._id,
      before,
      after: {
        moderationStatus: product.moderationStatus,
        restricted: product.restricted,
        heritageExportBlocked: product.heritageExportBlocked,
        isFeatured: product.isFeatured,
      },
      note,
      req,
    });

    await notifyUser({
      recipient: product.seller,
      sender: req.user.id,
      type: "system",
      title: "Listing Moderation Update",
      message: `Listing "${product.title}" status: ${product.moderationStatus}. ${note}`,
      data: { listingId: product._id },
    });

    res.json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
};

export const deleteProductAdmin = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, error: "Product not found" });
    }

    const sellerId = product.seller;
    const title = product.title;
    await product.deleteOne();

    await recordAuditLog({
      actorId: req.user.id,
      actorRole: "admin",
      action: "listing_deleted",
      entityType: "Product",
      entityId: req.params.id,
      note: `Hard deleted listing ${title}`,
      req,
    });

    await notifyUser({
      recipient: sellerId,
      sender: req.user.id,
      type: "system",
      title: "Listing Removed",
      message: `Your listing "${title}" has been removed by admin.`,
      priority: "high",
    });

    res.json({ success: true, message: "Product deleted successfully" });
  } catch (error) {
    next(error);
  }
};

// ---------------- Orders / Rentals / Custom Oversight (FR-41, FR-93) ----------------

export const getAllTransactions = async (req, res, next) => {
  try {
    const { type = "orders", status, page = 1, limit = 25 } = req.query;
    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const query = status ? { status } : {};

    let data = [];
    let total = 0;

    if (type === "bookings") {
      [data, total] = await Promise.all([
        Booking.find(query)
          .populate("renter seller", "username fullName")
          .populate("listing", "title")
          .sort("-createdAt")
          .limit(parseInt(limit, 10))
          .skip(skip),
        Booking.countDocuments(query),
      ]);
    } else if (type === "custom_requests") {
      [data, total] = await Promise.all([
        CustomRequest.find(query)
          .populate("buyer seller", "username fullName")
          .sort("-createdAt")
          .limit(parseInt(limit, 10))
          .skip(skip),
        CustomRequest.countDocuments(query),
      ]);
    } else {
      [data, total] = await Promise.all([
        Order.find(query)
          .populate("buyer seller", "username fullName")
          .sort("-createdAt")
          .limit(parseInt(limit, 10))
          .skip(skip),
        Order.countDocuments(query),
      ]);
    }

    res.json({
      success: true,
      data,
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

export const forceTransactionStatus = async (req, res, next) => {
  try {
    const { refType, refId } = req.params;
    const { status, depositStatus, note } = req.body;
    if (!note) {
      return res.status(400).json({
        success: false,
        error: "An audit note is required for admin force-status updates (FR-41)",
      });
    }

    let doc = null;
    if (refType === "order") doc = await Order.findById(refId);
    else if (refType === "booking") doc = await Booking.findById(refId);
    else if (refType === "custom_request") doc = await CustomRequest.findById(refId);

    if (!doc) {
      return res.status(404).json({ success: false, error: `${refType} not found` });
    }

    const before = { status: doc.status, depositStatus: doc.depositStatus };
    if (status) doc.status = status;
    if (depositStatus && refType === "booking") doc.depositStatus = depositStatus;
    if (Array.isArray(doc.history)) {
      doc.history.push({ status: doc.status, actor: req.user.id, note: `[Admin] ${note}` });
    }
    await doc.save();

    await recordAuditLog({
      actorId: req.user.id,
      actorRole: "admin",
      action: `admin_force_${refType}_status`,
      entityType: refType,
      entityId: doc._id,
      before,
      after: { status: doc.status, depositStatus: doc.depositStatus },
      note,
      req,
    });

    res.json({ success: true, data: doc });
  } catch (error) {
    next(error);
  }
};

// ---------------- Finance, Settings, Content, Reviews, Audit Logs ----------------

export const exportReconciliation = async (req, res, next) => {
  try {
    const { format = "json", status } = req.query;
    const query = status ? { status } : {};

    const [ledger, payments] = await Promise.all([
      FeeLedgerEntry.find(query)
        .populate("seller", "username fullName sellerProfile.shopName")
        .sort("-createdAt")
        .lean(),
      Payment.find().sort("-createdAt").limit(200).lean(),
    ]);

    if (format === "csv") {
      const header = "id,seller,refType,refNumber,baseAmount,feeRate,feeAmount,status,createdAt,settledAt\n";
      const rows = ledger
        .map(
          (e) =>
            `${e._id},${e.seller?.username || ""},${e.refType},${e.refNumber},${e.baseAmount},${e.feeRate},${e.feeAmount},${e.status},${e.createdAt?.toISOString() || ""},${e.settledAt?.toISOString() || ""}`,
        )
        .join("\n");
      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", "attachment; filename=reconciliation.csv");
      return res.send(header + rows);
    }

    res.json({ success: true, data: { ledger, payments } });
  } catch (error) {
    next(error);
  }
};

export const getPlatformSettings = async (req, res, next) => {
  try {
    const settings = await getAllSettings();
    res.json({ success: true, data: settings });
  } catch (error) {
    next(error);
  }
};

export const updatePlatformSetting = async (req, res, next) => {
  try {
    const { key } = req.params;
    const { value, description = "" } = req.body;
    const updated = await setSetting(key, value, req.user.id, description);

    await recordAuditLog({
      actorId: req.user.id,
      actorRole: "admin",
      action: "platform_setting_updated",
      entityType: "Setting",
      entityId: key,
      after: { key, value },
      req,
    });

    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

export const upsertCollection = async (req, res, next) => {
  try {
    const { id } = req.params;
    const payload = { ...req.body, createdBy: req.user.id };
    const col = id
      ? await Collection.findByIdAndUpdate(id, payload, { new: true, runValidators: true })
      : await Collection.create(payload);
    res.status(id ? 200 : 201).json({ success: true, data: col });
  } catch (error) {
    next(error);
  }
};

export const upsertContent = async (req, res, next) => {
  try {
    const { id } = req.params;
    const payload = { ...req.body, updatedBy: req.user.id };
    const doc = id
      ? await Content.findByIdAndUpdate(id, payload, { new: true, runValidators: true })
      : await Content.create(payload);
    res.status(id ? 200 : 201).json({ success: true, data: doc });
  } catch (error) {
    next(error);
  }
};

export const removeReviewAdmin = async (req, res, next) => {
  try {
    const review = await Review.findByIdAndUpdate(
      req.params.id,
      { isRemoved: true, moderationNote: req.body.note || "Removed by admin" },
      { new: true },
    );
    if (!review) {
      return res.status(404).json({ success: false, error: "Review not found" });
    }
    await recordAuditLog({
      actorId: req.user.id,
      actorRole: "admin",
      action: "review_removed",
      entityType: "Review",
      entityId: review._id,
      note: review.moderationNote,
      req,
    });
    res.json({ success: true, data: review });
  } catch (error) {
    next(error);
  }
};

export const getAuditLogs = async (req, res, next) => {
  try {
    const { actor, action, entityType, page = 1, limit = 50 } = req.query;
    const query = {};
    if (actor) query.actor = actor;
    if (action) query.action = action;
    if (entityType) query.entityType = entityType;

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const [logs, total] = await Promise.all([
      AuditLog.find(query)
        .populate("actor", "username fullName email roles")
        .sort("-createdAt")
        .limit(parseInt(limit, 10))
        .skip(skip),
      AuditLog.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: logs,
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

export const getReports = async (req, res, next) => {
  try {
    const { type } = req.query;
    let reports = [];

    if (type === "orders") {
      reports = await Order.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 }, total: { $sum: "$total" } } },
      ]);
    } else if (type === "rentals") {
      reports = await Booking.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 }, rentalFee: { $sum: "$rentalFee" } } },
      ]);
    } else if (type === "users") {
      reports = await User.aggregate([
        {
          $group: {
            _id: { month: { $month: "$createdAt" }, year: { $year: "$createdAt" } },
            count: { $sum: 1 },
          },
        },
        { $sort: { "_id.year": 1, "_id.month": 1 } },
      ]);
    } else {
      reports = await Product.aggregate([
        { $group: { _id: "$category", count: { $sum: 1 }, avgPrice: { $avg: "$price" } } },
      ]);
    }

    res.json({ success: true, data: reports });
  } catch (error) {
    next(error);
  }
};

export const broadcastNotification = async (req, res, next) => {
  try {
    const { title, message, target = "all", priority = "medium" } = req.body;
    if (!title || !message) {
      return res.status(400).json({ success: false, error: "Title and message are required" });
    }

    let query = { isActive: true };
    if (target === "sellers") query.isSeller = true;
    else if (target === "buyers") query.isSeller = false;

    const users = await User.find(query).select("_id");
    const docs = users.map((user) => ({
      recipient: user._id,
      sender: req.user.id,
      type: "promotion",
      title,
      message,
      priority,
      data: { broadcast: true },
    }));

    if (docs.length > 0) {
      await Notification.insertMany(docs);
      for (const notif of docs) {
        emitToUser(notif.recipient, "new-notification", {
          notification: notif,
          unreadCount: 1,
        });
      }
    }

    res.json({
      success: true,
      message: `Broadcast notification sent to ${users.length} users`,
    });
  } catch (error) {
    next(error);
  }
};
