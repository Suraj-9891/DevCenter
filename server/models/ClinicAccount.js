const mongoose = require("mongoose");

const clinicAccountSchema = new mongoose.Schema(
  {
    clinicName: { type: String, required: true, trim: true },
    contact: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true, default: "" },
    gstNumber: { type: String, trim: true, uppercase: true, default: "" },
    address: { type: String, trim: true, default: "" },
    city: { type: String, trim: true, default: "" },
    zipCode: { type: String, trim: true, default: "" },
    creditLimit: { type: Number, default: 50000, min: 0 },
    currentBalance: { type: Number, default: 0, min: 0 },
    lastSettledAt: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
    contractRates: {
      type: [
        new mongoose.Schema(
          {
            sku: { type: String, trim: true, uppercase: true, required: true },
            medicineName: { type: String, trim: true, required: true },
            agreedUnitPrice: { type: Number, min: 0, required: true },
            minQty: { type: Number, min: 1, default: 1 },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("ClinicAccount", clinicAccountSchema);
