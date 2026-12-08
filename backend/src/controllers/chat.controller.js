import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import User from "../models/User.js";
import Order from "../models/Order.js";
import Booking from "../models/Booking.js";
import CustomRequest from "../models/CustomRequest.js";
import Dispute from "../models/Dispute.js";
import { validateAttachmentUrls } from "../middleware/upload.js";
import { maskContactDetails, containsContactDetails } from "../utils/contactMask.js";
import { recordAuditLog } from "../utils/audit.js";
import { getSetting } from "../services/settings.service.js";
import { notifyUser } from "../services/notification.service.js";
import { emitToRoom, emitToUser } from "../services/realtime.js";
import logger from "../utils/logger.js";

/**
 * Determine whether two users already have a confirmed order, booking, or accepted quote
 * so we know whether contact masking applies (FR-52, BR-16).
 */
const hasEstablishedTransaction = async (userA, userB) => {
  const pairFilter = {
    $or: [
      { buyer: userA, seller: userB },
      { buyer: userB, seller: userA },
    ],
  };
  const rentalPairFilter = {
    $or: [
      { renter: userA, seller: userB },
      { renter: userB, seller: userA },
    ],
  };

  const [order, booking, customReq] = await Promise.all([
    Order.exists({ ...pairFilter, status: { $ne: "cancelled" } }),
    Booking.exists({ ...rentalPairFilter, status: { $ne: "cancelled" } }),
    CustomRequest.exists({
      ...pairFilter,
      status: {
        $in: [
          "quote_accepted",
          "deposit_paid",
          "in_production",
          "ready",
          "delivered",
          "completed",
        ],
      },
    }),
  ]);

  return Boolean(order || booking || customReq);
};

const canAdminAccessConversation = async (conv) => {
  if (conv.type === "support" || conv.type === "dispute") return true;
  if (conv.reported?.isReported) return true;
  if (conv.disputeId) {
    const d = await Dispute.findById(conv.disputeId).select("status").lean();
    if (d && ["open", "under_review"].includes(d.status)) return true;
  }
  if (conv.refId && ["Order", "Booking", "CustomRequest"].includes(conv.refType)) {
    const refTypeMap = {
      Order: "order",
      Booking: "booking",
      CustomRequest: "custom_request",
    };
    const openDispute = await Dispute.exists({
      refType: refTypeMap[conv.refType],
      refId: conv.refId,
      status: { $in: ["open", "under_review"] },
    });
    if (openDispute) return true;
  }
  return false;
};

/**
 * POST /api/v1/conversations (create or return existing conversation)
 */
export const createOrGetConversation = async (req, res, next) => {
  try {
    const {
      participantId,
      type = "listing",
      refType = null,
      refId = null,
    } = req.body;

    const participants = [req.user.id];
    if (participantId && participantId !== req.user.id) {
      const target = await User.findById(participantId);
      if (!target) {
        return res.status(404).json({ success: false, error: "Participant not found" });
      }
      participants.push(participantId);
    } else if (type === "support") {
      const admin = await User.findOne({ isAdmin: true, isActive: true }).select("_id");
      if (admin && admin._id.toString() !== req.user.id) {
        participants.push(admin._id.toString());
      }
    } else {
      return res.status(400).json({
        success: false,
        error: "participantId is required for 1:1 conversations",
      });
    }

    const query = {
      type,
      participants: { $all: participants, $size: participants.length },
      ...(refId ? { refId } : {}),
    };

    let conv = await Conversation.findOne(query).populate(
      "participants",
      "username fullName avatar isOnline lastActive sellerProfile.shopName",
    );

    if (!conv) {
      conv = await Conversation.create({
        type,
        refType,
        refId,
        ...(refType === "Dispute" && refId ? { disputeId: refId } : {}),
        participants,
      });
      conv = await Conversation.findById(conv._id).populate(
        "participants",
        "username fullName avatar isOnline lastActive isAdmin isSeller sellerProfile.shopName",
      );
    }

    res.status(200).json({ success: true, data: conv });
  } catch (error) {
    next(error);
  }
};

