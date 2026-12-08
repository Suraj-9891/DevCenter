const mongoose = require("mongoose");

const adherencePlanSchema = new mongoose.Schema(
  {
    patientName: { type: String, required: true, trim: true },
    contact: { type: String, required: true, trim: true },
    medicineName: { type: String, required: true, trim: true },
    dosageSchedule: { type: String, trim: true, default: "Once daily" },
    daysSupply: { type: Number, default: 30, min: 1 },
    nextReminderAt: { type: Date, required: true },
    lastRemindedAt: { type: Date, default: null },
    reminderCount: { type: Number, default: 0, min: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("AdherencePlan", adherencePlanSchema);
