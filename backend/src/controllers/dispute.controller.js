import Dispute from "../models/Dispute.js";
import Order from "../models/Order.js";
import Booking from "../models/Booking.js";
import CustomRequest from "../models/CustomRequest.js";
import Conversation from "../models/Conversation.js";
import User from "../models/User.js";
import { notifyUser } from "../services/notification.service.js";
import { ensureDisputeConversation } from "../services/disputeChat.service.js";
import { recordAuditLog } from "../utils/audit.js";

const loadDisputeRef = async (refType, refId) => {
  if (refType === "order") return Order.findById(refId);
  if (refType === "booking") return Booking.findById(refId);
  if (refType === "custom_request") return CustomRequest.findById(refId);
  return null;
};

/**
 * POST /api/v1/disputes (FR-42, FR-84)
 */
export const openDispute = async (req, res, next) => {
  try {
    const { refType, refId, category = "other", reason, evidenceFiles = [], note = "" } = req.body;
    if (!refType || !refId || !reason) {
      return res.status(400).json({
        success: false,
        error: "refType, refId, and reason are required",
      });
    }

    const ref = await loadDisputeRef(refType, refId);
    if (!ref) {
      return res.status(404).json({ success: false, error: `${refType} not found` });
    }

    const partyA = (ref.buyer || ref.renter).toString();
    const partyB = ref.seller.toString();
    if (req.user.id !== partyA && req.user.id !== partyB && !req.user.isAdmin) {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }

    const againstUser = req.user.id === partyA ? partyB : partyA;

    const dispute = await Dispute.create({
      disputeNumber: `DSP-${Date.now().toString().slice(-6)}`,
      refType,
      refId,
      openedBy: req.user.id,
      againstUser,
      category,
      reason,
      evidence:
        evidenceFiles.length > 0 || note
          ? [{ submittedBy: req.user.id, files: evidenceFiles, note }]
          : [],
      status: "open",
    });

    if (refType === "booking" || refType === "custom_request") {
      ref.status = "disputed";
      await ref.save();
    }

    // Link existing transaction chat as audit evidence (FR-67) and create
    // a shared 3-party mediation chat room for buyer, seller, and admin.
    const convRefType =
      refType === "order" ? "Order" : refType === "booking" ? "Booking" : "CustomRequest";
    await Conversation.updateMany(
      { refType: convRefType, refId },
      { disputeId: dispute._id },
    );
    const disputeConversation = await ensureDisputeConversation(dispute, req.user.id);

    // BR-8: Auto-flag seller if repeated disputes (>= 3)
    const sellerDisputeCount = await Dispute.countDocuments({
      $or: [{ againstUser: partyB }, { openedBy: partyB }],
    });
    await User.findByIdAndUpdate(partyB, {
      "sellerProfile.disputeCount": sellerDisputeCount,
      ...(sellerDisputeCount >= 3 && { "sellerProfile.flaggedForReview": true }),
    });

    await notifyUser({
      recipient: againstUser,
      sender: req.user.id,
      type: "dispute",
      title: "Dispute Opened",
      message: `Dispute #${dispute.disputeNumber} was opened regarding ${refType}.`,
      priority: "high",
      data: { disputeId: dispute._id, refType, refId, conversationId: disputeConversation?._id },
    });

    const activeAdmins = await User.find({ isAdmin: true, isActive: true }).select("_id").lean();
    for (const admin of activeAdmins) {
      if (admin._id.toString() === req.user.id) continue;
      await notifyUser({
        recipient: admin._id,
        sender: req.user.id,
        type: "dispute",
        title: `New Dispute #${dispute.disputeNumber}`,
        message: `New ${refType.replace("_", " ")} dispute requires mediation.`,
        priority: "high",
        data: { disputeId: dispute._id, refType, refId, conversationId: disputeConversation?._id },
      });
    }

    res.status(201).json({ success: true, data: dispute, conversation: disputeConversation });
  } catch (error) {
    next(error);
  }
};

export const getMyDisputes = async (req, res, next) => {
  try {
    const query = req.user.isAdmin
      ? {}
      : { $or: [{ openedBy: req.user.id }, { againstUser: req.user.id }] };
    if (req.query.status) query.status = req.query.status;

    const disputes = await Dispute.find(query)
      .populate("openedBy", "username fullName")
      .populate("againstUser", "username fullName")
      .sort("-createdAt");

    res.json({ success: true, data: disputes });
  } catch (error) {
    next(error);
  }
};

