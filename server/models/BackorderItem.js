const mongoose = require("mongoose");

const backorderItemSchema = new mongoose.Schema(
  {
    ticketCode: { type: String, required: true, unique: true, trim: true },
    orderId: { type: String, trim: true, default: "" },
    medicineName: { type: String, required: true, trim: true },
    sku: { type: String, trim: true, uppercase: true, default: "" },
    requestedQty: { type: Number, required: true, min: 1 },
    availableQty: { type: Number, default: 0, min: 0 },
    shortfallQty: { type: Number, default: 1, min: 0 },
    patientName: { type: String, required: true, trim: true },
    patientPhone: { type: String, trim: true, default: "" },
    supplierName: { type: String, trim: true, default: "" },
    expectedRestockAt: { type: Date, default: null },
    status: {
      type: String,
      enum: ["Waiting Restock", "PO Placed", "Allocated", "Fulfilled"],
      default: "Waiting Restock",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("BackorderItem", backorderItemSchema);
