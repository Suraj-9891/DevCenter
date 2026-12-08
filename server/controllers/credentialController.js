const mongoose = require("mongoose");
const StaffCredential = require("../models/StaffCredential");
const { recordAudit } = require("../middlewares/rateLimiter");

const ROLES = ["Pharmacist", "Dispatcher", "Rider", "Supervisor"];
const CRED_TYPES = [
  "D.Pharm / B.Pharm License",
  "GDP Cold-Chain",
  "Narcotics Handling",
  "Rider HAZMAT",
  "First Aid",
];

exports.getCredentials = async (req, res) => {
  try {
    const list = await StaffCredential.find().sort({ expiryDate: 1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createCredential = async (req, res) => {
  try {
    const { staffName, staffRole, licenseNumber, issuingCouncil, credentialType, issuedDate, expiryDate, notes } =
      req.body;
    if (!staffName?.trim() || !licenseNumber?.trim() || !expiryDate) {
      return res.status(400).json({
        message: "Staff name, license number, and expiry date are required",
      });
    }

    const doc = await StaffCredential.create({
      staffName: staffName.trim(),
      staffRole: ROLES.includes(staffRole) ? staffRole : "Pharmacist",
      licenseNumber: licenseNumber.trim().toUpperCase(),
      issuingCouncil: (issuingCouncil || "State Pharmacy Council").toString().trim(),
      credentialType: CRED_TYPES.includes(credentialType) ? credentialType : "D.Pharm / B.Pharm License",
      issuedDate: issuedDate ? new Date(issuedDate) : new Date(),
      expiryDate: new Date(expiryDate),
      notes: (notes || "").toString().trim(),
      verified: false,
    });

    await recordAudit({
      action: "STAFF_CREDENTIAL_ADDED",
      req,
      target: doc.licenseNumber,
      details: `${doc.staffName} (${doc.credentialType})`,
    });

    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.verifyCredential = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid credential ID" });
    }
    const doc = await StaffCredential.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Credential not found" });

    doc.verified = !doc.verified;
    doc.verifiedBy = doc.verified ? req.user?.name || "Admin" : "";
    await doc.save();

    res.json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteCredential = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid credential ID" });
    }
    const doc = await StaffCredential.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ message: "Credential not found" });
    res.json({ message: "Credential deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
