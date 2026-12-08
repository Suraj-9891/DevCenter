const mongoose = require("mongoose");
const ControlledDrugLog = require("../models/ControlledDrugLog");
const { recordAudit } = require("../middlewares/rateLimiter");

exports.getControlledLogs = async (req, res) => {
  try {
    const logs = await ControlledDrugLog.find().sort({ dispensedAt: -1, createdAt: -1 });
    res.json(logs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createControlledLog = async (req, res) => {
  try {
    const {
      drugName,
      scheduleClass,
      batchNumber,
      qtyDispensed,
      balanceAfter,
      orderId,
      prescriptionRef,
      patientName,
      pharmacistName,
      witnessName,
    } = req.body;

    if (!drugName?.trim() || !batchNumber?.trim() || !patientName?.trim() || !witnessName?.trim()) {
      return res.status(400).json({
        message: "Drug name, batch number, patient name, and witness name are required",
      });
    }

    const entryCode = `CNTL-${Math.floor(100000 + Math.random() * 900000)}`;
    const validClass = ["Schedule X", "Narcotic", "Psychotropic"].includes(scheduleClass)
      ? scheduleClass
      : "Schedule X";

    const doc = await ControlledDrugLog.create({
      entryCode,
      drugName: drugName.trim(),
      scheduleClass: validClass,
      batchNumber: batchNumber.trim().toUpperCase(),
      qtyDispensed: Math.max(1, Number(qtyDispensed) || 1),
      balanceAfter: Math.max(0, Number(balanceAfter) || 0),
      orderId: (orderId || "").toString().trim(),
      prescriptionRef: (prescriptionRef || "").toString().trim(),
      patientName: patientName.trim(),
      pharmacistName: (pharmacistName || req.user?.name || "Chief Pharmacist").toString().trim(),
      witnessName: witnessName.trim(),
      dispensedAt: new Date(),
    });

    await recordAudit({
      action: "CONTROLLED_DRUG_LOGGED",
      req,
      target: doc.entryCode,
      details: `${doc.drugName} (${doc.batchNumber}) × ${doc.qtyDispensed} | Witness: ${doc.witnessName}`,
    });

    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteControlledLog = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid log ID" });
    }
    const deleted = await ControlledDrugLog.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Entry not found" });
    res.json({ message: "Controlled drug log deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
