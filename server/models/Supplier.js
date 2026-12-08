const mongoose = require("mongoose");

const supplierSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    drugLicenseNo: {
      type: String,
      trim: true,
      default: "",
    },
    gstin: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
    },
    contactPerson: {
      type: String,
      trim: true,
      default: "",
    },
    phone: {
      type: String,
      trim: true,
      default: "",
    },
    email: {
      type: String,
      trim: true,
      default: "",
    },
    city: {
      type: String,
      trim: true,
      default: "",
    },
    paymentTerms: {
      type: String,
      enum: ["Net 15", "Net 30", "Advance", "COD"],
      default: "Net 30",
    },
    gdpStatus: {
      type: String,
      enum: ["Approved", "Probation", "Suspended"],
      default: "Approved",
    },
    lastAuditScore: {
      type: Number,
      default: 100,
      min: 0,
      max: 100,
    },
    lastAuditDate: {
      type: Date,
      default: null,
    },
    auditHistory: {
      type: [
        new mongoose.Schema(
          {
            auditCode: { type: String, trim: true },
            score: { type: Number, min: 0, max: 100 },
            gdpCompliant: { type: Boolean, default: true },
            remarks: { type: String, trim: true, default: "" },
            auditedBy: { type: String, trim: true, default: "QA Lead" },
            auditedAt: { type: Date, default: Date.now },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Supplier", supplierSchema);
