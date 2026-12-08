const mongoose = require("mongoose");

const codDepositRequestSchema = new mongoose.Schema(
  {
    depositCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    rider: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    riderName: { type: String, trim: true, required: true },
    amount: { type: Number, required: true, min: 1 },
    method: {
      type: String,
      enum: ["Hub Cash Counter", "UPI Bank Deposit"],
      default: "Hub Cash Counter",
    },
    reference: { type: String, trim: true, default: "" },
    status: {
      type: String,
      enum: ["Pending", "Verified"],
      default: "Pending",
    },
    verifiedBy: { type: String, trim: true, default: "" },
    verifiedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("CodDepositRequest", codDepositRequestSchema);
