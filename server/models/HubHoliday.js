const mongoose = require("mongoose");

const hubHolidaySchema = new mongoose.Schema(
  {
    eventCode: { type: String, required: true, unique: true, trim: true, uppercase: true },
    title: { type: String, required: true, trim: true },
    eventDate: { type: Date, required: true },
    impactType: {
      type: String,
      enum: ["Hub Closed", "Emergency Only", "Peak / Rain Surge"],
      default: "Emergency Only",
    },
    surgeFeeInr: { type: Number, default: 0, min: 0 },
    affectedZones: { type: String, trim: true, default: "All Zones" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("HubHoliday", hubHolidaySchema);
