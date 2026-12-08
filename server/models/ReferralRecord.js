const mongoose = require("mongoose");

const referralRecordSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    referrerName: {
      type: String,
      trim: true,
      required: true,
    },
    referrerContact: {
      type: String,
      trim: true,
      required: true,
    },
    refereeName: {
      type: String,
      trim: true,
      default: "",
    },
    refereeContact: {
      type: String,
      trim: true,
      default: "",
    },
    sourceOrderId: {
      type: String,
      trim: true,
      default: "",
    },
    rewardAmount: {
      type: Number,
      default: 50,
      min: 1,
    },
    status: {
      type: String,
      enum: ["Issued", "Credited"],
      default: "Issued",
    },
    creditedAt: {
      type: Date,
      default: null,
    },
    creditedBy: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("ReferralRecord", referralRecordSchema);
