const mongoose = require("mongoose");

const trainingRecordSchema = new mongoose.Schema(
  {
    recordCode: { type: String, required: true, unique: true, trim: true, uppercase: true },
    staffName: { type: String, required: true, trim: true },
    staffRole: {
      type: String,
      enum: ["Delivery Partner", "Pharmacist", "Cold-Chain Handler", "Hub Supervisor"],
      default: "Delivery Partner",
    },
    moduleTitle: { type: String, required: true, trim: true },
    scorePct: { type: Number, required: true, min: 0, max: 100 },
    passed: { type: Boolean, default: true },
    certifiedAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, default: null },
    trainerName: { type: String, trim: true, default: "Hub QA Lead" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("TrainingRecord", trainingRecordSchema);
