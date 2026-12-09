const mongoose = require("mongoose");

const vaultInspectionSchema = new mongoose.Schema(
  {
    auditCode: { type: String, required: true, unique: true, trim: true },
    auditorName: { type: String, required: true, trim: true },
    witnessName: { type: String, required: true, trim: true },
    sealCondition: {
      type: String,
      enum: ["Intact", "Replaced", "Tampered"],
      default: "Intact",
    },
    physicalCountMatched: { type: Boolean, default: true },
    cameraCheckOk: { type: Boolean, default: true },
    discrepancyNote: { type: String, trim: true, default: "" },
    inspectedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model("VaultInspection", vaultInspectionSchema);
