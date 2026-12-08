const mongoose = require("mongoose");
const FieldIncident = require("../models/FieldIncident");
const Notification = require("../models/Notification");
const { broadcastEvent } = require("../utils/eventBus");
const { recordAudit } = require("../middlewares/rateLimiter");

exports.createIncident = async (req, res) => {
  try {
    const { orderId, vehiclePlate, type, severity, description, photoUrl, geo } = req.body || {};
    if (!description?.trim()) {
      return res.status(400).json({ message: "Incident description is required" });
    }

    const resolvedType = type || "SOS Emergency";
    const resolvedSeverity =
      ["Medium", "High", "Critical"].includes(severity)
        ? severity
        : resolvedType === "SOS Emergency"
          ? "Critical"
          : "High";

    const incidentCode = `INC-${Date.now().toString().slice(-6)}${Math.floor(10 + Math.random() * 89)}`;
    const incident = await FieldIncident.create({
      incidentCode,
      rider: req.user._id,
      riderName: req.user.name || "Rider",
      orderId: orderId?.toString().trim() || "",
      vehiclePlate: vehiclePlate?.toString().trim().toUpperCase() || req.user.vehicleNumber || "",
      type: resolvedType,
      severity: resolvedSeverity,
      description: description.trim(),
      photoUrl: typeof photoUrl === "string" && photoUrl.startsWith("data:image/") ? photoUrl : "",
      geo:
        geo && geo.lat != null && geo.lng != null
          ? { lat: Number(geo.lat), lng: Number(geo.lng) }
          : { lat: null, lng: null },
    });

    await Notification.create({
      recipientRole: "admin",
      title: `${resolvedSeverity} Alert: ${incidentCode} (${req.user.name})`,
      message: `${resolvedType} — ${incident.description.slice(0, 90)}`,
      link: "/admin/incidents",
    });
    await recordAudit({
      action: "INCIDENT_RAISED",
      req,
      target: incidentCode,
      details: `${resolvedType} (${resolvedSeverity})`,
    });
    broadcastEvent("incident:updated", { incidentCode, status: incident.status, severity: resolvedSeverity });

    res.status(201).json(incident);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getMyIncidents = async (req, res) => {
  try {
    const items = await FieldIncident.find({ rider: req.user._id }).sort({ createdAt: -1 }).limit(25);
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getAllIncidents = async (req, res) => {
  try {
    const items = await FieldIncident.find()
      .populate("rider", "name phone email vehicleType vehicleNumber")
      .sort({ createdAt: -1 });
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateIncident = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid incident ID" });
    }
    const incident = await FieldIncident.findById(req.params.id);
    if (!incident) return res.status(404).json({ message: "Incident not found" });

    const { status, adminNote } = req.body || {};
    if (["Open", "Acknowledged", "Dispatched Rescue", "Resolved"].includes(status)) {
      incident.status = status;
      if (status === "Resolved" && !incident.resolvedAt) {
        incident.resolvedAt = new Date();
      }
    }
    if (adminNote !== undefined) incident.adminNote = adminNote.toString().trim();

    await incident.save();
    await Notification.create({
      recipientUser: incident.rider,
      recipientRole: "delivery",
      title: `SOS Update ${incident.incidentCode}: ${incident.status}`,
      message: incident.adminNote || "Dispatch hub updated your field alert",
      link: "/delivery",
    });
    broadcastEvent("incident:updated", { incidentCode: incident.incidentCode, status: incident.status });
    res.json(incident);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
