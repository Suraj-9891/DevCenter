const mongoose = require("mongoose");
const SpoilageClaim = require("../models/SpoilageClaim");
const { recordAudit } = require("../middlewares/rateLimiter");

exports.getSpoilageClaims = async (req, res) => {
  try {
    const list = await SpoilageClaim.find().sort({ createdAt: -1 }).lean();
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createSpoilageClaim = async (req, res) => {
  try {
    const { orderId, medicineName, estimatedLossInr, cause, insurerRef, notes } = req.body || {};
    const loss = Number(estimatedLossInr);
    if (!medicineName?.trim() || Number.isNaN(loss) || loss <= 0) {
      return res.status(400).json({ message: "Medicine name and positive loss amount are required" });
    }
    const doc = await SpoilageClaim.create({
      claimCode: `SPL-${Math.floor(100000 + Math.random() * 900000)}`,
      orderId: (orderId || "").toString().trim(),
      medicineName: medicineName.trim(),
      estimatedLossInr: loss,
      cause: ["Temp Excursion", "Breakage", "Water Damage", "Accident", "Other"].includes(cause)
        ? cause
        : "Temp Excursion",
      insurerRef: (insurerRef || "").toString().trim(),
      notes: (notes || "").toString().trim(),
      status: "Filed",
    });
    await recordAudit({
      action: "SPOILAGE_CLAIM_FILED",
      req,
      target: doc.claimCode,
      details: `${doc.medicineName} — ₹${doc.estimatedLossInr}`,
    });
    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateSpoilageClaim = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid claim ID" });
    }
    const doc = await SpoilageClaim.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Spoilage claim not found" });

    if (["Draft", "Filed", "Surveyed", "Settled", "Rejected"].includes(req.body?.status)) {
      doc.status = req.body.status;
    }
    if (req.body?.settledAmountInr !== undefined) {
      doc.settledAmountInr = Math.max(0, Number(req.body.settledAmountInr) || 0);
    }
    await doc.save();
    res.json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteSpoilageClaim = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid claim ID" });
    }
    const deleted = await SpoilageClaim.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Spoilage claim not found" });
    res.json({ message: "Spoilage claim deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
