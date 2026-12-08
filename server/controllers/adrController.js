const mongoose = require("mongoose");
const AdrReport = require("../models/AdrReport");
const Notification = require("../models/Notification");
const { recordAudit } = require("../middlewares/rateLimiter");

const SEVERITIES = ["Mild", "Moderate", "Severe", "Critical"];
const STATUSES = ["Open", "Under Clinical Review", "Escalated to Manufacturer", "Closed"];
const REPORTERS = ["Patient", "Pharmacist", "Doctor"];

exports.getAdrReports = async (req, res) => {
  try {
    const list = await AdrReport.find().sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createAdrReport = async (req, res) => {
  try {
    const { orderId, patientName, patientPhone, medicineName, batchNumber, severity, symptoms, reportedBy } =
      req.body;
    if (!patientName?.trim() || !patientPhone?.trim() || !medicineName?.trim() || !symptoms?.trim()) {
      return res.status(400).json({
        message: "Patient name, phone, medicine name, and symptoms description are required",
      });
    }

    const reportCode = `ADR-${Math.floor(100000 + Math.random() * 900000)}`;
    const validSeverity = SEVERITIES.includes(severity) ? severity : "Mild";
    const doc = await AdrReport.create({
      reportCode,
      orderId: (orderId || "").toString().trim(),
      patientName: patientName.trim(),
      patientPhone: patientPhone.trim(),
      medicineName: medicineName.trim(),
      batchNumber: (batchNumber || "").toString().trim().toUpperCase(),
      severity: validSeverity,
      symptoms: symptoms.trim(),
      reportedBy: REPORTERS.includes(reportedBy) ? reportedBy : "Patient",
      status: "Open",
    });

    await Notification.create({
      recipientRole: "admin",
      title: `ADR Alert (${validSeverity}): ${doc.reportCode}`,
      message: `${doc.medicineName} — ${doc.patientName}`,
      link: "/admin/adr",
    });

    if (req.user) {
      await recordAudit({
        action: "ADR_REPORT_LOGGED",
        req,
        target: doc.reportCode,
        details: `${doc.medicineName} (${validSeverity})`,
      });
    }

    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateAdrReport = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid ADR report ID" });
    }
    const { status, actionTaken } = req.body;
    const doc = await AdrReport.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "ADR report not found" });

    if (status && STATUSES.includes(status)) doc.status = status;
    if (actionTaken !== undefined) doc.actionTaken = actionTaken.toString().trim();
    doc.reviewedBy = req.user?.name || "Pharmacovigilance Officer";
    await doc.save();

    await recordAudit({
      action: "ADR_REPORT_UPDATED",
      req,
      target: doc.reportCode,
      details: `Status: ${doc.status}`,
    });

    res.json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
