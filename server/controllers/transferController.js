const mongoose = require("mongoose");
const HubTransfer = require("../models/HubTransfer");
const { recordAudit } = require("../middlewares/rateLimiter");

exports.getTransfers = async (req, res) => {
  try {
    const transfers = await HubTransfer.find().sort({ createdAt: -1 });
    res.json(transfers);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createTransfer = async (req, res) => {
  try {
    const { fromBranch, toBranch, items, driverName, vehiclePlate, note } = req.body;
    const fromCode = (fromBranch || "MAIN").toString().trim().toUpperCase();
    const toCode = (toBranch || "").toString().trim().toUpperCase();

    if (!fromCode || !toCode || fromCode === toCode) {
      return res
        .status(400)
        .json({ message: "Select distinct origin and destination branches" });
    }

    const cleanItems = Array.isArray(items)
      ? items
          .map((it) => ({
            sku: (it?.sku || "").toString().trim().toUpperCase(),
            name: (it?.name || "").toString().trim(),
            qty: Math.max(1, Number(it?.qty) || 1),
          }))
          .filter((it) => it.name)
      : [];

    if (cleanItems.length === 0) {
      return res.status(400).json({ message: "Add at least one medicine carton/item" });
    }

    const transferCode = `TRF-${Math.floor(100000 + Math.random() * 900000)}`;
    const transfer = await HubTransfer.create({
      transferCode,
      fromBranch: fromCode,
      toBranch: toCode,
      items: cleanItems,
      driverName: (driverName || "").toString().trim(),
      vehiclePlate: (vehiclePlate || "").toString().trim().toUpperCase(),
      note: (note || "").toString().trim(),
      status: "Packed",
      createdBy: req.user?.name || "Admin",
    });

    await recordAudit({
      action: "HUB_TRANSFER_CREATED",
      req,
      target: transferCode,
      details: `${fromCode} → ${toCode} (${cleanItems.length} line items)`,
    });
    res.status(201).json(transfer);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateTransferStatus = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid transfer ID" });
    }
    const { status } = req.body;
    if (!["Packed", "In Transit", "Received"].includes(status)) {
      return res.status(400).json({ message: "Invalid transfer status" });
    }

    const tr = await HubTransfer.findById(req.params.id);
    if (!tr) return res.status(404).json({ message: "Transfer manifest not found" });

    tr.status = status;
    if (status === "In Transit" && !tr.dispatchedAt) tr.dispatchedAt = new Date();
    if (status === "Received") {
      if (!tr.dispatchedAt) tr.dispatchedAt = new Date();
      tr.receivedAt = new Date();
    }
    await tr.save();

    await recordAudit({
      action: "HUB_TRANSFER_STATUS",
      req,
      target: tr.transferCode,
      details: `Marked ${status}`,
    });
    res.json(tr);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteTransfer = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid transfer ID" });
    }
    const deleted = await HubTransfer.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Transfer not found" });
    res.json({ message: "Transfer manifest removed" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
