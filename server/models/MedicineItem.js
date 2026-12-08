const mongoose = require("mongoose");

const medicineItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    sku: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    category: {
      type: String,
      trim: true,
      default: "General",
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    stockQty: {
      type: Number,
      default: 0,
      min: 0,
    },
    lowStockThreshold: {
      type: Number,
      default: 10,
      min: 0,
    },
    expiryDate: {
      type: Date,
      default: null,
    },
    batchNumber: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
    },
    hsnCode: {
      type: String,
      trim: true,
      default: "3004",
    },
    manufacturer: {
      type: String,
      trim: true,
      default: "",
    },
    isQuarantined: {
      type: Boolean,
      default: false,
    },
    requiresColdChain: {
      type: Boolean,
      default: false,
    },
    requiresPrescription: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("MedicineItem", medicineItemSchema);
