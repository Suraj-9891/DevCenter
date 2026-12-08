const mongoose = require("mongoose");
const DoctorProfile = require("../models/DoctorProfile");

exports.getDoctors = async (req, res) => {
  try {
    const doctors = await DoctorProfile.find().sort({ fullName: 1 });
    res.json(doctors);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createDoctor = async (req, res) => {
  try {
    const { fullName, registrationNo, clinicName, specialty, phone } = req.body;
    if (!fullName?.trim() || !registrationNo?.trim()) {
      return res.status(400).json({ message: "Doctor name and registration number are required" });
    }
    const reg = registrationNo.trim().toUpperCase();
    const exists = await DoctorProfile.exists({ registrationNo: reg });
    if (exists) {
      return res.status(400).json({ message: "A doctor with this registration number already exists" });
    }

    const doc = await DoctorProfile.create({
      fullName: fullName.trim(),
      registrationNo: reg,
      clinicName: (clinicName || "").toString().trim(),
      specialty: (specialty || "General Medicine").toString().trim(),
      phone: (phone || "").toString().trim(),
      isVerified: true,
    });
    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.toggleDoctorVerified = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid doctor ID" });
    }
    const doc = await DoctorProfile.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Doctor profile not found" });
    doc.isVerified = !doc.isVerified;
    await doc.save();
    res.json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteDoctor = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid doctor ID" });
    }
    const deleted = await DoctorProfile.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Doctor not found" });
    res.json({ message: "Doctor profile deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
