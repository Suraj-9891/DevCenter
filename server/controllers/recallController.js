const mongoose = require("mongoose");
const BatchRecall = require("../models/BatchRecall");
const MedicineItem = require("../models/MedicineItem");
const Notification = require("../models/Notification");
const { recordAudit } = require("../middlewares/rateLimiter");

exports.getRecalls = async (req, res) => {
  try {
    const list = await BatchRecall.find().sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createRecall = async (req, res) => {
  try {
    const { drugName, batchNumber, manufacturer, severity, reason, autoQuarantine } = req.body;
    if (!drugName?.trim() || !batchNumber?.trim() || !reason?.trim()) {
      return res.status(400).json({ message: "Drug name, batch number, and recall reason are required" });
    }
    const batch = batchNumber.trim().toUpperCase();
    const recallCode = `RCL-${Math.floor(100000 + Math.random() * 900000)}`;
    const validSeverity = ["Class I", "Class II", "Class III"].includes(severity) ? severity : "Class I";

    let quarantinedCount = 0;
    if (autoQuarantine !== false) {
      const updateRes = await MedicineItem.updateMany(
        { batchNumber: batch },
        { $set: { isQuarantined: true } }
      );
      quarantinedCount = updateRes.modifiedCount || 0;
    }

    const doc = await BatchRecall.create({
      recallCode,
      drugName: drugName.trim(),
      batchNumber: batch,
      manufacturer: (manufacturer || "").toString().trim(),
      severity: validSeverity,
      reason: reason.trim(),
      quarantinedSkuCount: quarantinedCount,
      status: quarantinedCount > 0 ? "Contained" : "Open",
      initiatedBy: req.user?.name || "Admin QA",
    });

    await Notification.create({
      recipientRole: "admin",
      title: `Batch Recall: ${doc.recallCode}`,
      message: `${doc.drugName} (${batch}) — ${quarantinedCount} inventory SKU(s) quarantined`,
      link: "/admin/recalls",
    });
    await recordAudit({
      action: "BATCH_RECALL_INITIATED",
      req,
      target: doc.recallCode,
      details: `${doc.drugName} | Batch ${batch} | Quarantined ${quarantinedCount}`,
    });

    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateRecallStatus = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid recall ID" });
    }
    const { status } = req.body;
    if (!["Open", "Contained", "Closed"].includes(status)) {
      return res.status(400).json({ message: "Invalid recall status" });
    }
    const doc = await BatchRecall.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!doc) return res.status(404).json({ message: "Recall notice not found" });
    res.json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteRecall = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid recall ID" });
    }
    const deleted = await BatchRecall.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Recall notice not found" });
    res.json({ message: "Recall notice deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
