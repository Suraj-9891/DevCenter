const mongoose = require("mongoose");

const disposalItemSchema = new mongoose.Schema(
  {
    sku: { type: String, trim: true, uppercase: true, default: "" },
    name: { type: String, trim: true, required: true },
    batchNumber: { type: String, trim: true, uppercase: true, default: "" },
    qty: { type: Number, min: 1, default: 1 },
  },
  { _id: false }
);

const disposalManifestSchema = new mongoose.Schema(
  {
    manifestCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    agencyName: { type: String, required: true, trim: true },
    disposalMethod: {
      type: String,
      enum: ["Incineration", "Autoclave", "Manufacturer Return"],
      default: "Incineration",
    },
    witnessName: { type: String, trim: true, required: true },
    totalWeightKg: { type: Number, default: 0, min: 0 },
    certificateRef: { type: String, trim: true, default: "" },
    items: { type: [disposalItemSchema], default: [] },
    status: {
      type: String,
      enum: ["Staged", "Handed Over", "Certified"],
      default: "Staged",
    },
    certifiedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("DisposalManifest", disposalManifestSchema);
