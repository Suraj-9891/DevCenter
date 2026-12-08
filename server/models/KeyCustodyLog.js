const mongoose = require("mongoose");

const keyCustodyLogSchema = new mongoose.Schema(
  {
    keyName: { type: String, required: true, trim: true },
    keyCode: { type: String, trim: true, uppercase: true, default: "KEY-01" },
    handedFrom: { type: String, trim: true, default: "Hub Vault" },
    handedTo: { type: String, required: true, trim: true },
    sealTag: { type: String, trim: true, uppercase: true, default: "" },
    status: {
      type: String,
      enum: ["Checked Out", "Returned"],
      default: "Checked Out",
    },
    checkedOutAt: { type: Date, default: Date.now },
    returnedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("KeyCustodyLog", keyCustodyLogSchema);
