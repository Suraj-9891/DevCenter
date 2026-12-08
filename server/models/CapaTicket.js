const mongoose = require("mongoose");

const capaTicketSchema = new mongoose.Schema(
  {
    capaCode: { type: String, required: true, unique: true, trim: true },
    source: {
      type: String,
      enum: ["Temp Excursion", "Late SLA", "Seal Tamper", "Customer Complaint", "Internal Audit"],
      default: "Temp Excursion",
    },
    linkedRef: { type: String, trim: true, default: "" },
    rootCause: { type: String, required: true, trim: true },
    correctiveAction: { type: String, trim: true, default: "" },
    preventiveAction: { type: String, trim: true, default: "" },
    ownerName: { type: String, required: true, trim: true },
    dueDate: { type: Date, required: true },
    status: {
      type: String,
      enum: ["Open", "In Progress", "Verified Closed"],
      default: "Open",
    },
    closedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("CapaTicket", capaTicketSchema);
