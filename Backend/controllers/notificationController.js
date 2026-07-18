import Notification from "../models/Notification.js";

// GET /api/notifications  — current user's notifications + unread count
export const getNotifications = async (req, res, next) => {
  try {
    const [notifications, unread] = await Promise.all([
      Notification.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(30),
      Notification.countDocuments({ userId: req.user._id, read: false }),
    ]);
    res.json({ notifications, unread });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/notifications/read  — mark all as read
export const markAllRead = async (req, res, next) => {
  try {
    await Notification.updateMany({ userId: req.user._id, read: false }, { read: true });
    res.json({ message: "All marked read." });
  } catch (err) {
    next(err);
  }
};
