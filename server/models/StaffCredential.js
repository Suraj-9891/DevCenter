const mongoose = require("mongoose");

const staffCredentialSchema = new mongoose.Schema(
  {
    staffName: { type: String, required: true, trim: true },
    staffRole: {
      type: String,
      enum: ["Pharmacist", "Dispatcher", "Rider", "Supervisor"],
      default: "Pharmacist",
    },
    licenseNumber: { type: String, required: true, trim: true, uppercase: true },
    issuingCouncil: { type: String, trim: true, default: "State Pharmacy Council" },
    credentialType: {
      type: String,
      enum: [
        "D.Pharm / B.Pharm License",
        "GDP Cold-Chain",
        "Narcotics Handling",
        "Rider HAZMAT",
        "First Aid",
      ],
      default: "D.Pharm / B.Pharm License",
    },
    issuedDate: { type: Date, default: Date.now },
    expiryDate: { type: Date, required: true },
    verified: { type: Boolean, default: false },
    verifiedBy: { type: String, trim: true, default: "" },
    notes: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("StaffCredential", staffCredentialSchema);
