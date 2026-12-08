const HubSettings = require("../models/HubSettings");
const { recordAudit } = require("../middlewares/rateLimiter");

exports.getSettings = async (req, res) => {
  try {
    let doc = await HubSettings.findOne({ key: "default" });
    if (!doc) {
      doc = await HubSettings.create({ key: "default" });
    }
    res.json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getPublicSchedule = async (req, res) => {
  try {
    let doc = await HubSettings.findOne({ key: "default" }).lean();
    if (!doc) doc = {};
    res.json({
      hubName: doc.hubName || "HubCenter Logistics",
      supportPhone: doc.supportPhone || "",
      dailyCutoffHour: doc.dailyCutoffHour ?? 20,
      holidayDates: Array.isArray(doc.holidayDates) ? doc.holidayDates : [],
      surgeConfig: doc.surgeConfig || { enabled: false, label: "", fee: 0 },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateSettings = async (req, res) => {
  try {
    let doc = await HubSettings.findOne({ key: "default" });
    if (!doc) doc = new HubSettings({ key: "default" });

    if (req.body.hubName?.trim()) doc.hubName = req.body.hubName.trim();
    if (req.body.hubAddress !== undefined) doc.hubAddress = req.body.hubAddress.toString().trim();
    if (req.body.supportPhone !== undefined) doc.supportPhone = req.body.supportPhone.toString().trim();
    if (req.body.gstPercent !== undefined) {
      doc.gstPercent = Math.min(28, Math.max(0, Number(req.body.gstPercent) || 0));
    }
    if (req.body.normalSlaHours !== undefined) {
      doc.normalSlaHours = Math.max(1, Number(req.body.normalSlaHours) || 6);
    }
    if (req.body.urgentSlaHours !== undefined) {
      doc.urgentSlaHours = Math.max(1, Number(req.body.urgentSlaHours) || 2);
    }
    if (req.body.defaultCommission !== undefined) {
      doc.defaultCommission = Math.max(0, Number(req.body.defaultCommission) || 30);
    }
    if (req.body.defaultUrgentBonus !== undefined) {
      doc.defaultUrgentBonus = Math.max(0, Number(req.body.defaultUrgentBonus) || 15);
    }
    if (req.body.maxCodHoldLimit !== undefined) {
      doc.maxCodHoldLimit = Math.max(0, Number(req.body.maxCodHoldLimit) || 0);
    }
    if (req.body.surgeConfig && typeof req.body.surgeConfig === "object") {
      doc.surgeConfig = {
        enabled: Boolean(req.body.surgeConfig.enabled),
        label: (req.body.surgeConfig.label || "Weather / Peak Surge").toString().trim(),
        fee: Math.max(0, Number(req.body.surgeConfig.fee) || 0),
      };
    }
    if (req.body.dailyCutoffHour !== undefined) {
      doc.dailyCutoffHour = Math.min(23, Math.max(0, Number(req.body.dailyCutoffHour) ?? 20));
    }
    if (req.body.holidayDates !== undefined) {
      const list = Array.isArray(req.body.holidayDates)
        ? req.body.holidayDates
        : req.body.holidayDates.toString().split(/[\s,;]+/);
      doc.holidayDates = [...new Set(list.map((d) => d.toString().trim()).filter(Boolean))];
    }

    await doc.save();
    await recordAudit({
      action: "SETTINGS_UPDATED",
      req,
      target: doc.hubName,
      details: `GST ${doc.gstPercent}% | SLA ${doc.urgentSlaHours}h/${doc.normalSlaHours}h`,
    });
    res.json({ message: "Hub settings saved", settings: doc });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
