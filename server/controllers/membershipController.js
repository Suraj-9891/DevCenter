const mongoose = require("mongoose");
const PatientMembership = require("../models/PatientMembership");
const { recordAudit } = require("../middlewares/rateLimiter");

const TIERS = ["Silver Chronic", "Gold Cold-Chain", "Platinum Family"];

exports.getMemberships = async (req, res) => {
  try {
    const list = await PatientMembership.find().sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createMembership = async (req, res) => {
  try {
    const { patientName, patientPhone, planTier, freeDeliveryLimit, discountPct, validUntil } = req.body;
    if (!patientName?.trim() || !patientPhone?.trim() || !validUntil) {
      return res
        .status(400)
        .json({ message: "Patient name, phone, and validity end date are required" });
    }

    const doc = await PatientMembership.create({
      memberCode: `MEM-${Math.floor(100000 + Math.random() * 900000)}`,
      patientName: patientName.trim(),
      patientPhone: patientPhone.trim(),
      planTier: TIERS.includes(planTier) ? planTier : "Silver Chronic",
      freeDeliveryLimit: Math.max(0, Number(freeDeliveryLimit) || 4),
      discountPct: Math.min(50, Math.max(0, Number(discountPct) || 5)),
      validUntil: new Date(validUntil),
      status: "Active",
    });

    await recordAudit({
      action: "MEMBERSHIP_CREATED",
      req,
      target: doc.memberCode,
      details: `${doc.patientName} (${doc.planTier})`,
    });
    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.toggleMembershipStatus = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid membership ID" });
    }
    const doc = await PatientMembership.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Membership not found" });

    doc.status = doc.status === "Active" ? "Paused" : "Active";
    await doc.save();
    res.json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteMembership = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid membership ID" });
    }
    const doc = await PatientMembership.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ message: "Membership not found" });
    res.json({ message: "Membership deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