export const getDisputeDetail = async (req, res, next) => {
  try {
    const dispute = await Dispute.findById(req.params.id)
      .populate("openedBy", "username fullName email phone")
      .populate("againstUser", "username fullName email phone");

    if (!dispute) {
      return res.status(404).json({ success: false, error: "Dispute not found" });
    }
    if (
      dispute.openedBy._id.toString() !== req.user.id &&
      dispute.againstUser._id.toString() !== req.user.id &&
      !req.user.isAdmin
    ) {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }

    const [ref, conversation] = await Promise.all([
      loadDisputeRef(dispute.refType, dispute.refId),
      ensureDisputeConversation(dispute, req.user.isAdmin ? req.user.id : null),
    ]);
    res.json({ success: true, data: { dispute, reference: ref, conversation } });
  } catch (error) {
    next(error);
  }
};

export const addDisputeEvidence = async (req, res, next) => {
  try {
    const { files = [], note = "" } = req.body;
    const dispute = await Dispute.findById(req.params.id);
    if (!dispute) {
      return res.status(404).json({ success: false, error: "Dispute not found" });
    }

    if (
      dispute.openedBy.toString() !== req.user.id &&
      dispute.againstUser.toString() !== req.user.id &&
      !req.user.isAdmin
    ) {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }

    dispute.evidence.push({
      submittedBy: req.user.id,
      files,
      note,
    });
    if (dispute.status === "open") dispute.status = "under_review";
    await dispute.save();

    res.json({ success: true, data: dispute });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/v1/disputes/:id/resolve (Admin only, FR-42)
 * Records recommended outcome (platform never moves money), optionally warns or suspends user.
 */
export const resolveDispute = async (req, res, next) => {
  try {
    const {
      outcome,
      recommendedAmount = 0,
      note = "",
      warningIssued = false,
      suspendUserId = null,
    } = req.body;

    const dispute = await Dispute.findById(req.params.id);
    if (!dispute) {
      return res.status(404).json({ success: false, error: "Dispute not found" });
    }

    const before = { status: dispute.status };
    dispute.status = "resolved";
    dispute.resolution = {
      outcome: outcome || "no_action",
      recommendedAmount: Number(recommendedAmount) || 0,
      note,
      warningIssued: Boolean(warningIssued),
      userSuspended: Boolean(suspendUserId),
      resolvedBy: req.user.id,
      resolvedAt: new Date(),
    };
    await dispute.save();

    if (suspendUserId) {
      await User.findByIdAndUpdate(suspendUserId, {
        isActive: false,
        status: "suspended",
        suspensionReason: `Dispute #${dispute.disputeNumber}: ${note}`,
      });
    }

    // If deposit outcome on booking, record recommended deposit status
    if (dispute.refType === "booking") {
      const booking = await Booking.findById(dispute.refId);
      if (booking) {
        if (outcome === "deposit_returned") {
          booking.depositStatus = "returned";
          booking.depositKeptAmount = 0;
        } else if (outcome === "deposit_kept" || outcome === "partial_split") {
          booking.depositStatus = "partly_kept";
          booking.depositKeptAmount = Number(recommendedAmount) || booking.deposit;
        }
        booking.status = "completed";
        await booking.save();
      }
    }

    await recordAuditLog({
      actorId: req.user.id,
      actorRole: "admin",
      action: "dispute_resolved",
      entityType: "Dispute",
      entityId: dispute._id,
      before,
      after: dispute.resolution,
      note,
      req,
    });

    for (const recipient of [dispute.openedBy, dispute.againstUser]) {
      await notifyUser({
        recipient,
        sender: req.user.id,
        type: "dispute",
        title: `Dispute #${dispute.disputeNumber} Resolved`,
        message: `Admin recorded outcome: ${dispute.resolution.outcome}. ${note}`,
        priority: "high",
        data: { disputeId: dispute._id },
      });
    }

    res.json({ success: true, data: dispute });
  } catch (error) {
    next(error);
  }
};
