const mongoose = require("mongoose");
const GelPackCycle = require("../models/GelPackCycle");
const { recordAudit } = require("../middlewares/rateLimiter");

const PACK_TYPES = ["PCM-2to8", "Frozen-Gel-Pack", "Dry-Ice-Sleeves"];
const STAGES = ["Conditioning", "Ready", "Issued", "Needs Replacement"];

exports.getCoolingPrep = async (req, res) => {
  try {
    const list = await GelPackCycle.find().sort({ updatedAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createCoolingUnit = async (req, res) => {
  try {
    const { unitCode, packType, freezerZone, tempAtIssueC } = req.body;
    if (!unitCode?.trim()) {
      return res.status(400).json({ message: "Unit code is required" });
    }
    const normalized = unitCode.trim().toUpperCase();
    const existing = await GelPackCycle.findOne({ unitCode: normalized });
    if (existing) {
      return res.status(400).json({ message: "Cooling unit code already exists" });
    }

    const doc = await GelPackCycle.create({
      unitCode: normalized,
      packType: PACK_TYPES.includes(packType) ? packType : "PCM-2to8",
      freezerZone: (freezerZone || "Freezer-A").toString().trim(),
      tempAtIssueC:
        tempAtIssueC !== undefined && tempAtIssueC !== "" && !Number.isNaN(Number(tempAtIssueC))
          ? Number(tempAtIssueC)
          : null,
      status: "Conditioning",
      checkedBy: req.user?.name || "Hub Tech",
    });

    await recordAudit({
      action: "COOLING_UNIT_REGISTERED",
      req,
      target: doc.unitCode,
      details: `${doc.packType} in ${doc.freezerZone}`,
    });

    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateCoolingStage = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid cooling unit ID" });
    }
    const { status, tempAtIssueC } = req.body;
    if (!STAGES.includes(status)) {
      return res.status(400).json({ message: "Invalid conditioning stage" });
    }
    const doc = await GelPackCycle.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Cooling unit not found" });

    if (doc.status !== "Issued" && status === "Issued") {
      doc.cycleCount = (doc.cycleCount || 0) + 1;
    }
    if (status === "Ready") {
      doc.readyAt = new Date();
    }
    if (status === "Conditioning") {
      doc.preCoolStartAt = new Date();
      doc.readyAt = null;
    }
    if (tempAtIssueC !== undefined && tempAtIssueC !== "" && !Number.isNaN(Number(tempAtIssueC))) {
      doc.tempAtIssueC = Number(tempAtIssueC);
    }
    doc.status = status;
    doc.checkedBy = req.user?.name || "Hub Tech";
    await doc.save();

    res.json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
