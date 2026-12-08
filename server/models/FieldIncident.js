const mongoose = require("mongoose");

const fieldIncidentSchema = new mongoose.Schema(
  {
    incidentCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    rider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    riderName: {
      type: String,
      trim: true,
      default: "",
    },
    orderId: {
      type: String,
      trim: true,
      default: "",
    },
    vehiclePlate: {
      type: String,
      trim: true,
      default: "",
    },
    type: {
      type: String,
      enum: [
        "SOS Emergency",
        "Vehicle Breakdown",
        "Thermal Pack Failure",
        "Road Closure / Weather",
        "Customer Safety",
      ],
      default: "SOS Emergency",
    },
    severity: {
      type: String,
      enum: ["Medium", "High", "Critical"],
      default: "High",
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    photoUrl: {
      type: String,
      default: "",
    },
    geo: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },
    status: {
      type: String,
      enum: ["Open", "Acknowledged", "Dispatched Rescue", "Resolved"],
      default: "Open",
    },
    adminNote: {
      type: String,
      trim: true,
      default: "",
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("FieldIncident", fieldIncidentSchema);
