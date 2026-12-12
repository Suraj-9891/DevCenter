const mongoose = require("mongoose");

const drugInteractionSchema = new mongoose.Schema(
  {
    pairCode: { type: String, required: true, unique: true, trim: true, uppercase: true },
    drugA: { type: String, required: true, trim: true },
    drugB: { type: String, required: true, trim: true },
    severity: {
      type: String,
      enum: ["Contraindicated", "Major", "Moderate"],
      default: "Major",
    },
    clinicalEffect: { type: String, required: true, trim: true },
    recommendation: { type: String, trim: true, default: "Consult prescribing physician" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("DrugInteraction", drugInteractionSchema);
