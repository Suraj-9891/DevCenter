const mongoose = require("mongoose");
const DispatchRule = require("../models/DispatchRule");
const { recordAudit } = require("../middlewares/rateLimiter");

exports.getRules = async (req, res) => {
  try {
    const rules = await DispatchRule.find()
      .populate("preferredRider", "name email vehicleType serviceZone isAvailable")
      .sort({ priorityOrder: 1, createdAt: -1 });
    res.json(rules);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createRule = async (req, res) => {
  try {
    const {
      name,
      priorityOrder,
      matchZipPrefix,
      matchColdChain,
      matchUrgent,
      preferredVehicleType,
      preferredRider,
    } = req.body;

    if (!name?.trim()) {
      return res.status(400).json({ message: "Rule name is required" });
    }

    const riderId =
      preferredRider && mongoose.Types.ObjectId.isValid(preferredRider) ? preferredRider : null;

    const rule = await DispatchRule.create({
      name: name.trim(),
      priorityOrder: Math.max(1, Number(priorityOrder) || 10),
      matchZipPrefix: (matchZipPrefix || "").toString().trim(),
      matchColdChain:
        matchColdChain === true ? true : matchColdChain === false ? false : null,
      matchUrgent: matchUrgent === true ? true : matchUrgent === false ? false : null,
      preferredVehicleType: (preferredVehicleType || "").toString().trim(),
      preferredRider: riderId,
      isActive: true,
    });

    await rule.populate("preferredRider", "name email vehicleType serviceZone isAvailable");
    await recordAudit({
      action: "DISPATCH_RULE_CREATED",
      req,
      target: rule.name,
      details: `Priority ${rule.priorityOrder}`,
    });
    res.status(201).json(rule);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.toggleRule = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid rule ID" });
    }
    const rule = await DispatchRule.findById(req.params.id);
    if (!rule) return res.status(404).json({ message: "Rule not found" });

    rule.isActive = !rule.isActive;
    await rule.save();
    await rule.populate("preferredRider", "name email vehicleType serviceZone isAvailable");
    res.json(rule);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteRule = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid rule ID" });
    }
    const deleted = await DispatchRule.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Rule not found" });
    res.json({ message: "Dispatch rule deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
