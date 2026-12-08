const mongoose = require("mongoose");

const riderBagTempLogSchema = new mongoose.Schema(
  {
    rider: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    riderName: { type: String, trim: true, required: true },
    tempC: { type: Number, required: true },
    excursion: { type: Boolean, default: false },
    orderId: { type: String, trim: true, default: "" },
    note: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("RiderBagTempLog", riderBagTempLogSchema);
