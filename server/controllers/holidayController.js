const mongoose = require("mongoose");
const HubHoliday = require("../models/HubHoliday");

exports.getHolidays = async (req, res) => {
  try {
    const list = await HubHoliday.find().sort({ eventDate: 1 }).lean();
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createHoliday = async (req, res) => {
  try {
    const { title, eventDate, impactType, surgeFeeInr, affectedZones } = req.body || {};
    if (!title?.trim() || !eventDate) {
      return res.status(400).json({ message: "Event title and date are required" });
    }
    const doc = await HubHoliday.create({
      eventCode: `HLD-${Math.floor(100000 + Math.random() * 900000)}`,
      title: title.trim(),
      eventDate: new Date(eventDate),
      impactType: ["Hub Closed", "Emergency Only", "Peak / Rain Surge"].includes(impactType)
        ? impactType
        : "Emergency Only",
      surgeFeeInr: Math.max(0, Number(surgeFeeInr) || 0),
      affectedZones: (affectedZones || "All Zones").trim(),
      isActive: true,
    });
    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.toggleHoliday = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid event ID" });
    }
    const doc = await HubHoliday.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Schedule event not found" });
    doc.isActive = !doc.isActive;
    await doc.save();
    res.json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteHoliday = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid event ID" });
    }
    const deleted = await HubHoliday.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Schedule event not found" });
    res.json({ message: "Schedule event deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
