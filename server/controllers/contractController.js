const mongoose = require("mongoose");
const RateContract = require("../models/RateContract");
const { recordAudit } = require("../middlewares/rateLimiter");

exports.getContracts = async (req, res) => {
  try {
    const list = await RateContract.find().sort({ createdAt: -1 }).lean();
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createContract = async (req, res) => {
  try {
    const {
      clientName,
      categoryScope,
      discountPct,
      creditTermDays,
      slaTargetMins,
      validUntil,
      notes,
    } = req.body || {};
    if (!clientName?.trim() || !validUntil) {
      return res.status(400).json({ message: "Client name and contract end date are required" });
    }
    const doc = await RateContract.create({
      contractCode: `CTR-${Math.floor(100000 + Math.random() * 900000)}`,
      clientName: clientName.trim(),
      categoryScope: (categoryScope || "All Medicines & Biologics").trim(),
      discountPct: Math.min(60, Math.max(0, Number(discountPct) || 8)),
      creditTermDays: Math.max(0, Number(creditTermDays) || 15),
      slaTargetMins: Math.max(15, Number(slaTargetMins) || 90),
      validUntil: new Date(validUntil),
      notes: (notes || "").toString().trim(),
    });
    await recordAudit({
      action: "RATE_CONTRACT_CREATED",
      req,
      target: doc.contractCode,
      details: `${doc.clientName} (${doc.discountPct}% off)`,
    });
    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateContract = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid contract ID" });
    }
    const doc = await RateContract.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Contract not found" });

    if (["Active", "Expiring Soon", "Suspended", "Expired"].includes(req.body?.status)) {
      doc.status = req.body.status;
    }
    if (req.body?.discountPct !== undefined) {
      doc.discountPct = Math.min(60, Math.max(0, Number(req.body.discountPct) || 0));
    }
    if (req.body?.validUntil) doc.validUntil = new Date(req.body.validUntil);
    await doc.save();
    res.json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteContract = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid contract ID" });
    }
    const deleted = await RateContract.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Contract not found" });
    res.json({ message: "Contract removed" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
