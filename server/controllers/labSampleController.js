const mongoose = require("mongoose");
const LabSample = require("../models/LabSample");
const { recordAudit } = require("../middlewares/rateLimiter");

exports.getLabSamples = async (req, res) => {
  try {
    const filter =
      req.user.role === "admin" ? {} : { assignedRider: req.user._id };
    const samples = await LabSample.find(filter)
      .populate("assignedRider", "name phone vehicleType")
      .sort({ createdAt: -1 });
    res.json(samples);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createLabSample = async (req, res) => {
  try {
    const {
      patientName,
      patientPhone,
      testType,
      biohazardSeal,
      pickupAddress,
      targetLabName,
      carrierTempC,
      assignedRider,
    } = req.body;

    if (!patientName?.trim() || !testType?.trim() || !pickupAddress?.trim()) {
      return res.status(400).json({
        message: "Patient name, test type, and pickup address are required",
      });
    }

    const sampleCode = `LAB-${Math.floor(100000 + Math.random() * 900000)}`;
    const riderId =
      assignedRider && mongoose.Types.ObjectId.isValid(assignedRider)
        ? assignedRider
        : null;

    const sample = await LabSample.create({
      sampleCode,
      patientName: patientName.trim(),
      patientPhone: (patientPhone || "").toString().trim(),
      testType: testType.trim(),
      biohazardSeal: (biohazardSeal || "").toString().trim().toUpperCase(),
      pickupAddress: pickupAddress.trim(),
      targetLabName: (targetLabName || "Central Pathology Lab").toString().trim(),
      carrierTempC:
        carrierTempC !== undefined && carrierTempC !== "" && !Number.isNaN(Number(carrierTempC))
          ? Number(carrierTempC)
          : null,
      assignedRider: riderId,
      status: "Scheduled",
    });

    await sample.populate("assignedRider", "name phone vehicleType");
    await recordAudit({
      action: "LAB_SAMPLE_SCHEDULED",
      req,
      target: sampleCode,
      details: `${testType.trim()} → ${sample.targetLabName}`,
    });

    res.status(201).json(sample);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateLabSampleStatus = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid sample ID" });
    }
    const { status, carrierTempC } = req.body;
    const valid = ["Scheduled", "Collected", "Lab Dropped", "Report Ready"];
    if (!valid.includes(status)) {
      return res.status(400).json({ message: "Invalid sample status" });
    }

    const doc = await LabSample.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Sample record not found" });

    doc.status = status;
    if (carrierTempC !== undefined && carrierTempC !== "" && !Number.isNaN(Number(carrierTempC))) {
      doc.carrierTempC = Number(carrierTempC);
    }
    if (status === "Collected" && !doc.collectedAt) doc.collectedAt = new Date();
    if (status === "Lab Dropped" || status === "Report Ready") {
      if (!doc.collectedAt) doc.collectedAt = new Date();
      if (!doc.droppedAt) doc.droppedAt = new Date();
    }

    await doc.save();
    await doc.populate("assignedRider", "name phone vehicleType");
    res.json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteLabSample = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid sample ID" });
    }
    const deleted = await LabSample.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Sample not found" });
    res.json({ message: "Lab sample record deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
