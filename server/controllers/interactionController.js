const mongoose = require("mongoose");
const DrugInteraction = require("../models/DrugInteraction");
const { recordAudit } = require("../middlewares/rateLimiter");

exports.getInteractions = async (req, res) => {
  try {
    const list = await DrugInteraction.find().sort({ createdAt: -1 }).lean();
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createInteraction = async (req, res) => {
  try {
    const { drugA, drugB, severity, clinicalEffect, recommendation } = req.body || {};
    if (!drugA?.trim() || !drugB?.trim() || !clinicalEffect?.trim()) {
      return res
        .status(400)
        .json({ message: "Drug A, Drug B, and clinical effect are required" });
    }
    const doc = await DrugInteraction.create({
      pairCode: `INT-${Math.floor(100000 + Math.random() * 900000)}`,
      drugA: drugA.trim(),
      drugB: drugB.trim(),
      severity: ["Contraindicated", "Major", "Moderate"].includes(severity)
        ? severity
        : "Major",
      clinicalEffect: clinicalEffect.trim(),
      recommendation: (recommendation || "Verify with prescriber before dispatch").trim(),
    });
    await recordAudit({
      action: "DRUG_INTERACTION_ADDED",
      req,
      target: doc.pairCode,
      details: `${doc.drugA} + ${doc.drugB} (${doc.severity})`,
    });
    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateInteraction = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid interaction ID" });
    }
    const doc = await DrugInteraction.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Interaction not found" });

    if (["Contraindicated", "Major", "Moderate"].includes(req.body?.severity)) {
      doc.severity = req.body.severity;
    }
    if (typeof req.body?.isActive === "boolean") doc.isActive = req.body.isActive;
    if (req.body?.recommendation !== undefined) {
      doc.recommendation = req.body.recommendation.toString().trim();
    }
    await doc.save();
    res.json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.screenOrderMedicines = async (req, res) => {
  try {
    const rawNames = Array.isArray(req.body?.medicines) ? req.body.medicines : [];
    const normalized = rawNames
      .map((m) => (m || "").toString().trim().toLowerCase())
      .filter(Boolean);
    if (normalized.length < 2) {
      return res.json({ matches: [], checkedCount: normalized.length });
    }

    const rules = await DrugInteraction.find({ isActive: true }).lean();
    const matches = rules.filter((rule) => {
      const a = rule.drugA.toLowerCase();
      const b = rule.drugB.toLowerCase();
      const hasA = normalized.some((item) => item.includes(a) || a.includes(item));
      const hasB = normalized.some((item) => item.includes(b) || b.includes(item));
      return hasA && hasB;
    });
    res.json({ matches, checkedCount: normalized.length });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteInteraction = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid interaction ID" });
    }
    const deleted = await DrugInteraction.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Interaction not found" });
    res.json({ message: "Interaction deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
