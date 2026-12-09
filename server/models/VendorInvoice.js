const mongoose = require("mongoose");

const vendorInvoiceSchema = new mongoose.Schema(
  {
    invoiceNo: { type: String, required: true, trim: true, uppercase: true },
    supplierName: { type: String, required: true, trim: true },
    gstin: { type: String, trim: true, uppercase: true, default: "" },
    poNumber: { type: String, trim: true, uppercase: true, default: "" },
    invoiceDate: { type: Date, default: Date.now },
    dueDate: { type: Date, required: true },
    baseAmount: { type: Number, required: true, min: 0 },
    gstAmount: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    paymentStatus: {
      type: String,
      enum: ["Unpaid", "Partial", "Paid"],
      default: "Unpaid",
    },
    itcMatched: { type: Boolean, default: false },
    utrRef: { type: String, trim: true, default: "" },
    paidAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("VendorInvoice", vendorInvoiceSchema);
