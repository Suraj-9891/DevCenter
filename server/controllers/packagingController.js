const mongoose = require("mongoose");
const PackagingProfile = require("../models/PackagingProfile");

exports.getPackagingProfiles = async (req, res) => {
  try {
    const list = await PackagingProfile.find().sort({ createdAt: -1 }).lean();
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createPackagingProfile = async (req, res) => {
  try {
    const { boxType, tempRangeC, icePackQty, linerSpec, maxHoldHours, ambientLimitC, seasonMode } =
      req.body || {};
    if (!boxType?.trim()) {
      return res.status(400).json({ message: "Box type name is required" });
    }
    const doc = await PackagingProfile.create({
      profileCode: `PKG-${Math.floor(100000 + Math.random() * 900000)}`,
      boxType: boxType.trim(),
      tempRangeC: (tempRangeC || "2°C to 8°C").trim(),
      icePackQty: Math.max(0, Number(icePackQty) || 4),
      linerSpec: (linerSpec || "VIP + Foil Thermal Liner").trim(),
      maxHoldHours: Math.max(1, Number(maxHoldHours) || 24),
      ambientLimitC: Number(ambientLimitC) || 42,
      seasonMode: ["Standard", "Summer Peak", "Monsoon"].includes(seasonMode)
        ? seasonMode
        : "Standard",
    });
    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updatePackagingProfile = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid profile ID" });
    }
    const doc = await PackagingProfile.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Packaging profile not found" });

    if (typeof req.body?.isActive === "boolean") doc.isActive = req.body.isActive;
    if (req.body?.icePackQty !== undefined) {
      doc.icePackQty = Math.max(0, Number(req.body.icePackQty) || 0);
    }
    await doc.save();
    res.json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deletePackagingProfile = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid profile ID" });
    }
    const deleted = await PackagingProfile.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Packaging profile not found" });
    res.json({ message: "Packaging profile removed" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
