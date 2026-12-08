const mongoose = require("mongoose");
const PatientSafetyNote = require("../models/PatientSafetyNote");
const { normalizeContact } = require("./walletController");

exports.getSafetyNotes = async (req, res) => {
  try {
    const notes = await PatientSafetyNote.find().sort({ updatedAt: -1 });
    res.json(notes);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.upsertSafetyNote = async (req, res) => {
  try {
    const { contact, patientName, knownAllergies, chronicConditions, interactionWarning } = req.body;
    const cleanContact = normalizeContact(contact);
    if (!cleanContact) {
      return res.status(400).json({ message: "Valid customer contact is required" });
    }

    const splitList = (raw) =>
      Array.isArray(raw)
        ? raw.map((x) => x.toString().trim()).filter(Boolean)
        : (raw || "")
            .toString()
            .split(",")
            .map((x) => x.trim())
            .filter(Boolean);

    const doc = await PatientSafetyNote.findOneAndUpdate(
      { contact: cleanContact },
      {
        contact: cleanContact,
        patientName: (patientName || "Patient").toString().trim(),
        knownAllergies: splitList(knownAllergies),
        chronicConditions: splitList(chronicConditions),
        interactionWarning: (interactionWarning || "").toString().trim(),
        verifiedBy: req.user?.name || "Pharmacist",
      },
      { upsert: true, new: true }
    );
    res.json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteSafetyNote = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid note ID" });
    }
    const deleted = await PatientSafetyNote.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Safety note not found" });
    res.json({ message: "Patient safety note deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
