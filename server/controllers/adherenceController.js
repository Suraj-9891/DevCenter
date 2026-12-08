const mongoose = require("mongoose");
const AdherencePlan = require("../models/AdherencePlan");

exports.getAdherencePlans = async (req, res) => {
  try {
    const plans = await AdherencePlan.find().sort({ nextReminderAt: 1 });
    res.json(plans);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createAdherencePlan = async (req, res) => {
  try {
    const { patientName, contact, medicineName, dosageSchedule, daysSupply, nextReminderAt } =
      req.body;
    if (!patientName?.trim() || !contact?.trim() || !medicineName?.trim()) {
      return res
        .status(400)
        .json({ message: "Patient name, contact, and medicine name are required" });
    }
    const supply = Math.max(1, Number(daysSupply) || 30);
    const nextDate = nextReminderAt
      ? new Date(nextReminderAt)
      : new Date(Date.now() + supply * 86400000);

    const plan = await AdherencePlan.create({
      patientName: patientName.trim(),
      contact: contact.trim(),
      medicineName: medicineName.trim(),
      dosageSchedule: (dosageSchedule || "Once daily").toString().trim(),
      daysSupply: supply,
      nextReminderAt: nextDate,
      isActive: true,
    });
    res.status(201).json(plan);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.markAdherenceReminded = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid adherence plan ID" });
    }
    const plan = await AdherencePlan.findById(req.params.id);
    if (!plan) return res.status(404).json({ message: "Plan not found" });

    const now = new Date();
    plan.lastRemindedAt = now;
    plan.reminderCount = (plan.reminderCount || 0) + 1;
    plan.nextReminderAt = new Date(now.getTime() + (plan.daysSupply || 30) * 86400000);
    await plan.save();
    res.json(plan);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteAdherencePlan = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid adherence plan ID" });
    }
    const deleted = await AdherencePlan.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Plan not found" });
    res.json({ message: "Adherence plan removed" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
