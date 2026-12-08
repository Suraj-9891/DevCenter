const mongoose = require("mongoose");

const webhookEndpointSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    targetUrl: {
      type: String,
      required: true,
      trim: true,
    },
    secret: {
      type: String,
      required: true,
      trim: true,
    },
    events: {
      type: [String],
      default: ["order:created", "order:delivered"],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastStatus: {
      type: String,
      default: "",
    },
    lastDeliveredAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("WebhookEndpoint", webhookEndpointSchema);
