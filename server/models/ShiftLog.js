const mongoose = require("mongoose");

const shiftLogSchema = new mongoose.Schema(
  {
    rider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    startedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    endedAt: {
      type: Date,
      default: null,
    },
    durationMinutes: {
      type: Number,
      default: 0,
      min: 0,
    },
    clockInGeo: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },
    clockOutGeo: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },
    preShiftChecklist: {
      thermalBoxReady: { type: Boolean, default: false },
      icePacksCount: { type: Number, default: 0, min: 0 },
      batteryOk: { type: Boolean, default: false },
      helmetWorn: { type: Boolean, default: false },
      odometerStartKm: { type: Number, default: 0, min: 0 },
      completedAt: { type: Date, default: null },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("ShiftLog", shiftLogSchema);
