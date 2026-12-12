const mongoose = require("mongoose");
const RiderGearIssue = require("../models/RiderGearIssue");
const User = require("../models/User");
const { recordAudit } = require("../middlewares/rateLimiter");

exports.getPpeIssues = async (req, res) => {
  try {
    const list = await RiderGearIssue.find().sort({ createdAt: -1 }).lean();
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createPpeIssue = async (req, res) => {
  try {
    const { riderId, itemName, size, serialOrBatch, condition } = req.body || {};
    if (!mongoose.Types.ObjectId.isValid(riderId) || !itemName?.trim()) {
      return res.status(400).json({ message: "Valid rider and item name are required" });
    }
    const rider = await User.findById(riderId).select("name");
    if (!rider) return res.status(404).json({ message: "Rider not found" });

    const doc = await RiderGearIssue.create({
      issueCode: `PPE-${Math.floor(100000 + Math.random() * 900000)}`,
      rider: rider._id,
      riderName: rider.name,
      itemName: itemName.trim(),
      size: (size || "Standard").trim(),
      serialOrBatch: (serialOrBatch || "").toString().trim(),
      condition: ["New", "Good", "Worn", "Damaged"].includes(condition) ? condition : "New",
      status: "Issued",
    });
    await recordAudit({
      action: "PPE_ISSUED",
      req,
      target: doc.issueCode,
      details: `${doc.itemName} -> ${doc.riderName}`,
    });
    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updatePpeIssue = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid issue ID" });
    }
    const doc = await RiderGearIssue.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Issue record not found" });

    if (["Issued", "Returned", "Replaced"].includes(req.body?.status)) {
      doc.status = req.body.status;
      if (doc.status === "Returned") doc.returnedAt = new Date();
    }
    if (["New", "Good", "Worn", "Damaged"].includes(req.body?.condition)) {
      doc.condition = req.body.condition;
    }
    await doc.save();
    res.json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deletePpeIssue = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid issue ID" });
    }
    const deleted = await RiderGearIssue.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Issue record not found" });
    res.json({ message: "PPE record deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
