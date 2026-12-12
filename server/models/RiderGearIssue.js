const mongoose = require("mongoose");

const riderGearIssueSchema = new mongoose.Schema(
  {
    issueCode: { type: String, required: true, unique: true, trim: true, uppercase: true },
    rider: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    riderName: { type: String, required: true, trim: true },
    itemName: { type: String, required: true, trim: true },
    size: { type: String, trim: true, default: "Standard" },
    serialOrBatch: { type: String, trim: true, default: "" },
    condition: {
      type: String,
      enum: ["New", "Good", "Worn", "Damaged"],
      default: "New",
    },
    status: {
      type: String,
      enum: ["Issued", "Returned", "Replaced"],
      default: "Issued",
    },
    issuedAt: { type: Date, default: Date.now },
    returnedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("RiderGearIssue", riderGearIssueSchema);
