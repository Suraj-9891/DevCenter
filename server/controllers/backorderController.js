const mongoose = require("mongoose");
const BackorderItem = require("../models/BackorderItem");
const { recordAudit } = require("../middlewares/rateLimiter");

const STAGES = ["Waiting Restock", "PO Placed", "Allocated", "Fulfilled"];

exports.getBackorders = async (req, res) => {
  try {
    const list = await BackorderItem.find().sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createBackorder = async (req, res) => {
  try {
    const {
      orderId,
      medicineName,
      sku,
      requestedQty,
      availableQty,
      patientName,
      patientPhone,
      supplierName,
      expectedRestockAt,
    } = req.body;

    if (!medicineName?.trim() || !patientName?.trim() || !requestedQty) {
      return res
        .status(400)
        .json({ message: "Medicine name, patient name, and requested quantity are required" });
    }

    const reqNum = Math.max(1, Number(requestedQty) || 1);
    const availNum = Math.max(0, Number(availableQty) || 0);
    const doc = await BackorderItem.create({
      ticketCode: `BKO-${Math.floor(100000 + Math.random() * 900000)}`,
      orderId: (orderId || "").toString().trim(),
      medicineName: medicineName.trim(),
      sku: (sku || "").toString().trim().toUpperCase(),
      requestedQty: reqNum,
      availableQty: availNum,
      shortfallQty: Math.max(0, reqNum - availNum),
      patientName: patientName.trim(),
      patientPhone: (patientPhone || "").toString().trim(),
      supplierName: (supplierName || "").toString().trim(),
      expectedRestockAt: expectedRestockAt ? new Date(expectedRestockAt) : null,
      status: "Waiting Restock",
    });

    await recordAudit({
      action: "BACKORDER_CREATED",
      req,
      target: doc.ticketCode,
      details: `${doc.medicineName} (Shortfall: ${doc.shortfallQty})`,
    });
    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateBackorderStage = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid backorder ID" });
    }
    const { status } = req.body;
    if (!STAGES.includes(status)) {
      return res.status(400).json({ message: "Invalid backorder status" });
    }
    const doc = await BackorderItem.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!doc) return res.status(404).json({ message: "Backorder record not found" });
    res.json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteBackorder = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid backorder ID" });
    }
    const doc = await BackorderItem.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ message: "Backorder record not found" });
    res.json({ message: "Backorder deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
