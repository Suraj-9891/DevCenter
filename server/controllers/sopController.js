const mongoose = require("mongoose");
const SopDocument = require("../models/SopDocument");
const User = require("../models/User");

exports.getSops = async (req, res) => {
  try {
    const [docs, riderCount] = await Promise.all([
      SopDocument.find().sort({ createdAt: -1 }),
      User.countDocuments({ role: "delivery" }),
    ]);
    res.json({ docs, totalRiders: riderCount });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createSop = async (req, res) => {
  try {
    const { title, category, summary, steps, mandatoryForRiders } = req.body || {};
    if (!title?.trim()) return res.status(400).json({ message: "SOP title is required" });

    const cleanSteps = Array.isArray(steps)
      ? steps.map((s) => s?.toString().trim()).filter(Boolean)
      : [];

    const sop = await SopDocument.create({
      title: title.trim(),
      category: category || "Cold-Chain SOP",
      summary: summary?.toString().trim() || "",
      steps: cleanSteps,
      mandatoryForRiders: mandatoryForRiders !== false,
    });
    res.status(201).json(sop);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.acknowledgeSop = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid SOP ID" });
    }
    const sop = await SopDocument.findById(req.params.id);
    if (!sop) return res.status(404).json({ message: "SOP document not found" });

    const already = sop.acknowledgedBy.some(
      (a) => a.rider?.toString() === req.user._id.toString()
    );
    if (!already) {
      sop.acknowledgedBy.push({
        rider: req.user._id,
        riderName: req.user.name || "Rider",
        acknowledgedAt: new Date(),
      });
      await sop.save();
    }
    res.json(sop);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteSop = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid SOP ID" });
    }
    const deleted = await SopDocument.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "SOP document not found" });
    res.json({ message: "SOP removed" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
