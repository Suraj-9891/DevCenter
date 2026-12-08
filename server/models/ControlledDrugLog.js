const mongoose = require("mongoose");

const controlledDrugLogSchema = new mongoose.Schema(
  {
    entryCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    drugName: {
      type: String,
      required: true,
      trim: true,
    },
    scheduleClass: {
      type: String,
      enum: ["Schedule X", "Narcotic", "Psychotropic"],
      default: "Schedule X",
    },
    batchNumber: {
      type: String,
      trim: true,
      uppercase: true,
      required: true,
    },
    qtyDispensed: {
      type: Number,
      required: true,
      min: 1,
    },
    balanceAfter: {
      type: Number,
      default: 0,
      min: 0,
    },
    orderId: {
      type: String,
      trim: true,
      default: "",
    },
    prescriptionRef: {
      type: String,
      trim: true,
      default: "",
    },
    patientName: {
      type: String,
      trim: true,
      required: true,
    },
    pharmacistName: {
      type: String,
      trim: true,
      required: true,
    },
    witnessName: {
      type: String,
      trim: true,
      required: true,
    },
    dispensedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("ControlledDrugLog", controlledDrugLogSchema);
