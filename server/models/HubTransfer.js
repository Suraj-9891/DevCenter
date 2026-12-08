const mongoose = require("mongoose");

const transferItemSchema = new mongoose.Schema(
  {
    sku: { type: String, trim: true, uppercase: true, default: "" },
    name: { type: String, trim: true, required: true },
    qty: { type: Number, min: 1, default: 1 },
  },
  { _id: false }
);

const hubTransferSchema = new mongoose.Schema(
  {
    transferCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    fromBranch: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    toBranch: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    items: {
      type: [transferItemSchema],
      default: [],
    },
    driverName: {
      type: String,
      trim: true,
      default: "",
    },
    vehiclePlate: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
    },
    note: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: ["Packed", "In Transit", "Received"],
      default: "Packed",
    },
    dispatchedAt: {
      type: Date,
      default: null,
    },
    receivedAt: {
      type: Date,
      default: null,
    },
    createdBy: {
      type: String,
      trim: true,
      default: "Admin",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("HubTransfer", hubTransferSchema);
