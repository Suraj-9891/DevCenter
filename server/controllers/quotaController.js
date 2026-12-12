const mongoose = require("mongoose");
const QuotaAllocation = require("../models/QuotaAllocation");
const { recordAudit } = require("../middlewares/rateLimiter");

exports.getQuotas = async (req, res) => {
  try {
    const list = await QuotaAllocation.find().sort({ createdAt: -1 }).lean();
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createQuota = async (req, res) => {
  try {
    const { clinicName, doctorName, drugName, periodMonth, monthlyCapUnits } = req.body || {};
    const cap = Number(monthlyCapUnits);
    if (!clinicName?.trim() || !drugName?.trim() || Number.isNaN(cap) || cap < 1) {
      return res
        .status(400)
        .json({ message: "Clinic name, drug name, and positive monthly cap are required" });
    }
    const doc = await QuotaAllocation.create({
      quotaCode: `QTA-${Math.floor(100000 + Math.random() * 900000)}`,
      clinicName: clinicName.trim(),
      doctorName: (doctorName || "").toString().trim(),
      drugName: drugName.trim(),
      periodMonth: (periodMonth || new Date().toISOString().slice(0, 7)).trim(),
      monthlyCapUnits: cap,
      consumedUnits: 0,
      status: "Active",
    });
    await recordAudit({
      action: "CONTROLLED_QUOTA_SET",
      req,
      target: doc.quotaCode,
      details: `${doc.clinicName}: ${doc.drugName} (${doc.monthlyCapUnits} cap)`,
    });
    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.consumeQuota = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid quota ID" });
    }
    const units = Math.max(1, Number(req.body?.units) || 1);
    const doc = await QuotaAllocation.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Quota allocation not found" });
    if (doc.status === "Suspended") {
      return res.status(400).json({ message: "This clinic quota is currently suspended" });
    }
    if (doc.consumedUnits + units > doc.monthlyCapUnits) {
      return res.status(400).json({
        message: `Monthly quota cap exceeded (${doc.consumedUnits}/${doc.monthlyCapUnits} used)`,
      });
    }
    doc.consumedUnits += units;
    if (doc.consumedUnits >= doc.monthlyCapUnits) doc.status = "Exhausted";
    await doc.save();
    res.json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateQuota = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid quota ID" });
    }
    const doc = await QuotaAllocation.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Quota not found" });
    if (["Active", "Exhausted", "Suspended"].includes(req.body?.status)) {
      doc.status = req.body.status;
    }
    await doc.save();
    res.json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteQuota = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid quota ID" });
    }
    const deleted = await QuotaAllocation.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Quota not found" });
    res.json({ message: "Quota removed" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
