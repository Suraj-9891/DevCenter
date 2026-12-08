const mongoose = require("mongoose");
const CapaTicket = require("../models/CapaTicket");
const Notification = require("../models/Notification");
const { recordAudit } = require("../middlewares/rateLimiter");

const SOURCES = ["Temp Excursion", "Late SLA", "Seal Tamper", "Customer Complaint", "Internal Audit"];
const STATUSES = ["Open", "In Progress", "Verified Closed"];

exports.getCapas = async (req, res) => {
  try {
    const list = await CapaTicket.find().sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createCapa = async (req, res) => {
  try {
    const { source, linkedRef, rootCause, correctiveAction, preventiveAction, ownerName, dueDate } =
      req.body;
    if (!rootCause?.trim() || !ownerName?.trim() || !dueDate) {
      return res.status(400).json({
        message: "Root cause, action owner, and due date are required",
      });
    }

    const capaCode = `CAPA-${Math.floor(100000 + Math.random() * 900000)}`;
    const doc = await CapaTicket.create({
      capaCode,
      source: SOURCES.includes(source) ? source : "Temp Excursion",
      linkedRef: (linkedRef || "").toString().trim(),
      rootCause: rootCause.trim(),
      correctiveAction: (correctiveAction || "").toString().trim(),
      preventiveAction: (preventiveAction || "").toString().trim(),
      ownerName: ownerName.trim(),
      dueDate: new Date(dueDate),
      status: "Open",
    });

    await Notification.create({
      recipientRole: "admin",
      title: `Quality CAPA Opened: ${doc.capaCode}`,
      message: `${doc.source} — Assigned to ${doc.ownerName}`,
      link: "/admin/capa",
    });
    await recordAudit({
      action: "QUALITY_CAPA_CREATED",
      req,
      target: doc.capaCode,
      details: `${doc.source} (${doc.ownerName})`,
    });

    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateCapa = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid CAPA ID" });
    }
    const { status, correctiveAction, preventiveAction } = req.body;
    const doc = await CapaTicket.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "CAPA ticket not found" });

    if (status && STATUSES.includes(status)) {
      doc.status = status;
      doc.closedAt = status === "Verified Closed" ? new Date() : null;
    }
    if (correctiveAction !== undefined) doc.correctiveAction = correctiveAction.toString().trim();
    if (preventiveAction !== undefined) doc.preventiveAction = preventiveAction.toString().trim();
    await doc.save();

    await recordAudit({
      action: "QUALITY_CAPA_UPDATED",
      req,
      target: doc.capaCode,
      details: `Status: ${doc.status}`,
    });

    res.json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
