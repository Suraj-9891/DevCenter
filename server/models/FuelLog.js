const mongoose = require("mongoose");

const fuelLogSchema = new mongoose.Schema(
  {
    rider: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    riderName: { type: String, trim: true, required: true },
    vehiclePlate: { type: String, trim: true, uppercase: true, required: true },
    logType: {
      type: String,
      enum: ["Fuel Fill", "EV Battery Swap"],
      default: "Fuel Fill",
    },
    odometerKm: { type: Number, default: 0, min: 0 },
    amountPaid: { type: Number, default: 0, min: 0 },
    stationName: { type: String, trim: true, default: "" },
    receiptNote: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("FuelLog", fuelLogSchema);
