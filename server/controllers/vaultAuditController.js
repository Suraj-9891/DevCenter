const mongoose = require("mongoose");
const VaultInspection = require("../models/VaultInspection");
const Notification = require("../models/Notification");
const { recordAudit } = require("../middlewares/rateLimiter");

exports.getVaultAudits = async (req, res) => {
  try {
    const list = await VaultInspection.find().sort({ inspectedAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createVaultAudit = async (req, res) => {
  try {
    const {
      auditorName,
      witnessName,
      sealCondition,
      physicalCountMatched,
      cameraCheckOk,
      discrepancyNote,
    } = req.body;

    if (!auditorName?.trim() || !witnessName?.trim()) {
      return res.status(400).json({ message: "Auditor and witness names are required" });
    }

    const cond = ["Intact", "Replaced", "Tampered"].includes(sealCondition) ? sealCondition : "Intact";
    const doc = await VaultInspection.create({
      auditCode: `VLT-${Math.floor(100000 + Math.random() * 900000)}`,
      auditorName: auditorName.trim(),
      witnessName: witnessName.trim(),
      sealCondition: cond,
      physicalCountMatched: physicalCountMatched !== false,
      cameraCheckOk: cameraCheckOk !== false,
      discrepancyNote: (discrepancyNote || "").toString().trim(),
      inspectedAt: new Date(),
    });

    if (cond === "Tampered" || doc.physicalCountMatched === false) {
      await Notification.create({
        recipientRole: "admin",
        title: `Vault Audit Discrepancy (${doc.auditCode})`,
        message: `Seal: ${cond} | Auditor: ${doc.auditorName}`,
        link: "/admin/vault-audits",
      });
    }

    await recordAudit({
      action: "VAULT_INSPECTION_LOGGED",
      req,
      target: doc.auditCode,
      details: `Seal: ${cond} | Match: ${doc.physicalCountMatched}`,
    });
    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteVaultAudit = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid audit ID" });
    }
    const doc = await VaultInspection.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ message: "Vault audit not found" });
    res.json({ message: "Vault audit deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
