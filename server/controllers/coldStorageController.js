const mongoose = require("mongoose");
const ColdStorageLog = require("../models/ColdStorageLog");
const Notification = require("../models/Notification");
const { recordAudit } = require("../middlewares/rateLimiter");

exports.getColdStorageLogs = async (req, res) => {
  try {
    const logs = await ColdStorageLog.find().sort({ createdAt: -1 }).limit(100);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createColdStorageLog = async (req, res) => {
  try {
    const { unitName, unitCode, branchCode, targetMinC, targetMaxC, recordedTempC, note } = req.body;
    if (!unitName?.trim() || recordedTempC === undefined || recordedTempC === "") {
      return res.status(400).json({ message: "Storage unit name and recorded temperature are required" });
    }

    const tempVal = Number(recordedTempC);
    if (Number.isNaN(tempVal)) {
      return res.status(400).json({ message: "Valid numeric temperature is required" });
    }
    const minC = targetMinC !== undefined ? Number(targetMinC) : 2;
    const maxC = targetMaxC !== undefined ? Number(targetMaxC) : 8;
    const excursionDetected = tempVal < minC || tempVal > maxC;

    const doc = await ColdStorageLog.create({
      unitName: unitName.trim(),
      unitCode: (unitCode || "CLR-01").toString().trim().toUpperCase(),
      branchCode: (branchCode || "MAIN").toString().trim().toUpperCase(),
      targetMinC: minC,
      targetMaxC: maxC,
      recordedTempC: tempVal,
      excursionDetected,
      recordedBy: req.user?.name || "Admin",
      note: (note || "").toString().trim(),
    });

    if (excursionDetected) {
      await Notification.create({
        recipientRole: "admin",
        title: `Cold Storage Excursion: ${doc.unitName}`,
        message: `Recorded ${tempVal}°C (safe range ${minC}–${maxC}°C) at ${doc.branchCode}`,
        link: "/admin/cold-storage",
      });
      await recordAudit({
        action: "COLD_STORAGE_EXCURSION",
        req,
        target: doc.unitName,
        details: `${tempVal}°C outside ${minC}–${maxC}°C`,
      });
    }

    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteColdStorageLog = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid reading ID" });
    }
    const deleted = await ColdStorageLog.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Reading not found" });
    res.json({ message: "Temperature reading deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
