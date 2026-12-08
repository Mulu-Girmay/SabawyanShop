import Conversation from "../models/Conversation.js";
import User from "../models/User.js";

const PARTICIPANT_FIELDS = "username fullName avatar isOnline lastActive isAdmin isSeller sellerProfile.shopName";

/**
 * Ensures a shared mediation conversation exists for a dispute involving
 * the buyer, seller, and active platform admins.
 */
export async function ensureDisputeConversation(dispute, extraUserId = null) {
  if (!dispute?._id) return null;

  const admins = await User.find({ isAdmin: true, isActive: true }).select("_id").lean();
  const rawIds = [
    dispute.openedBy?._id || dispute.openedBy,
    dispute.againstUser?._id || dispute.againstUser,
    ...admins.map((a) => a._id),
    ...(extraUserId ? [extraUserId] : []),
  ].filter(Boolean);

  const uniqueIds = [...new Set(rawIds.map((id) => id.toString()))];

  let conv = await Conversation.findOne({
    type: "dispute",
    refType: "Dispute",
    refId: dispute._id,
  });

  if (!conv) {
    conv = await Conversation.create({
      type: "dispute",
      refType: "Dispute",
      refId: dispute._id,
      disputeId: dispute._id,
      participants: uniqueIds,
    });
  } else {
    const existing = new Set(conv.participants.map((p) => p.toString()));
    let changed = false;
    for (const id of uniqueIds) {
      if (!existing.has(id)) {
        conv.participants.push(id);
        changed = true;
      }
    }
    if (!conv.disputeId) {
      conv.disputeId = dispute._id;
      changed = true;
    }
    if (changed) {
      await conv.save();
    }
  }

  return Conversation.findById(conv._id).populate("participants", PARTICIPANT_FIELDS);
}
