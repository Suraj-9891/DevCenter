const mongoose = require("mongoose");

const riderFloatRequestSchema = new mongoose.Schema(
  {
    rider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    amount: { type: Number, required: true, min: 1 },
    purpose: {
      type: String,
      enum: ["Emergency Fuel", "Change Cash Float", "Toll / Parking", "Tyre Puncture"],
      default: "Emergency Fuel",
    },
    status: {
      type: String,
      enum: ["Pending", "Approved", "Recovered", "Rejected"],
      default: "Pending",
    },
    approvedBy: { type: String, trim: true, default: "" },
    recoveredAt: { type: Date, default: null },
    notes: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("RiderFloatRequest", riderFloatRequestSchema);
