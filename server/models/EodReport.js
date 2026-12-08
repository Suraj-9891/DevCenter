const mongoose = require("mongoose");

const eodReportSchema = new mongoose.Schema(
  {
    reportDate: {
      type: String,
      required: true,
      trim: true,
    },
    shiftName: {
      type: String,
      trim: true,
      default: "Evening Shift",
    },
    supervisorName: {
      type: String,
      trim: true,
      required: true,
    },
    handoverNotes: {
      type: String,
      trim: true,
      default: "",
    },
    checklistVerified: {
      coldChainChecked: { type: Boolean, default: true },
      vaultReconciled: { type: Boolean, default: true },
      incidentsReviewed: { type: Boolean, default: true },
    },
    metrics: {
      totalOrdersToday: { type: Number, default: 0 },
      deliveredToday: { type: Number, default: 0 },
      pendingActiveOrders: { type: Number, default: 0 },
      openIncidents: { type: Number, default: 0 },
      pendingReturns: { type: Number, default: 0 },
      unsettledCodAmount: { type: Number, default: 0 },
      vaultBalance: { type: Number, default: 0 },
      expiringSkuCount: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("EodReport", eodReportSchema);
