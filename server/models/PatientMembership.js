const mongoose = require("mongoose");

const patientMembershipSchema = new mongoose.Schema(
  {
    memberCode: { type: String, required: true, unique: true, trim: true },
    patientName: { type: String, required: true, trim: true },
    patientPhone: { type: String, required: true, trim: true },
    planTier: {
      type: String,
      enum: ["Silver Chronic", "Gold Cold-Chain", "Platinum Family"],
      default: "Silver Chronic",
    },
    freeDeliveryLimit: { type: Number, default: 4, min: 0 },
    usedDeliveries: { type: Number, default: 0, min: 0 },
    discountPct: { type: Number, default: 5, min: 0, max: 50 },
    validUntil: { type: Date, required: true },
    status: {
      type: String,
      enum: ["Active", "Paused", "Expired"],
      default: "Active",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("PatientMembership", patientMembershipSchema);
