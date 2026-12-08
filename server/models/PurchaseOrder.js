const mongoose = require("mongoose");

const poItemSchema = new mongoose.Schema(
  {
    medicineId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MedicineItem",
      default: null,
    },
    name: { type: String, required: true, trim: true },
    sku: { type: String, trim: true, uppercase: true, default: "" },
    qty: { type: Number, required: true, min: 1 },
    unitCost: { type: Number, default: 0, min: 0 },
    batchNumber: { type: String, trim: true, uppercase: true, default: "" },
    expiryDate: { type: Date, default: null },
  },
  { _id: false }
);

const purchaseOrderSchema = new mongoose.Schema(
  {
    poNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Supplier",
      default: null,
    },
    supplierName: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["Draft", "Ordered", "Received", "Cancelled"],
      default: "Ordered",
    },
    items: {
      type: [poItemSchema],
      default: [],
    },
    totalCost: {
      type: Number,
      default: 0,
      min: 0,
    },
    note: {
      type: String,
      trim: true,
      default: "",
    },
    receivedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("PurchaseOrder", purchaseOrderSchema);
