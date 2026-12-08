const mongoose = require("mongoose");

const pharmacistConsultSchema = new mongoose.Schema(
  {
    consultId: { type: String, required: true, unique: true, trim: true },
    orderId: { type: String, trim: true, default: "" },
    patientName: { type: String, required: true, trim: true },
    patientPhone: { type: String, required: true, trim: true },
    topic: {
      type: String,
      enum: ["Dosage", "Substitute", "Cold-Chain", "Interaction", "General"],
      default: "General",
    },
    question: { type: String, required: true, trim: true },
    pharmacistReply: { type: String, trim: true, default: "" },
    status: {
      type: String,
      enum: ["Pending", "In Call", "Resolved"],
      default: "Pending",
    },
    handledBy: { type: String, trim: true, default: "" },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("PharmacistConsult", pharmacistConsultSchema);
