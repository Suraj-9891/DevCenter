const mongoose = require("mongoose");
const PharmacistConsult = require("../models/PharmacistConsult");
const Notification = require("../models/Notification");
const { recordAudit } = require("../middlewares/rateLimiter");

const TOPICS = ["Dosage", "Substitute", "Cold-Chain", "Interaction", "General"];
const STATUSES = ["Pending", "In Call", "Resolved"];

exports.getConsults = async (req, res) => {
  try {
    const list = await PharmacistConsult.find().sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createPublicConsult = async (req, res) => {
  try {
    const { orderId, patientName, patientPhone, topic, question } = req.body;
    if (!patientName?.trim() || !patientPhone?.trim() || !question?.trim()) {
      return res.status(400).json({
        message: "Patient name, phone, and clinical question are required",
      });
    }

    const consultId = `CNS-${Math.floor(100000 + Math.random() * 900000)}`;
    const doc = await PharmacistConsult.create({
      consultId,
      orderId: (orderId || "").toString().trim(),
      patientName: patientName.trim(),
      patientPhone: patientPhone.trim(),
      topic: TOPICS.includes(topic) ? topic : "General",
      question: question.trim(),
      status: "Pending",
    });

    await Notification.create({
      recipientRole: "admin",
      title: `Pharmacist Consult Request (${doc.consultId})`,
      message: `${doc.topic}: ${doc.patientName}`,
      link: "/admin/consults",
    });

    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.resolveConsult = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid consult ID" });
    }
    const { status, pharmacistReply } = req.body;
    const doc = await PharmacistConsult.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Consult request not found" });

    if (status && STATUSES.includes(status)) doc.status = status;
    else doc.status = "Resolved";
    if (pharmacistReply !== undefined) doc.pharmacistReply = pharmacistReply.toString().trim();
    doc.handledBy = req.user?.name || "Hub Pharmacist";
    if (doc.status === "Resolved") doc.resolvedAt = new Date();
    await doc.save();

    await recordAudit({
      action: "PHARMACIST_CONSULT_UPDATED",
      req,
      target: doc.consultId,
      details: `Status: ${doc.status}`,
    });

    res.json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
