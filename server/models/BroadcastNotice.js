const mongoose = require("mongoose");

const broadcastNoticeSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    severity: {
      type: String,
      enum: ["info", "warning", "urgent"],
      default: "info",
    },
    audience: {
      type: String,
      enum: ["all", "delivery", "admin"],
      default: "all",
    },
    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("BroadcastNotice", broadcastNoticeSchema);
