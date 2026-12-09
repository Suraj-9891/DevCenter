const mongoose = require("mongoose");
const VendorInvoice = require("../models/VendorInvoice");
const { recordAudit } = require("../middlewares/rateLimiter");

exports.getVendorBills = async (req, res) => {
  try {
    const list = await VendorInvoice.find().sort({ dueDate: 1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createVendorBill = async (req, res) => {
  try {
    const { invoiceNo, supplierName, gstin, poNumber, invoiceDate, dueDate, baseAmount, gstAmount } =
      req.body;
    if (!invoiceNo?.trim() || !supplierName?.trim() || !dueDate || baseAmount === undefined) {
      return res
        .status(400)
        .json({ message: "Invoice No, supplier name, due date, and base amount are required" });
    }
    const base = Math.max(0, Number(baseAmount) || 0);
    const gst = Math.max(0, Number(gstAmount) || 0);
    const doc = await VendorInvoice.create({
      invoiceNo: invoiceNo.trim().toUpperCase(),
      supplierName: supplierName.trim(),
      gstin: (gstin || "").toString().trim().toUpperCase(),
      poNumber: (poNumber || "").toString().trim().toUpperCase(),
      invoiceDate: invoiceDate ? new Date(invoiceDate) : new Date(),
      dueDate: new Date(dueDate),
      baseAmount: base,
      gstAmount: gst,
      totalAmount: Number((base + gst).toFixed(2)),
      paymentStatus: "Unpaid",
      itcMatched: Boolean(gstin && gstin.trim().length >= 10),
    });

    await recordAudit({
      action: "VENDOR_INVOICE_ADDED",
      req,
      target: doc.invoiceNo,
      details: `${doc.supplierName} — ₹${doc.totalAmount}`,
    });
    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.payVendorBill = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid invoice ID" });
    }
    const { paymentStatus, utrRef, itcMatched } = req.body || {};
    const doc = await VendorInvoice.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Vendor invoice not found" });

    if (["Unpaid", "Partial", "Paid"].includes(paymentStatus)) {
      doc.paymentStatus = paymentStatus;
      if (paymentStatus === "Paid") doc.paidAt = new Date();
    } else {
      doc.paymentStatus = "Paid";
      doc.paidAt = new Date();
    }
    if (utrRef !== undefined) doc.utrRef = utrRef.toString().trim();
    if (typeof itcMatched === "boolean") doc.itcMatched = itcMatched;
    await doc.save();

    res.json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteVendorBill = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid invoice ID" });
    }
    const doc = await VendorInvoice.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ message: "Vendor invoice not found" });
    res.json({ message: "Vendor invoice deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
