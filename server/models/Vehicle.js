const mongoose = require("mongoose");

const maintenanceLogSchema = new mongoose.Schema(
  {
    note: { type: String, required: true, trim: true },
    cost: { type: Number, default: 0, min: 0 },
    odometerKm: { type: Number, default: 0, min: 0 },
    loggedBy: { type: String, trim: true, default: "Admin" },
    loggedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const vehicleSchema = new mongoose.Schema(
  {
    plateNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    vehicleType: {
      type: String,
      enum: ["Bike", "Scooter", "Van", "EV", "Other"],
      default: "Bike",
    },
    modelName: {
      type: String,
      trim: true,
      default: "",
    },
    assignedRider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    insuranceExpiry: {
      type: Date,
      default: null,
    },
    pucExpiry: {
      type: Date,
      default: null,
    },
    currentOdometerKm: {
      type: Number,
      default: 0,
      min: 0,
    },
    nextServiceKm: {
      type: Number,
      default: 5000,
      min: 0,
    },
    status: {
      type: String,
      enum: ["Active", "In Service", "Grounded"],
      default: "Active",
    },
    maintenanceLogs: {
      type: [maintenanceLogSchema],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Vehicle", vehicleSchema);
