const mongoose = require("mongoose");

const restockLogSchema = new mongoose.Schema(
  {
    item: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MedicineItem",
      required: true,
    },
    itemName: {
      type: String,
      trim: true,
      required: true,
    },
    sku: {
      type: String,
      trim: true,
      default: "",
    },
    addedQty: {
      type: Number,
      required: true,
      min: 1,
    },
    supplierName: {
      type: String,
      trim: true,
      default: "Direct Supplier",
    },
    batchNo: {
      type: String,
      trim: true,
      default: "",
    },
    purchaseCost: {
      type: Number,
      default: 0,
      min: 0,
    },
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("RestockLog", restockLogSchema);
