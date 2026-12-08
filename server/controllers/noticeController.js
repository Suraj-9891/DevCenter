const mongoose = require("mongoose");
const BroadcastNotice = require("../models/BroadcastNotice");
const { broadcastEvent } = require("../utils/eventBus");

exports.getActiveNotices = async (req, res) => {
  try {
    const roleFilter = req.user.role === "admin" ? ["all", "admin"] : ["all", "delivery"];
    const notices = await BroadcastNotice.find({
      isActive: true,
      audience: { $in: roleFilter },
    })
      .sort({ createdAt: -1 })
      .limit(5);
    res.json(notices);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createNotice = async (req, res) => {
  try {
    const { title, message, severity, audience } = req.body;
    if (!title?.trim() || !message?.trim()) {
      return res.status(400).json({ message: "Title and message are required" });
    }

    const notice = await BroadcastNotice.create({
      title: title.trim(),
      message: message.trim(),
      severity: ["info", "warning", "urgent"].includes(severity) ? severity : "info",
      audience: ["all", "delivery", "admin"].includes(audience) ? audience : "all",
      createdBy: req.user._id,
    });

    broadcastEvent("notice:updated", { noticeId: notice._id, title: notice.title });
    res.status(201).json(notice);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteNotice = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid notice ID" });
    }
    const deleted = await BroadcastNotice.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Notice not found" });
    broadcastEvent("notice:updated", { deletedId: req.params.id });
    res.json({ message: "Broadcast removed" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
