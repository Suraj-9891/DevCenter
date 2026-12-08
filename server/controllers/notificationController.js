const Notification = require("../models/Notification");

exports.getNotifications = async (req, res) => {
  try {
    const query =
      req.user.role === "admin"
        ? { $or: [{ recipientRole: "admin" }, { recipientUser: req.user._id }] }
        : { recipientUser: req.user._id };

    const items = await Notification.find(query).sort({ createdAt: -1 }).limit(35);
    const unreadCount = items.filter((n) => !n.read).length;
    res.json({ items, unreadCount });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.markAllRead = async (req, res) => {
  try {
    const query =
      req.user.role === "admin"
        ? { $or: [{ recipientRole: "admin" }, { recipientUser: req.user._id }], read: false }
        : { recipientUser: req.user._id, read: false };

    await Notification.updateMany(query, { $set: { read: true } });
    res.json({ message: "Notifications marked read" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
