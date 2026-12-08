const mongoose = require("mongoose");

const deliveryZoneSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    zipCodes: {
      type: [String],
      default: [],
    },
    baseFee: {
      type: Number,
      default: 40,
      min: 0,
    },
    coldChainFee: {
      type: Number,
      default: 25,
      min: 0,
    },
    urgentFee: {
      type: Number,
      default: 35,
      min: 0,
    },
    etaMinutes: {
      type: Number,
      default: 90,
      min: 10,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("DeliveryZone", deliveryZoneSchema);
