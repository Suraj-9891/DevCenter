const mongoose = require("mongoose");

const assetHistorySchema = new mongoose.Schema(
  {
    action: { type: String, required: true, trim: true },
    holder: { type: String, trim: true, default: "" },
    orderId: { type: String, trim: true, default: "" },
    note: { type: String, trim: true, default: "" },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const thermalAssetSchema = new mongoose.Schema(
  {
    assetTag: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    assetType: {
      type: String,
      enum: ["Insulated Cooler Box", "Gel Ice Brick", "Data Logger", "Secure Tote"],
      default: "Insulated Cooler Box",
    },
    condition: {
      type: String,
      enum: ["Good", "Needs Cleaning", "Damaged"],
      default: "Good",
    },
    status: {
      type: String,
      enum: ["In Hub", "Issued to Rider", "At Clinic", "Retired"],
      default: "In Hub",
    },
    currentHolderName: {
      type: String,
      trim: true,
      default: "",
    },
    currentOrderId: {
      type: String,
      trim: true,
      default: "",
    },
    history: {
      type: [assetHistorySchema],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("ThermalAsset", thermalAssetSchema);
