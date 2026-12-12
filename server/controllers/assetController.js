const mongoose = require("mongoose");
const ThermalAsset = require("../models/ThermalAsset");

exports.getMyAssets = async (req, res) => {
  try {
    const escaped = (req.user.name || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (!escaped) return res.json([]);
    const assets = await ThermalAsset.find({
      status: "Issued to Rider",
      currentHolderName: { $regex: new RegExp(`^${escaped}$`, "i") },
    }).sort({ assetTag: 1 });
    res.json(assets);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getAssets = async (req, res) => {
  try {
    const assets = await ThermalAsset.find().sort({ status: 1, assetTag: 1 });
    res.json(assets);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createAsset = async (req, res) => {
  try {
    const { assetTag, assetType, condition } = req.body || {};
    if (!assetTag?.trim()) return res.status(400).json({ message: "Asset tag is required" });
    const cleanTag = assetTag.trim().toUpperCase();
    const exists = await ThermalAsset.findOne({ assetTag: cleanTag });
    if (exists) return res.status(400).json({ message: "Asset tag already exists" });

    const asset = await ThermalAsset.create({
      assetTag: cleanTag,
      assetType: assetType || "Insulated Cooler Box",
      condition: condition || "Good",
      status: "In Hub",
      history: [{ action: "Registered at Hub", holder: "Hub Inventory", note: "Initial check-in" }],
    });
    res.status(201).json(asset);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.transferAsset = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid asset ID" });
    }
    const asset = await ThermalAsset.findById(req.params.id);
    if (!asset) return res.status(404).json({ message: "Asset not found" });

    const { status, condition, currentHolderName, currentOrderId, note } = req.body || {};
    if (["In Hub", "Issued to Rider", "At Clinic", "Retired"].includes(status)) {
      asset.status = status;
    }
    if (["Good", "Needs Cleaning", "Damaged"].includes(condition)) {
      asset.condition = condition;
    }
    if (status === "In Hub") {
      asset.currentHolderName = "";
      asset.currentOrderId = "";
    } else {
      if (currentHolderName !== undefined) asset.currentHolderName = currentHolderName.toString().trim();
      if (currentOrderId !== undefined) asset.currentOrderId = currentOrderId.toString().trim();
    }

    asset.history.unshift({
      action: asset.status,
      holder: asset.currentHolderName || "Hub Desk",
      orderId: asset.currentOrderId || "",
      note: note?.toString().trim() || "",
      timestamp: new Date(),
    });
    await asset.save();
    res.json(asset);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteAsset = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid asset ID" });
    }
    const deleted = await ThermalAsset.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Asset not found" });
    res.json({ message: "Asset removed" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.returnAssetByRider = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid asset ID" });
    }
    const asset = await ThermalAsset.findById(req.params.id);
    if (!asset) return res.status(404).json({ message: "Thermal asset not found" });

    const holder = (asset.currentHolderName || "").trim().toLowerCase();
    const riderName = (req.user?.name || "").trim().toLowerCase();
    if (req.user?.role !== "admin" && holder && riderName && holder !== riderName) {
      return res.status(403).json({ message: "You are not the recorded holder of this asset" });
    }

    const { condition, note } = req.body || {};
    if (["Good", "Needs Cleaning", "Damaged"].includes(condition)) {
      asset.condition = condition;
    }
    asset.status = "In Hub";
    asset.currentHolderName = "";
    asset.currentOrderId = "";
    asset.history.unshift({
      action: "Returned to Hub by Rider",
      holder: req.user?.name || "Rider",
      orderId: "",
      note: (note || `Condition: ${asset.condition}`).toString().trim(),
      timestamp: new Date(),
    });
    await asset.save();
    res.json(asset);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
