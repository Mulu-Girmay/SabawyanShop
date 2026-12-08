import Notification from "../models/Notification.js";
import User from "../models/User.js";
import { sendEmail } from "../utils/email.js";
import { emitToUser } from "../services/realtime.js";
import logger from "../utils/logger.js";

export const getNotifications = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { type, read, limit = 20, page = 1, sort = "-createdAt" } = req.query;

    const query = { recipient: userId };
    if (type) query.type = type;
    if (read !== undefined) query.read = read === "true";

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(query)
        .populate("sender", "username fullName avatar")
        .sort(sort)
        .limit(parseInt(limit, 10))
        .skip(skip),
      Notification.countDocuments(query),
      Notification.countDocuments({ recipient: userId, read: false }),
    ]);

    res.json({
      success: true,
      data: notifications,
      unreadCount,
      pagination: {
        total,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        pages: Math.ceil(total / parseInt(limit, 10)),
      },
    });
  } catch (error) {
    logger.error("Get notifications error:", error);
    next(error);
  }
};

export const markAsRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const notification = await Notification.findById(id);
    if (!notification) {
      return res.status(404).json({ success: false, error: "Notification not found" });
    }
    if (notification.recipient.toString() !== userId) {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }

    notification.read = true;
    notification.readAt = new Date();
    await notification.save();

    const unreadCount = await Notification.countDocuments({
      recipient: userId,
      read: false,
    });

    emitToUser(userId, "notification-read", { notificationId: id, unreadCount });

    res.json({ success: true, data: notification });
  } catch (error) {
    next(error);
  }
};

export const markAllAsRead = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const result = await Notification.updateMany(
      { recipient: userId, read: false },
      { read: true, readAt: new Date() },
    );

    emitToUser(userId, "all-read", { unreadCount: 0 });

    res.json({
      success: true,
      message: "All notifications marked as read",
      data: { modifiedCount: result.modifiedCount },
    });
  } catch (error) {
    next(error);
  }
};

export const dismissNotification = async (req, res, next) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      return res.status(404).json({ success: false, error: "Notification not found" });
    }
    if (notification.recipient.toString() !== req.user.id) {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }
    notification.dismissed = true;
    await notification.save();
    res.json({ success: true, message: "Notification dismissed" });
  } catch (error) {
    next(error);
  }
};

export const deleteNotification = async (req, res, next) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      return res.status(404).json({ success: false, error: "Notification not found" });
    }
    if (notification.recipient.toString() !== req.user.id) {
      return res.status(403).json({ success: false, error: "Not authorized" });
    }
    await notification.deleteOne();
    res.json({ success: true, message: "Notification deleted" });
  } catch (error) {
    next(error);
  }
};

export const getUnreadCount = async (req, res, next) => {
  try {
    const count = await Notification.countDocuments({
      recipient: req.user.id,
      read: false,
    });
    res.json({ success: true, data: { unreadCount: count } });
  } catch (error) {
    next(error);
  }
};

export const sendRealtimeNotification = async (notification) => {
  try {
    const unreadCount = await Notification.countDocuments({
      recipient: notification.recipient,
      read: false,
    });
    emitToUser(notification.recipient, "new-notification", {
      notification,
      unreadCount,
    });

    if (!notification.emailed && notification.priority !== "low") {
      const recipient = await User.findById(notification.recipient);
      if (recipient && recipient.preferences?.notifications?.email && recipient.email) {
        await sendEmail({
          to: recipient.email,
          subject: notification.title,
          html: `<h2>${notification.title}</h2><p>${notification.message}</p>`,
        });
        notification.emailed = true;
        await notification.save();
      }
    }
  } catch (error) {
    logger.error("Send realtime notification error:", error);
  }
};

export const createNotification = async (data) => {
  const notification = await Notification.create(data);
  await sendRealtimeNotification(notification);
  return notification;
};
