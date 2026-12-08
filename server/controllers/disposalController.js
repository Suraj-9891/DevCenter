const mongoose = require("mongoose");
const DisposalManifest = require("../models/DisposalManifest");
const { recordAudit } = require("../middlewares/rateLimiter");

exports.getDisposals = async (req, res) => {
  try {
    const list = await DisposalManifest.find().sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createDisposal = async (req, res) => {
  try {
    const { agencyName, disposalMethod, witnessName, totalWeightKg, certificateRef, items } =
      req.body;
    if (!agencyName?.trim() || !witnessName?.trim()) {
      return res.status(400).json({ message: "Disposal agency and witness name are required" });
    }
    const cleanItems = Array.isArray(items)
      ? items
          .map((it) => ({
            sku: (it?.sku || "").toString().trim().toUpperCase(),
            name: (it?.name || "").toString().trim(),
            batchNumber: (it?.batchNumber || "").toString().trim().toUpperCase(),
            qty: Math.max(1, Number(it?.qty) || 1),
          }))
          .filter((it) => it.name)
      : [];

    if (cleanItems.length === 0) {
      return res.status(400).json({ message: "Add at least one medicine item for disposal" });
    }

    const manifestCode = `DSP-${Math.floor(100000 + Math.random() * 900000)}`;
    const validMethod = ["Incineration", "Autoclave", "Manufacturer Return"].includes(disposalMethod)
      ? disposalMethod
      : "Incineration";

    const doc = await DisposalManifest.create({
      manifestCode,
      agencyName: agencyName.trim(),
      disposalMethod: validMethod,
      witnessName: witnessName.trim(),
      totalWeightKg: Math.max(0, Number(totalWeightKg) || 0),
      certificateRef: (certificateRef || "").toString().trim(),
      items: cleanItems,
      status: "Staged",
    });

    await recordAudit({
      action: "DISPOSAL_MANIFEST_CREATED",
      req,
      target: manifestCode,
      details: `${agencyName.trim()} (${validMethod}) | ${cleanItems.length} items`,
    });
    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateDisposalStatus = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid manifest ID" });
    }
    const { status } = req.body;
    if (!["Staged", "Handed Over", "Certified"].includes(status)) {
      return res.status(400).json({ message: "Invalid disposal status" });
    }
    const doc = await DisposalManifest.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Manifest not found" });

    doc.status = status;
    if (status === "Certified" && !doc.certifiedAt) {
      doc.certifiedAt = new Date();
    }
    await doc.save();
    res.json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteDisposal = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid manifest ID" });
    }
    const deleted = await DisposalManifest.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Manifest not found" });
    res.json({ message: "Disposal manifest deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
