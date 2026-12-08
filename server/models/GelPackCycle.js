const mongoose = require("mongoose");

const gelPackCycleSchema = new mongoose.Schema(
  {
    unitCode: { type: String, required: true, unique: true, trim: true, uppercase: true },
    packType: {
      type: String,
      enum: ["PCM-2to8", "Frozen-Gel-Pack", "Dry-Ice-Sleeves"],
      default: "PCM-2to8",
    },
    freezerZone: { type: String, required: true, trim: true, default: "Freezer-A" },
    preCoolStartAt: { type: Date, default: Date.now },
    readyAt: { type: Date, default: null },
    tempAtIssueC: { type: Number, default: null },
    cycleCount: { type: Number, default: 1, min: 0 },
    status: {
      type: String,
      enum: ["Conditioning", "Ready", "Issued", "Needs Replacement"],
      default: "Conditioning",
    },
    checkedBy: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("GelPackCycle", gelPackCycleSchema);