export const getConversations = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const convs = await Conversation.find({
      participants: userId,
      isActive: true,
    })
      .populate(
        "participants",
        "username fullName avatar isOnline lastActive isAdmin isSeller sellerProfile.shopName",
      )
      .populate("disputeId", "disputeNumber status category")
      .populate("lastMessage")
      .sort("-lastMessageAt");

    res.json({ success: true, data: convs });
  } catch (error) {
    logger.error("Get conversations error:", error);
    next(error);
  }
};

export const getConversationMessages = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    const { search, limit = 50, page = 1 } = req.query;
    const userId = req.user.id;

    const conv = await Conversation.findById(conversationId);
    if (!conv) {
      return res.status(404).json({ success: false, error: "Conversation not found" });
    }

    const isParticipant = conv.participants.some((p) => p.toString() === userId);
    if (!isParticipant) {
      if (req.user.isAdmin) {
        const allowed = await canAdminAccessConversation(conv);
        if (!allowed) {
          return res.status(403).json({
            success: false,
            error: "Admins can only read conversations that are reported, disputed, or support threads (FR-67)",
          });
        }
        await recordAuditLog({
          actorId: userId,
          actorRole: "admin",
          action: "admin_read_conversation",
          entityType: "Conversation",
          entityId: conv._id,
          note: "Admin accessed reported/disputed/support thread",
          req,
        });
      } else {
        return res.status(403).json({ success: false, error: "Not authorized" });
      }
    }

    const msgQuery = {
      conversation: conversationId,
      isActive: true,
      deletedFor: { $ne: userId },
    };
    if (search) {
      msgQuery.content = { $regex: search, $options: "i" };
    }

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const messages = await Message.find(msgQuery)
      .populate("sender", "username fullName avatar isAdmin isSeller sellerProfile.shopName")
      .populate("product", "title price images")
      .sort({ createdAt: -1 })
      .limit(parseInt(limit, 10))
      .skip(skip);

    if (isParticipant) {
      await Message.updateMany(
        {
          conversation: conversationId,
          sender: { $ne: userId },
          read: false,
        },
        {
          read: true,
          readAt: new Date(),
          $addToSet: { readBy: { user: userId, readAt: new Date() } },
        },
      );
      conv.unreadCounts.set(userId, 0);
      await conv.save();

      emitToRoom(`conversation:${conversationId}`, "messages-read", {
        conversationId,
        userId,
      });
    }

    res.json({
      success: true,
      data: messages.reverse(),
      pagination: {
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const sendMessage = async (req, res, next) => {
  try {
    const {
      conversationId,
      receiverId,
      content = "",
      type = "text",
      cardType = null,
      cardData = null,
      attachments = [],
      productId,
      orderId,
      refType = null,
      refId = null,
      conversationType = "listing",
    } = req.body;

    const senderId = req.user.id;

    // Validate attachments (FR-68)
    const attCheck = validateAttachmentUrls(attachments);
    if (!attCheck.valid) {
      return res.status(400).json({ success: false, error: attCheck.error });
    }

    let conv = null;
    if (conversationId) {
      conv = await Conversation.findById(conversationId);
      if (!conv) {
        return res.status(404).json({ success: false, error: "Conversation not found" });
      }
      if (!conv.participants.some((p) => p.toString() === senderId)) {
        if (req.user.isAdmin && (conv.type === "dispute" || conv.type === "support")) {
          conv.participants.push(senderId);
        } else {
          return res.status(403).json({ success: false, error: "Not a participant" });
        }
      }
    } else if (receiverId) {
      const receiver = await User.findById(receiverId);
      if (!receiver) {
        return res.status(404).json({ success: false, error: "Receiver not found" });
      }
      conv = await Conversation.findOne({
        participants: { $all: [senderId, receiverId], $size: 2 },
        ...(refId ? { refId } : {}),
      });
      if (!conv) {
        conv = await Conversation.create({
          type: conversationType,
          refType,
          refId,
          participants: [senderId, receiverId],
        });
      }
    } else {
      return res.status(400).json({
        success: false,
        error: "conversationId or receiverId is required",
      });
    }

    if (conv.type !== "dispute" && !req.user.isAdmin && conv.blockedBy && conv.blockedBy.length > 0) {
      return res.status(403).json({
        success: false,
        error: "Messaging is disabled in a blocked conversation",
      });
    }

    const otherParticipants = conv.participants.filter((p) => p.toString() !== senderId);
    const primaryReceiverId = receiverId || otherParticipants[0]?.toString();

    // Check user-level block list (bypassed for mediation in disputes/support)
    if (primaryReceiverId && conv.type !== "dispute" && conv.type !== "support") {
      const targetUser = await User.findById(primaryReceiverId).select("blockedUsers");
      if (targetUser?.blockedUsers?.some((b) => b.toString() === senderId)) {
        return res.status(403).json({
          success: false,
          error: "You cannot message this user",
        });
      }
    }

    // Contact masking check (FR-52, BR-16)
    let finalContent = content;
    let contactsMasked = false;
    const chatSettings = await getSetting("chatSettings");
    const shouldCheckMask = chatSettings?.maskContactsBeforeOrder !== false;

    if (
      shouldCheckMask &&
      conv.type !== "support" &&
      conv.type !== "dispute" &&
      primaryReceiverId &&
      containsContactDetails(content)
    ) {
      const established = await hasEstablishedTransaction(senderId, primaryReceiverId);
      if (!established) {
        finalContent = maskContactDetails(content);
        contactsMasked = true;
      }
    }

    const message = await Message.create({
      conversation: conv._id,
      sender: senderId,
      receiver: primaryReceiverId,
      content: finalContent,
      contactsMasked,
      type,
      cardType,
      cardData,
      attachments,
      product: productId,
      order: orderId,
    });

    conv.lastMessage = message._id;
    conv.lastMessageAt = new Date();
    for (const p of otherParticipants) {
      const key = p.toString();
      conv.unreadCounts.set(key, (conv.unreadCounts.get(key) || 0) + 1);
    }
    await conv.save();

    const populated = await Message.findById(message._id)
      .populate("sender", "username fullName avatar isAdmin isSeller sellerProfile.shopName")
      .populate("receiver", "username fullName avatar isAdmin isSeller sellerProfile.shopName")
      .populate("product", "title price images");

    emitToRoom(`conversation:${conv._id}`, "new-message", populated);
    for (const p of otherParticipants) {
      emitToUser(p, "new-message", populated);
      if (!conv.mutedBy?.some((m) => m.toString() === p.toString())) {
        notifyUser({
          recipient: p,
          sender: senderId,
          type: "chat",
          title: "New Message",
          message:
            type === "text"
              ? finalContent.slice(0, 100)
              : `Sent a ${type} message`,
          data: { conversationId: conv._id, messageId: message._id },
          priority: "low",
        }).catch(() => {});
      }
    }
    emitToUser(senderId, "message-sent", populated);

    res.status(201).json({
      success: true,
      data: populated,
    });
  } catch (error) {
    logger.error("Send message error:", error);
    next(error);
  }
};

/**
 * Legacy endpoint compatibility: GET /api/v1/chat/messages/:userId
 */
export const getMessages = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user.id;
    const { limit = 50, page = 1 } = req.query;
    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const messages = await Message.find({
      $or: [
        { sender: currentUserId, receiver: userId },
        { sender: userId, receiver: currentUserId },
      ],
      isActive: true,
      deletedFor: { $ne: currentUserId },
    })
      .populate("sender", "username fullName avatar")
      .populate("receiver", "username fullName avatar")
      .populate("product", "title price images")
      .sort({ createdAt: -1 })
      .limit(parseInt(limit, 10))
      .skip(skip);

    await Message.updateMany(
      { sender: userId, receiver: currentUserId, read: false },
      { read: true, readAt: new Date() },
    );

    emitToUser(userId, "messages-read", {
      userId: currentUserId,
      conversationId: [currentUserId, userId].sort().join("_"),
    });

    res.json({
      success: true,
      data: messages.reverse(),
      pagination: { page: parseInt(page, 10), limit: parseInt(limit, 10) },
    });
  } catch (error) {
    logger.error("Get messages error:", error);
    next(error);
  }
};

export const markAsRead = async (req, res, next) => {
  try {
    const { messageId } = req.params;
    const userId = req.user.id;
    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({ success: false, error: "Message not found" });
    }
    if (message.receiver?.toString() !== userId) {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }

    message.read = true;
    message.readAt = new Date();
    message.readBy.push({ user: userId, readAt: message.readAt });
    await message.save();

    emitToUser(message.sender, "message-read", {
      messageId,
      readAt: message.readAt,
    });

    res.json({ success: true, data: message });
  } catch (error) {
    next(error);
  }
};

