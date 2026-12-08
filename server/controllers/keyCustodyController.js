const mongoose = require("mongoose");
const KeyCustodyLog = require("../models/KeyCustodyLog");

exports.getKeyCustodyLogs = async (req, res) => {
  try {
    const logs = await KeyCustodyLog.find().sort({ checkedOutAt: -1 });
    res.json(logs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createKeyCustody = async (req, res) => {
  try {
    const { keyName, keyCode, handedFrom, handedTo, sealTag } = req.body;
    if (!keyName?.trim() || !handedTo?.trim()) {
      return res.status(400).json({ message: "Key name and recipient supervisor are required" });
    }
    const doc = await KeyCustodyLog.create({
      keyName: keyName.trim(),
      keyCode: (keyCode || "KEY-01").toString().trim().toUpperCase(),
      handedFrom: (handedFrom || req.user?.name || "Hub Vault").toString().trim(),
      handedTo: handedTo.trim(),
      sealTag: (sealTag || "").toString().trim().toUpperCase(),
      status: "Checked Out",
      checkedOutAt: new Date(),
    });
    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.returnKeyCustody = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid custody log ID" });
    }
    const doc = await KeyCustodyLog.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Custody record not found" });
    doc.status = "Returned";
    doc.returnedAt = new Date();
    await doc.save();
    res.json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteKeyCustody = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid custody log ID" });
    }
    const deleted = await KeyCustodyLog.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Custody record not found" });
    res.json({ message: "Custody record deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
