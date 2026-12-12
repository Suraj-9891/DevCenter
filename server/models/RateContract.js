const mongoose = require("mongoose");

const rateContractSchema = new mongoose.Schema(
  {
    contractCode: { type: String, required: true, unique: true, trim: true, uppercase: true },
    clientName: { type: String, required: true, trim: true },
    categoryScope: { type: String, trim: true, default: "All Medicines & Biologics" },
    discountPct: { type: Number, default: 8, min: 0, max: 60 },
    creditTermDays: { type: Number, default: 15, min: 0 },
    slaTargetMins: { type: Number, default: 90, min: 15 },
    validFrom: { type: Date, default: Date.now },
    validUntil: { type: Date, required: true },
    status: {
      type: String,
      enum: ["Active", "Expiring Soon", "Suspended", "Expired"],
      default: "Active",
    },
    notes: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("RateContract", rateContractSchema);