export const deleteMessage = async (req, res, next) => {
  try {
    const message = await Message.findById(req.params.messageId);
    if (!message) {
      return res.status(404).json({ success: false, error: "Message not found" });
    }
    if (!message.deletedFor.includes(req.user.id)) {
      message.deletedFor.push(req.user.id);
      await message.save();
    }
    res.json({ success: true, message: "Message deleted" });
  } catch (error) {
    next(error);
  }
};

export const getUnreadCount = async (req, res, next) => {
  try {
    const count = await Message.countDocuments({
      receiver: req.user.id,
      read: false,
      isActive: true,
    });
    res.json({ success: true, data: { unreadCount: count } });
  } catch (error) {
    next(error);
  }
};

/**
 * FR-66: Mute, Block, Report a conversation
 */
export const muteConversation = async (req, res, next) => {
  try {
    const conv = await Conversation.findById(req.params.conversationId);
    if (!conv || !conv.participants.some((p) => p.toString() === req.user.id)) {
      return res.status(404).json({ success: false, error: "Conversation not found" });
    }
    const mute = req.body.muted !== false;
    if (mute) {
      if (!conv.mutedBy.some((m) => m.toString() === req.user.id)) {
        conv.mutedBy.push(req.user.id);
      }
    } else {
      conv.mutedBy = conv.mutedBy.filter((m) => m.toString() !== req.user.id);
    }
    await conv.save();
    res.json({ success: true, data: conv });
  } catch (error) {
    next(error);
  }
};

