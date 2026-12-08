const mongoose = require("mongoose");

const labSampleSchema = new mongoose.Schema(
  {
    sampleCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    patientName: {
      type: String,
      required: true,
      trim: true,
    },
    patientPhone: {
      type: String,
      trim: true,
      default: "",
    },
    testType: {
      type: String,
      required: true,
      trim: true,
    },
    biohazardSeal: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
    },
    pickupAddress: {
      type: String,
      trim: true,
      required: true,
    },
    targetLabName: {
      type: String,
      trim: true,
      default: "Central Pathology Lab",
    },
    carrierTempC: {
      type: Number,
      default: null,
    },
    assignedRider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    status: {
      type: String,
      enum: ["Scheduled", "Collected", "Lab Dropped", "Report Ready"],
      default: "Scheduled",
    },
    collectedAt: {
      type: Date,
      default: null,
    },
    droppedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("LabSample", labSampleSchema);
