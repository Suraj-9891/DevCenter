const mongoose = require("mongoose");
const HubHygieneAudit = require("../models/HubHygieneAudit");
const { recordAudit } = require("../middlewares/rateLimiter");

exports.getHygieneAudits = async (req, res) => {
  try {
    const list = await HubHygieneAudit.find().sort({ auditedAt: -1 }).lean();
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createHygieneAudit = async (req, res) => {
  try {
    const {
      areaName,
      tempC,
      humidityPct,
      pestCheckOk,
      sanitizerRestocked,
      scorePct,
      inspectorName,
      findings,
    } = req.body || {};
    if (!inspectorName?.trim() || tempC === undefined || humidityPct === undefined) {
      return res
        .status(400)
        .json({ message: "Inspector name, temperature, and humidity percentage are required" });
    }
    const doc = await HubHygieneAudit.create({
      auditCode: `HYG-${Math.floor(100000 + Math.random() * 900000)}`,
      areaName: ["Cold Room", "Dispensing Counter", "Narcotics Cage", "Loading Bay", "Packing Zone"].includes(
        areaName
      )
        ? areaName
        : "Cold Room",
      tempC: Number(tempC),
      humidityPct: Math.min(100, Math.max(0, Number(humidityPct) || 50)),
      pestCheckOk: pestCheckOk !== false,
      sanitizerRestocked: sanitizerRestocked !== false,
      scorePct: Math.min(100, Math.max(0, Number(scorePct) || 95)),
      inspectorName: inspectorName.trim(),
      findings: (findings || "").toString().trim(),
    });
    await recordAudit({
      action: "HYGIENE_AUDIT_RECORDED",
      req,
      target: doc.auditCode,
      details: `${doc.areaName}: ${doc.scorePct}% (${doc.tempC}°C / ${doc.humidityPct}% RH)`,
    });
    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteHygieneAudit = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid audit ID" });
    }
    const deleted = await HubHygieneAudit.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Hygiene audit not found" });
    res.json({ message: "Hygiene audit deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
