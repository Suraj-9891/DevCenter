const mongoose = require("mongoose");
const EquipmentCalibration = require("../models/EquipmentCalibration");

exports.getCalibrations = async (req, res) => {
  try {
    const docs = await EquipmentCalibration.find().sort({ nextDueDate: 1 });
    res.json(docs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createCalibration = async (req, res) => {
  try {
    const {
      deviceName,
      serialNo,
      branchCode,
      lastCalibratedAt,
      nextDueDate,
      certificateNo,
      agencyName,
    } = req.body;
    if (!deviceName?.trim() || !serialNo?.trim() || !lastCalibratedAt || !nextDueDate) {
      return res.status(400).json({
        message: "Device name, serial number, calibration date, and next due date are required",
      });
    }
    const cleanSerial = serialNo.trim().toUpperCase();
    const exists = await EquipmentCalibration.exists({ serialNo: cleanSerial });
    if (exists) {
      return res.status(400).json({ message: "An equipment record with this serial number exists" });
    }

    const doc = await EquipmentCalibration.create({
      deviceName: deviceName.trim(),
      serialNo: cleanSerial,
      branchCode: (branchCode || "MAIN").toString().trim().toUpperCase(),
      lastCalibratedAt: new Date(lastCalibratedAt),
      nextDueDate: new Date(nextDueDate),
      certificateNo: (certificateNo || "").toString().trim(),
      agencyName: (agencyName || "ISO Metrology Lab").toString().trim(),
    });
    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteCalibration = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid equipment ID" });
    }
    const deleted = await EquipmentCalibration.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Calibration record not found" });
    res.json({ message: "Calibration record removed" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
