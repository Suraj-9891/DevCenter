const mongoose = require("mongoose");

const coldStorageLogSchema = new mongoose.Schema(
  {
    unitName: {
      type: String,
      required: true,
      trim: true,
    },
    unitCode: {
      type: String,
      trim: true,
      uppercase: true,
      default: "CLR-01",
    },
    branchCode: {
      type: String,
      trim: true,
      uppercase: true,
      default: "MAIN",
    },
    targetMinC: {
      type: Number,
      default: 2,
    },
    targetMaxC: {
      type: Number,
      default: 8,
    },
    recordedTempC: {
      type: Number,
      required: true,
    },
    excursionDetected: {
      type: Boolean,
      default: false,
    },
    recordedBy: {
      type: String,
      trim: true,
      default: "Admin",
    },
    note: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("ColdStorageLog", coldStorageLogSchema);
