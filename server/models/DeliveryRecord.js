const mongoose = require("mongoose");

const deliveryRecordSchema = new mongoose.Schema(
  {
    deliveryBoy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
    },

    amount: Number,

    paymentMethod: String,

    date: {
      type: Date,
      default: Date.now,
    },

    settled: {
      type: Boolean,
      default: false,
    },

    settledAt: {
      type: Date,
    },

    settledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    settlementRef: {
      type: String,
      trim: true,
      default: "",
    },

    settlementNote: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("DeliveryRecord", deliveryRecordSchema);
