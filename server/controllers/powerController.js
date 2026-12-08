const mongoose = require("mongoose");
const PowerBackupLog = require("../models/PowerBackupLog");
const Notification = require("../models/Notification");
const { recordAudit } = require("../middlewares/rateLimiter");

const EVENT_TYPES = ["Grid Outage", "DG Auto-Start", "UPS Switchover", "Grid Restored", "Weekly Load Drill"];

exports.getPowerLogs = async (req, res) => {
  try {
    const list = await PowerBackupLog.find().sort({ startedAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createPowerLog = async (req, res) => {
  try {
    const { eventType, generatorUnit, fuelConsumedLiters, fridgeTempImpactC, notes } = req.body;
    const validType = EVENT_TYPES.includes(eventType) ? eventType : "Grid Outage";
    const resolved = validType === "Grid Restored" || validType === "Weekly Load Drill";

    const doc = await PowerBackupLog.create({
      eventType: validType,
      generatorUnit: (generatorUnit || "DG-Set-01").toString().trim(),
      startedAt: new Date(),
      endedAt: resolved ? new Date() : null,
      fuelConsumedLiters: Math.max(0, Number(fuelConsumedLiters) || 0),
      fridgeTempImpactC:
        fridgeTempImpactC !== undefined && fridgeTempImpactC !== "" && !Number.isNaN(Number(fridgeTempImpactC))
          ? Number(fridgeTempImpactC)
          : null,
      notes: (notes || "").toString().trim(),
      loggedBy: req.user?.name || "Hub Admin",
      isResolved: resolved,
    });

    if (!resolved) {
      await Notification.create({
        recipientRole: "admin",
        title: `Power Alert: ${validType}`,
        message: `${doc.generatorUnit} engaged — monitor cold storage temperatures`,
        link: "/admin/power-log",
      });
    }

    await recordAudit({
      action: "POWER_BACKUP_LOGGED",
      req,
      target: doc.generatorUnit,
      details: `${validType} | Fuel: ${doc.fuelConsumedLiters}L`,
    });

    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.restorePowerLog = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid power log ID" });
    }
    const { fuelConsumedLiters, fridgeTempImpactC, notes } = req.body || {};
    const doc = await PowerBackupLog.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Power backup record not found" });

    doc.isResolved = true;
    doc.endedAt = new Date();
    if (fuelConsumedLiters !== undefined && !Number.isNaN(Number(fuelConsumedLiters))) {
      doc.fuelConsumedLiters = Math.max(0, Number(fuelConsumedLiters));
    }
    if (fridgeTempImpactC !== undefined && fridgeTempImpactC !== "" && !Number.isNaN(Number(fridgeTempImpactC))) {
      doc.fridgeTempImpactC = Number(fridgeTempImpactC);
    }
    if (notes) doc.notes = notes.toString().trim();
    await doc.save();

    res.json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
