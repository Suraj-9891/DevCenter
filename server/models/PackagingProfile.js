const mongoose = require("mongoose");

const packagingProfileSchema = new mongoose.Schema(
  {
    profileCode: { type: String, required: true, unique: true, trim: true, uppercase: true },
    boxType: { type: String, required: true, trim: true },
    tempRangeC: { type: String, trim: true, default: "2°C to 8°C" },
    icePackQty: { type: Number, default: 4, min: 0 },
    linerSpec: { type: String, trim: true, default: "VIP + Foil Thermal Liner" },
    maxHoldHours: { type: Number, default: 24, min: 1 },
    ambientLimitC: { type: Number, default: 42 },
    seasonMode: {
      type: String,
      enum: ["Standard", "Summer Peak", "Monsoon"],
      default: "Standard",
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("PackagingProfile", packagingProfileSchema);
