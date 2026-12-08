const mongoose = require("mongoose");

const adrReportSchema = new mongoose.Schema(
  {
    reportCode: { type: String, required: true, unique: true, trim: true },
    orderId: { type: String, trim: true, default: "" },
    patientName: { type: String, required: true, trim: true },
    patientPhone: { type: String, required: true, trim: true },
    medicineName: { type: String, required: true, trim: true },
    batchNumber: { type: String, trim: true, uppercase: true, default: "" },
    severity: {
      type: String,
      enum: ["Mild", "Moderate", "Severe", "Critical"],
      default: "Mild",
    },
    symptoms: { type: String, required: true, trim: true },
    reportedBy: {
      type: String,
      enum: ["Patient", "Pharmacist", "Doctor"],
      default: "Patient",
    },
    actionTaken: { type: String, trim: true, default: "" },
    status: {
      type: String,
      enum: ["Open", "Under Clinical Review", "Escalated to Manufacturer", "Closed"],
      default: "Open",
    },
    reviewedBy: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("AdrReport", adrReportSchema);
