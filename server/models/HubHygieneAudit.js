const mongoose = require("mongoose");

const hubHygieneAuditSchema = new mongoose.Schema(
  {
    auditCode: { type: String, required: true, unique: true, trim: true, uppercase: true },
    areaName: {
      type: String,
      enum: ["Cold Room", "Dispensing Counter", "Narcotics Cage", "Loading Bay", "Packing Zone"],
      default: "Cold Room",
    },
    tempC: { type: Number, required: true },
    humidityPct: { type: Number, required: true, min: 0, max: 100 },
    pestCheckOk: { type: Boolean, default: true },
    sanitizerRestocked: { type: Boolean, default: true },
    scorePct: { type: Number, default: 100, min: 0, max: 100 },
    inspectorName: { type: String, required: true, trim: true },
    findings: { type: String, trim: true, default: "" },
    auditedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model("HubHygieneAudit", hubHygieneAuditSchema);
