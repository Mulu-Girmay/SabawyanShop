import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import Dispute from "../models/Dispute.js";
import User from "../models/User.js";
import { recordAuditLog } from "../utils/audit.js";
import logger from "../utils/logger.js";

const authorizeConversationRoom = async (socket, conversationId) => {
  const conv = await Conversation.findById(conversationId);
  if (!conv) return { allowed: false, error: "Conversation not found" };

  if (conv.participants.some((p) => p.toString() === socket.userId)) {
    return { allowed: true, conv };
  }

  if (socket.isAdmin) {
    const hasOpenDispute =
      conv.disputeId &&
      (await Dispute.exists({
        _id: conv.disputeId,
        status: { $in: ["open", "under_review"] },
      }));

    if (
      conv.type === "support" ||
      conv.type === "dispute" ||
      conv.reported?.isReported ||
      hasOpenDispute
    ) {
      await recordAuditLog({
        actorId: socket.userId,
        actorRole: "admin",
        action: "admin_socket_join_conversation",
        entityType: "Conversation",
        entityId: conv._id,
        note: "Admin joined reported/disputed/support conversation socket room",
      });
      return { allowed: true, conv };
    }
  }

  return { allowed: false, error: "Not authorized to join this conversation" };
};

export default (io, socket) => {
  // Room membership authorization (SRS Chat requirement)
  socket.on("join-conversation", async (data, ack) => {
    try {
      const conversationId = typeof data === "string" ? data : data?.conversationId;
      if (!conversationId) {
        if (ack) ack({ success: false, error: "conversationId required" });
        return;
      }

      const auth = await authorizeConversationRoom(socket, conversationId);
      if (!auth.allowed) {
        socket.emit("chat-error", { error: auth.error });
        if (ack) ack({ success: false, error: auth.error });
        return;
      }

      socket.join(`conversation:${conversationId}`);
      if (ack) ack({ success: true, conversationId });
    } catch (error) {
      logger.error("Join conversation socket error:", error);
      if (ack) ack({ success: false, error: "Failed to join conversation" });
    }
  });

  socket.on("leave-conversation", (data) => {
    const conversationId = typeof data === "string" ? data : data?.conversationId;
    if (conversationId) {
      socket.leave(`conversation:${conversationId}`);
    }
  });

  socket.on("typing", (data) => {
    if (data?.conversationId) {
      socket.to(`conversation:${data.conversationId}`).emit("typing", {
        conversationId: data.conversationId,
        senderId: socket.userId,
        username: socket.username,
      });
    } else if (data?.receiverId) {
      socket.to(`user:${data.receiverId}`).emit("typing", {
        senderId: socket.userId,
        username: socket.username,
      });
    }
  });

  socket.on("stop-typing", (data) => {
    if (data?.conversationId) {
      socket.to(`conversation:${data.conversationId}`).emit("stop-typing", {
        conversationId: data.conversationId,
        senderId: socket.userId,
      });
    } else if (data?.receiverId) {
      socket.to(`user:${data.receiverId}`).emit("stop-typing", {
        senderId: socket.userId,
      });
    }
  });

  socket.on("message-delivered", async (data) => {
    try {
      const { messageId } = data || {};
      if (!messageId) return;

      const message = await Message.findByIdAndUpdate(
        messageId,
        {
          delivered: true,
          deliveredAt: new Date(),
          $addToSet: { deliveredTo: { user: socket.userId, deliveredAt: new Date() } },
        },
        { new: true },
      );

      if (message) {
        io.to(`user:${message.sender}`).emit("message-delivered", {
          messageId,
          deliveredAt: message.deliveredAt,
        });
      }
    } catch (error) {
      logger.error("Message delivery error:", error);
    }
  });

  socket.on("user-online", async () => {
    try {
      await User.findByIdAndUpdate(socket.userId, {
        isOnline: true,
        lastActive: new Date(),
      });
      io.emit("user-online", { userId: socket.userId });
    } catch (error) {
      logger.error("User online error:", error);
    }
  });

  socket.on("disconnect", async () => {
    try {
      await User.findByIdAndUpdate(socket.userId, {
        isOnline: false,
        lastActive: new Date(),
      });
      io.emit("user-offline", { userId: socket.userId });
    } catch (error) {
      logger.error("User offline error:", error);
    }
  });
};
