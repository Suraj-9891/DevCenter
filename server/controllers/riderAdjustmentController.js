const mongoose = require("mongoose");
const RiderAdjustment = require("../models/RiderAdjustment");
const User = require("../models/User");
const { recordAudit } = require("../middlewares/rateLimiter");

const TYPES = ["Bonus", "SLA Penalty", "Damage Recovery", "Festival Incentive"];

exports.getRiderAdjustments = async (req, res) => {
  try {
    const list = await RiderAdjustment.find().sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createRiderAdjustment = async (req, res) => {
  try {
    const { riderId, type, amount, reason, linkedOrderId } = req.body;
    const num = Number(amount);
    if (!mongoose.Types.ObjectId.isValid(riderId) || !num || num <= 0 || !reason?.trim()) {
      return res.status(400).json({
        message: "Valid rider, positive amount, and adjustment reason are required",
      });
    }

    const riderUser = await User.findById(riderId).select("name");
    if (!riderUser) return res.status(404).json({ message: "Rider account not found" });

    const doc = await RiderAdjustment.create({
      adjustmentCode: `ADJ-${Math.floor(100000 + Math.random() * 900000)}`,
      rider: riderUser._id,
      riderName: riderUser.name,
      type: TYPES.includes(type) ? type : "Bonus",
      amount: num,
      reason: reason.trim(),
      linkedOrderId: (linkedOrderId || "").toString().trim(),
      status: "Applied",
      createdBy: req.user?.name || "Admin",
    });

    await recordAudit({
      action: "RIDER_ADJUSTMENT_CREATED",
      req,
      target: doc.adjustmentCode,
      details: `${doc.riderName}: ${doc.type} ₹${doc.amount}`,
    });
    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.waiveRiderAdjustment = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid adjustment ID" });
    }
    const doc = await RiderAdjustment.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Adjustment not found" });
    doc.status = doc.status === "Applied" ? "Waived" : "Applied";
    await doc.save();
    res.json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
