const mongoose = require("mongoose");

const dispatchRuleSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    priorityOrder: {
      type: Number,
      default: 10,
      min: 1,
    },
    matchZipPrefix: {
      type: String,
      trim: true,
      default: "",
    },
    matchColdChain: {
      type: Boolean,
      default: null,
    },
    matchUrgent: {
      type: Boolean,
      default: null,
    },
    preferredVehicleType: {
      type: String,
      trim: true,
      default: "",
    },
    preferredRider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("DispatchRule", dispatchRuleSchema);
