const mongoose = require("mongoose");

const equipmentCalibrationSchema = new mongoose.Schema(
  {
    deviceName: { type: String, required: true, trim: true },
    serialNo: { type: String, required: true, unique: true, uppercase: true, trim: true },
    branchCode: { type: String, trim: true, uppercase: true, default: "MAIN" },
    lastCalibratedAt: { type: Date, required: true },
    nextDueDate: { type: Date, required: true },
    certificateNo: { type: String, trim: true, default: "" },
    agencyName: { type: String, trim: true, default: "ISO Metrology Lab" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("EquipmentCalibration", equipmentCalibrationSchema);
