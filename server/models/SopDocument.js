const mongoose = require("mongoose");

const sopAckSchema = new mongoose.Schema(
  {
    rider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    riderName: { type: String, trim: true, default: "" },
    acknowledgedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const sopDocumentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: [
        "Cold-Chain SOP",
        "Rx Compliance",
        "Rider Safety",
        "COD & Payment Policy",
        "Emergency",
      ],
      default: "Cold-Chain SOP",
    },
    summary: {
      type: String,
      trim: true,
      default: "",
    },
    steps: {
      type: [String],
      default: [],
    },
    mandatoryForRiders: {
      type: Boolean,
      default: true,
    },
    acknowledgedBy: {
      type: [sopAckSchema],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("SopDocument", sopDocumentSchema);
