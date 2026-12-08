import FeeLedgerEntry from "../models/FeeLedgerEntry.js";
import User from "../models/User.js";
import { recordAuditLog } from "../utils/audit.js";

/**
 * GET /api/v1/fees (FR-35, FR-90)
 */
export const getFeeLedger = async (req, res, next) => {
  try {
    const { status, sellerId, refType, page = 1, limit = 30 } = req.query;
    const query = {};

    if (req.user.isAdmin && sellerId) {
      query.seller = sellerId;
    } else if (!req.user.isAdmin) {
      query.seller = req.user.id;
    }

    if (status) query.status = status;
    if (refType) query.refType = refType;

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const [entries, total, summaryAgg] = await Promise.all([
      FeeLedgerEntry.find(query)
        .populate("seller", "username fullName sellerProfile.shopName")
        .sort("-createdAt")
        .limit(parseInt(limit, 10))
        .skip(skip),
      FeeLedgerEntry.countDocuments(query),
      FeeLedgerEntry.aggregate([
        { $match: query },
        {
          $group: {
            _id: "$status",
            totalAmount: { $sum: "$feeAmount" },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const summary = summaryAgg.reduce(
      (acc, cur) => {
        acc[cur._id] = { totalAmount: cur.totalAmount, count: cur.count };
        return acc;
      },
      { owed: { totalAmount: 0, count: 0 }, settled: { totalAmount: 0, count: 0 }, waived: { totalAmount: 0, count: 0 } },
    );

    res.json({
      success: true,
      data: entries,
      summary,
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

/**
 * PUT /api/v1/fees/:id/settle (FR-90, FR-95)
 */
export const settleFeeEntry = async (req, res, next) => {
  try {
    const { settlementReference = "", note = "", status = "settled" } = req.body;
    const entry = await FeeLedgerEntry.findById(req.params.id);
    if (!entry) {
      return res.status(404).json({ success: false, error: "Fee ledger entry not found" });
    }

    const before = { status: entry.status };
    entry.status = status === "waived" ? "waived" : "settled";
    entry.settledAt = new Date();
    entry.settledBy = req.user.id;
    entry.settlementReference = settlementReference;
    entry.note = note;
    await entry.save();

    await recordAuditLog({
      actorId: req.user.id,
      actorRole: "admin",
      action: "fee_entry_settled",
      entityType: "FeeLedgerEntry",
      entityId: entry._id,
      before,
      after: { status: entry.status, settlementReference },
      note,
      req,
    });

    res.json({ success: true, message: "Fee entry marked as settled", data: entry });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/v1/fees/seller/:sellerId/settle-all
 */
export const settleSellerFees = async (req, res, next) => {
  try {
    const { sellerId } = req.params;
    const { settlementReference = "", note = "" } = req.body;

    const result = await FeeLedgerEntry.updateMany(
      { seller: sellerId, status: "owed" },
      {
        status: "settled",
        settledAt: new Date(),
        settledBy: req.user.id,
        settlementReference,
        note,
      },
    );

    await recordAuditLog({
      actorId: req.user.id,
      actorRole: "admin",
      action: "seller_fees_settled_bulk",
      entityType: "User",
      entityId: sellerId,
      after: { settledCount: result.modifiedCount, settlementReference },
      note,
      req,
    });

    res.json({
      success: true,
      message: `Settled ${result.modifiedCount} fee entries`,
      data: { modifiedCount: result.modifiedCount },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/v1/fees/seller/:sellerId/suspend-overdue (FR-95, BR-17)
 */
export const suspendOverdueSeller = async (req, res, next) => {
  try {
    const { sellerId } = req.params;
    const overdueCount = await FeeLedgerEntry.countDocuments({
      seller: sellerId,
      status: "owed",
      dueDate: { $lt: new Date() },
    });

    if (overdueCount === 0 && !req.body.force) {
      return res.status(400).json({
        success: false,
        error: "Seller has no overdue fee entries",
      });
    }

    const seller = await User.findByIdAndUpdate(
      sellerId,
      {
        "sellerProfile.verificationStatus": "suspended",
        "sellerProfile.isActive": false,
      },
      { new: true },
    ).select("-password");

    await recordAuditLog({
      actorId: req.user.id,
      actorRole: "admin",
      action: "seller_suspended_overdue_fees",
      entityType: "User",
      entityId: sellerId,
      after: { overdueCount },
      note: req.body.note || "Suspended due to overdue platform fees",
      req,
    });

    res.json({
      success: true,
      message: "Seller suspended for overdue fees",
      data: seller,
    });
  } catch (error) {
    next(error);
  }
};
