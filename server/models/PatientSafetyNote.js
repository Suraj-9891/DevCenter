const mongoose = require("mongoose");

const patientSafetyNoteSchema = new mongoose.Schema(
  {
    contact: { type: String, required: true, unique: true, trim: true },
    patientName: { type: String, trim: true, default: "Patient" },
    knownAllergies: { type: [String], default: [] },
    chronicConditions: { type: [String], default: [] },
    interactionWarning: { type: String, trim: true, default: "" },
    verifiedBy: { type: String, trim: true, default: "Pharmacist" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("PatientSafetyNote", patientSafetyNoteSchema);
