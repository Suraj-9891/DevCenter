const mongoose = require("mongoose");

const powerBackupLogSchema = new mongoose.Schema(
  {
    eventType: {
      type: String,
      enum: ["Grid Outage", "DG Auto-Start", "UPS Switchover", "Grid Restored", "Weekly Load Drill"],
      default: "Grid Outage",
    },
    generatorUnit: { type: String, required: true, trim: true, default: "DG-Set-01" },
    startedAt: { type: Date, default: Date.now },
    endedAt: { type: Date, default: null },
    fuelConsumedLiters: { type: Number, default: 0, min: 0 },
    fridgeTempImpactC: { type: Number, default: null },
    notes: { type: String, trim: true, default: "" },
    loggedBy: { type: String, trim: true, default: "" },
    isResolved: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("PowerBackupLog", powerBackupLogSchema);
