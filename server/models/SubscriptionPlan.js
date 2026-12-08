const mongoose = require("mongoose");

const subscriptionPlanSchema = new mongoose.Schema(
  {
    customerName: { type: String, required: true, trim: true },
    contact: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    city: { type: String, trim: true, default: "" },
    zipCode: { type: String, trim: true, default: "" },
    items: {
      type: [
        new mongoose.Schema(
          {
            name: { type: String, required: true, trim: true },
            qty: { type: Number, default: 1, min: 1 },
            price: { type: Number, default: 0, min: 0 },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    totalAmount: { type: Number, default: 0, min: 0 },
    paymentMethod: {
      type: String,
      enum: ["COD", "ONLINE"],
      default: "COD",
    },
    priority: {
      type: String,
      enum: ["Normal", "Urgent"],
      default: "Normal",
    },
    requiresColdChain: { type: Boolean, default: false },
    requiresPrescription: { type: Boolean, default: false },
    frequency: {
      type: String,
      enum: ["Weekly", "BiWeekly", "Monthly"],
      default: "Monthly",
    },
    nextRunAt: { type: Date, default: Date.now },
    lastOrderId: { type: String, trim: true, default: "" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("SubscriptionPlan", subscriptionPlanSchema);
