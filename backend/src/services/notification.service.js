import Notification from "../models/Notification.js";
import User from "../models/User.js";
import { emitToUser } from "./realtime.js";
import { sendEmail } from "../utils/email.js";
import logger from "../utils/logger.js";

const isWithinQuietHours = (quietHours) => {
  if (!quietHours?.enabled || !quietHours.start || !quietHours.end) return false;
  const now = new Date();
  const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  if (quietHours.start <= quietHours.end) {
    return hhmm >= quietHours.start && hhmm <= quietHours.end;
  }
  return hhmm >= quietHours.start || hhmm <= quietHours.end;
};

export const notifyUser = async ({
  recipient,
  sender = null,
  type = "system",
  title,
  message,
  data = {},
  priority = "medium",
  sendEmailFlag = false,
}) => {
  try {
    const user = await User.findById(recipient).select(
      "email preferences language fullName",
    );
    if (!user) return null;

    const notifPrefs = user.preferences?.notifications || {};
    const quiet = isWithinQuietHours(notifPrefs.quietHours);

    const notification = await Notification.create({
      recipient,
      sender,
      type,
      title,
      message,
      data,
      priority,
    });

    if (notifPrefs.inApp !== false) {
      const unreadCount = await Notification.countDocuments({
        recipient,
        read: false,
      });
      emitToUser(recipient, "new-notification", {
        notification,
        unreadCount,
        quietHoursActive: quiet,
      });
    }

    if (
      !quiet &&
      (sendEmailFlag || priority === "high" || priority === "urgent") &&
      notifPrefs.email !== false &&
      user.email
    ) {
      sendEmail({
        to: user.email,
        subject: `SabawyanShop: ${title}`,
        html: `<h2>${title}</h2><p>${message}</p>`,
      })
        .then(async () => {
          notification.emailed = true;
          await notification.save();
        })
        .catch((err) => logger.warn("Email notification skipped:", err.message));
    }

    return notification;
  } catch (error) {
    logger.error("notifyUser error:", error);
    return null;
  }
};
