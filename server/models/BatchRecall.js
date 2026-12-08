const mongoose = require("mongoose");

const batchRecallSchema = new mongoose.Schema(
  {
    recallCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    drugName: { type: String, required: true, trim: true },
    batchNumber: { type: String, required: true, uppercase: true, trim: true },
    manufacturer: { type: String, trim: true, default: "" },
    severity: {
      type: String,
      enum: ["Class I", "Class II", "Class III"],
      default: "Class I",
    },
    reason: { type: String, trim: true, required: true },
    quarantinedSkuCount: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ["Open", "Contained", "Closed"],
      default: "Open",
    },
    initiatedBy: { type: String, trim: true, default: "Admin QA" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("BatchRecall", batchRecallSchema);
