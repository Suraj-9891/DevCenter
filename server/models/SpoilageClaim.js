const mongoose = require("mongoose");

const spoilageClaimSchema = new mongoose.Schema(
  {
    claimCode: { type: String, required: true, unique: true, trim: true, uppercase: true },
    orderId: { type: String, trim: true, default: "" },
    medicineName: { type: String, required: true, trim: true },
    estimatedLossInr: { type: Number, required: true, min: 0 },
    settledAmountInr: { type: Number, default: 0, min: 0 },
    cause: {
      type: String,
      enum: ["Temp Excursion", "Breakage", "Water Damage", "Accident", "Other"],
      default: "Temp Excursion",
    },
    insurerRef: { type: String, trim: true, default: "" },
    status: {
      type: String,
      enum: ["Draft", "Filed", "Surveyed", "Settled", "Rejected"],
      default: "Filed",
    },
    notes: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("SpoilageClaim", spoilageClaimSchema);
