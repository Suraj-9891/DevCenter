const mongoose = require("mongoose");

const riderAdjustmentSchema = new mongoose.Schema(
  {
    adjustmentCode: { type: String, required: true, unique: true, trim: true },
    rider: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    riderName: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ["Bonus", "SLA Penalty", "Damage Recovery", "Festival Incentive"],
      default: "Bonus",
    },
    amount: { type: Number, required: true, min: 1 },
    reason: { type: String, required: true, trim: true },
    linkedOrderId: { type: String, trim: true, default: "" },
    status: {
      type: String,
      enum: ["Applied", "Waived"],
      default: "Applied",
    },
    createdBy: { type: String, trim: true, default: "Admin" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("RiderAdjustment", riderAdjustmentSchema);
