const mongoose = require("mongoose");

const hubSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      unique: true,
      default: "default",
    },
    hubName: {
      type: String,
      trim: true,
      default: "HubCenter Logistics",
    },
    hubAddress: {
      type: String,
      trim: true,
      default: "Central Medical Hub",
    },
    supportPhone: {
      type: String,
      trim: true,
      default: "",
    },
    gstPercent: {
      type: Number,
      default: 5,
      min: 0,
      max: 28,
    },
    normalSlaHours: {
      type: Number,
      default: 6,
      min: 1,
    },
    urgentSlaHours: {
      type: Number,
      default: 2,
      min: 1,
    },
    defaultCommission: {
      type: Number,
      default: 30,
      min: 0,
    },
    defaultUrgentBonus: {
      type: Number,
      default: 15,
      min: 0,
    },
    maxCodHoldLimit: {
      type: Number,
      default: 25000,
      min: 0,
    },
    surgeConfig: {
      enabled: { type: Boolean, default: false },
      label: { type: String, trim: true, default: "Weather / Peak Surge" },
      fee: { type: Number, default: 0, min: 0 },
    },
    dailyCutoffHour: {
      type: Number,
      default: 20,
      min: 0,
      max: 23,
    },
    holidayDates: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("HubSettings", hubSettingsSchema);
