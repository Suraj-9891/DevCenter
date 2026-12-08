const mongoose = require("mongoose");

const medicalRentalSchema = new mongoose.Schema(
  {
    rentalCode: { type: String, required: true, unique: true, trim: true },
    assetName: { type: String, required: true, trim: true },
    serialNumber: { type: String, required: true, trim: true, uppercase: true },
    category: {
      type: String,
      enum: ["Oxygen Concentrator", "Nebulizer", "BP Monitor", "Wheelchair", "Infusion Pump"],
      default: "Oxygen Concentrator",
    },
    patientName: { type: String, required: true, trim: true },
    patientPhone: { type: String, required: true, trim: true },
    address: { type: String, trim: true, default: "" },
    depositAmount: { type: Number, default: 0, min: 0 },
    dailyRate: { type: Number, default: 0, min: 0 },
    issuedAt: { type: Date, default: Date.now },
    dueReturnAt: { type: Date, required: true },
    returnedAt: { type: Date, default: null },
    conditionOnReturn: { type: String, trim: true, default: "" },
    status: {
      type: String,
      enum: ["Active", "Overdue", "Returned", "Damaged"],
      default: "Active",
    },
    assignedRider: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("MedicalRental", medicalRentalSchema);
