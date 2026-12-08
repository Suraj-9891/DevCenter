const mongoose = require("mongoose");

const vaultEntrySchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["Opening Float", "Bank Deposit", "Rider Change Issue", "Petty Cash Out", "COD Deposit In"],
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    reference: {
      type: String,
      trim: true,
      default: "",
    },
    note: {
      type: String,
      trim: true,
      default: "",
    },
    recordedBy: {
      type: String,
      trim: true,
      default: "Admin",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("VaultEntry", vaultEntrySchema);
