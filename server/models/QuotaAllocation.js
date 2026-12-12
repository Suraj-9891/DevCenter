const mongoose = require("mongoose");

const quotaAllocationSchema = new mongoose.Schema(
  {
    quotaCode: { type: String, required: true, unique: true, trim: true, uppercase: true },
    clinicName: { type: String, required: true, trim: true },
    doctorName: { type: String, trim: true, default: "" },
    drugName: { type: String, required: true, trim: true },
    periodMonth: { type: String, required: true, trim: true },
    monthlyCapUnits: { type: Number, required: true, min: 1 },
    consumedUnits: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ["Active", "Exhausted", "Suspended"],
      default: "Active",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("QuotaAllocation", quotaAllocationSchema);