export const blockConversation = async (req, res, next) => {
  try {
    const conv = await Conversation.findById(req.params.conversationId);
    if (!conv || !conv.participants.some((p) => p.toString() === req.user.id)) {
      return res.status(404).json({ success: false, error: "Conversation not found" });
    }
    if (!conv.blockedBy.some((b) => b.toString() === req.user.id)) {
      conv.blockedBy.push(req.user.id);
    }
    await conv.save();
    res.json({ success: true, message: "Conversation blocked", data: conv });
  } catch (error) {
    next(error);
  }
};

export const reportConversation = async (req, res, next) => {
  try {
    const conv = await Conversation.findById(req.params.conversationId);
    if (!conv || !conv.participants.some((p) => p.toString() === req.user.id)) {
      return res.status(404).json({ success: false, error: "Conversation not found" });
    }
    conv.reported = {
      isReported: true,
      reportedBy: req.user.id,
      reason: req.body.reason || "Reported inappropriate behavior",
      reportedAt: new Date(),
    };
    await conv.save();
    res.json({
      success: true,
      message: "Conversation reported; admins can now review it",
      data: conv,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * FR-64: Seller quick replies
 */
export const getQuickReplies = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select("sellerProfile.quickReplies");
    res.json({ success: true, data: user?.sellerProfile?.quickReplies || [] });
  } catch (error) {
    next(error);
  }
};

export const saveQuickReplies = async (req, res, next) => {
  try {
    const { quickReplies = [] } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { "sellerProfile.quickReplies": quickReplies },
      { new: true },
    ).select("sellerProfile.quickReplies");
    res.json({ success: true, data: user.sellerProfile?.quickReplies || [] });
  } catch (error) {
    next(error);
  }
};
