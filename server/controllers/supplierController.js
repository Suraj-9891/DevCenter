const mongoose = require("mongoose");
const Supplier = require("../models/Supplier");
const PurchaseOrder = require("../models/PurchaseOrder");
const MedicineItem = require("../models/MedicineItem");
const RestockLog = require("../models/RestockLog");
const { recordAudit } = require("../middlewares/rateLimiter");

exports.getSuppliers = async (req, res) => {
  try {
    const suppliers = await Supplier.find().sort({ name: 1 });
    res.json(suppliers);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createSupplier = async (req, res) => {
  try {
    const { name, drugLicenseNo, gstin, contactPerson, phone, email, city, paymentTerms } = req.body;
    if (!name?.trim()) return res.status(400).json({ message: "Supplier name is required" });
    const sup = await Supplier.create({
      name: name.trim(),
      drugLicenseNo: drugLicenseNo?.trim() || "",
      gstin: gstin?.trim().toUpperCase() || "",
      contactPerson: contactPerson?.trim() || "",
      phone: phone?.trim() || "",
      email: email?.trim() || "",
      city: city?.trim() || "",
      paymentTerms: ["Net 15", "Net 30", "Advance", "COD"].includes(paymentTerms) ? paymentTerms : "Net 30",
    });
    res.status(201).json(sup);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteSupplier = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid supplier ID" });
    }
    const deleted = await Supplier.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Supplier not found" });
    res.json({ message: "Supplier deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getPurchaseOrders = async (req, res) => {
  try {
    const pos = await PurchaseOrder.find()
      .populate("supplier", "name drugLicenseNo phone")
      .sort({ createdAt: -1 });
    res.json(pos);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createPurchaseOrder = async (req, res) => {
  try {
    const { supplierId, supplierName, items, note } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "Purchase order requires at least one medicine line" });
    }

    let supDoc = null;
    if (supplierId && mongoose.Types.ObjectId.isValid(supplierId)) {
      supDoc = await Supplier.findById(supplierId);
    }

    const cleanItems = items
      .filter((it) => it && it.name?.trim())
      .map((it) => ({
        medicineId: it.medicineId && mongoose.Types.ObjectId.isValid(it.medicineId) ? it.medicineId : null,
        name: it.name.trim(),
        sku: it.sku?.trim().toUpperCase() || "",
        qty: Math.max(1, Number(it.qty) || 1),
        unitCost: Math.max(0, Number(it.unitCost) || 0),
        batchNumber: it.batchNumber?.trim().toUpperCase() || "",
        expiryDate: it.expiryDate || null,
      }));

    if (cleanItems.length === 0) {
      return res.status(400).json({ message: "No valid medicine line items found" });
    }

    const totalCost = cleanItems.reduce((s, it) => s + it.qty * it.unitCost, 0);
    const poNumber = `PO-${Date.now().toString().slice(-5)}${Math.floor(10 + Math.random() * 89)}`;

    const po = await PurchaseOrder.create({
      poNumber,
      supplier: supDoc?._id || null,
      supplierName: supDoc?.name || supplierName?.trim() || "Pharma Distributor",
      status: "Ordered",
      items: cleanItems,
      totalCost,
      note: note?.trim() || "",
    });
    res.status(201).json(po);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.receivePurchaseOrder = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid PO ID" });
    }
    const po = await PurchaseOrder.findById(req.params.id);
    if (!po) return res.status(404).json({ message: "Purchase order not found" });
    if (po.status === "Received") {
      return res.status(400).json({ message: "Purchase order already received into inventory" });
    }

    for (const line of po.items) {
      let med = null;
      if (line.medicineId) {
        med = await MedicineItem.findById(line.medicineId);
      }
      if (!med && line.sku) {
        med = await MedicineItem.findOne({ sku: line.sku });
      }
      if (!med) {
        med = await MedicineItem.findOne({
          name: { $regex: new RegExp(`^${line.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
        });
      }

      if (med) {
        med.stockQty += line.qty;
        if (line.batchNumber) med.batchNumber = line.batchNumber;
        if (line.expiryDate) med.expiryDate = line.expiryDate;
        med.isQuarantined = false;
        await med.save();

        await RestockLog.create({
          item: med._id,
          sku: med.sku,
          itemName: med.name,
          addedQty: line.qty,
          purchaseCost: line.unitCost,
          supplierName: po.supplierName,
          batchNo: line.batchNumber || "",
          addedBy: req.user?._id || null,
        });
      }
    }

    po.status = "Received";
    po.receivedAt = new Date();
    await po.save();
    await recordAudit({
      action: "PO_RECEIVED",
      req,
      target: po.poNumber,
      details: `${po.supplierName} — ₹${po.totalCost}`,
    });
    res.json(po);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.logSupplierAudit = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid supplier ID" });
    }
    const sup = await Supplier.findById(req.params.id);
    if (!sup) return res.status(404).json({ message: "Supplier not found" });

    const score = Math.min(100, Math.max(0, Number(req.body?.score) || 95));
    const gdpStatus = ["Approved", "Probation", "Suspended"].includes(req.body?.gdpStatus)
      ? req.body.gdpStatus
      : score >= 80
        ? "Approved"
        : "Probation";
    const auditCode = `AUD-${Math.floor(10000 + Math.random() * 90000)}`;

    sup.gdpStatus = gdpStatus;
    sup.lastAuditScore = score;
    sup.lastAuditDate = new Date();
    sup.auditHistory.unshift({
      auditCode,
      score,
      gdpCompliant: req.body?.gdpCompliant !== false,
      remarks: (req.body?.remarks || "").toString().trim(),
      auditedBy: req.user?.name || "QA Lead",
      auditedAt: new Date(),
    });
    await sup.save();
    res.json(sup);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
