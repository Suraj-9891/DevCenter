const mongoose = require("mongoose");
const MedicalRental = require("../models/MedicalRental");
const Notification = require("../models/Notification");
const { recordAudit } = require("../middlewares/rateLimiter");

const CATEGORIES = ["Oxygen Concentrator", "Nebulizer", "BP Monitor", "Wheelchair", "Infusion Pump"];

exports.getRentals = async (req, res) => {
  try {
    const list = await MedicalRental.find().sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createRental = async (req, res) => {
  try {
    const {
      assetName,
      serialNumber,
      category,
      patientName,
      patientPhone,
      address,
      depositAmount,
      dailyRate,
      dueReturnAt,
      assignedRider,
    } = req.body;

    if (!assetName?.trim() || !serialNumber?.trim() || !patientName?.trim() || !patientPhone?.trim() || !dueReturnAt) {
      return res.status(400).json({
        message: "Asset name, serial number, patient name, phone, and due return date are required",
      });
    }

    const rentalCode = `RNT-${Math.floor(100000 + Math.random() * 900000)}`;
    const doc = await MedicalRental.create({
      rentalCode,
      assetName: assetName.trim(),
      serialNumber: serialNumber.trim().toUpperCase(),
      category: CATEGORIES.includes(category) ? category : "Oxygen Concentrator",
      patientName: patientName.trim(),
      patientPhone: patientPhone.trim(),
      address: (address || "").toString().trim(),
      depositAmount: Math.max(0, Number(depositAmount) || 0),
      dailyRate: Math.max(0, Number(dailyRate) || 0),
      dueReturnAt: new Date(dueReturnAt),
      assignedRider: (assignedRider || "").toString().trim(),
      status: "Active",
    });

    await Notification.create({
      recipientRole: "admin",
      title: `Equipment Issued: ${doc.rentalCode}`,
      message: `${doc.assetName} (${doc.serialNumber}) to ${doc.patientName}`,
      link: "/admin/rentals",
    });
    await recordAudit({
      action: "MEDICAL_RENTAL_CREATED",
      req,
      target: doc.rentalCode,
      details: `${doc.assetName} — Deposit ₹${doc.depositAmount}`,
    });

    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.extendRental = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid rental ID" });
    }
    const { dueReturnAt } = req.body;
    if (!dueReturnAt) {
      return res.status(400).json({ message: "New due return date is required" });
    }
    const doc = await MedicalRental.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Rental record not found" });

    doc.dueReturnAt = new Date(dueReturnAt);
    if (doc.status === "Overdue") doc.status = "Active";
    await doc.save();

    res.json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.returnRental = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid rental ID" });
    }
    const { conditionOnReturn, status } = req.body || {};
    const doc = await MedicalRental.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Rental record not found" });

    doc.status = status === "Damaged" ? "Damaged" : "Returned";
    doc.returnedAt = new Date();
    doc.conditionOnReturn = (conditionOnReturn || "Clean / Functional").toString().trim();
    await doc.save();

    await recordAudit({
      action: "MEDICAL_RENTAL_RETURNED",
      req,
      target: doc.rentalCode,
      details: `Status: ${doc.status} | ${doc.conditionOnReturn}`,
    });

    res.json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
