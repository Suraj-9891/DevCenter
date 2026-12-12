const mongoose = require("mongoose");
const TrainingRecord = require("../models/TrainingRecord");

exports.getTrainingRecords = async (req, res) => {
  try {
    const list = await TrainingRecord.find().sort({ certifiedAt: -1 }).lean();
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createTrainingRecord = async (req, res) => {
  try {
    const { staffName, staffRole, moduleTitle, scorePct, expiresAt, trainerName } = req.body || {};
    if (!staffName?.trim() || !moduleTitle?.trim() || scorePct === undefined) {
      return res.status(400).json({ message: "Staff name, module title, and score are required" });
    }
    const score = Math.min(100, Math.max(0, Number(scorePct) || 0));
    const doc = await TrainingRecord.create({
      recordCode: `TRN-${Math.floor(100000 + Math.random() * 900000)}`,
      staffName: staffName.trim(),
      staffRole: ["Delivery Partner", "Pharmacist", "Cold-Chain Handler", "Hub Supervisor"].includes(
        staffRole
      )
        ? staffRole
        : "Delivery Partner",
      moduleTitle: moduleTitle.trim(),
      scorePct: score,
      passed: score >= 75,
      certifiedAt: new Date(),
      expiresAt: expiresAt ? new Date(expiresAt) : null,
      trainerName: (trainerName || "Hub QA Lead").trim(),
    });
    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteTrainingRecord = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid training record ID" });
    }
    const deleted = await TrainingRecord.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Training record not found" });
    res.json({ message: "Training record deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
