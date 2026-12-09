const mongoose = require("mongoose");
const MedicineItem = require("../models/MedicineItem");
const RestockLog = require("../models/RestockLog");
const Order = require("../models/Order");
const { recordAudit } = require("../middlewares/rateLimiter");

exports.getInventory = async (req, res) => {
  try {
    const items = await MedicineItem.find().sort({ name: 1 });
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getPublicInventory = async (req, res) => {
  try {
    const items = await MedicineItem.find({
      isQuarantined: { $ne: true },
      stockQty: { $gt: 0 },
    })
      .select("name sku category unitPrice stockQty requiresColdChain requiresPrescription manufacturer")
      .sort({ name: 1 })
      .lean();
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createInventoryItem = async (req, res) => {
  try {
    const {
      name,
      sku,
      category,
      unitPrice,
      stockQty,
      lowStockThreshold,
      expiryDate,
      batchNumber,
      hsnCode,
      manufacturer,
      requiresColdChain,
      requiresPrescription,
    } = req.body;

    if (!name?.trim() || !sku?.trim()) {
      return res.status(400).json({ message: "Medicine name and SKU are required" });
    }

    const exists = await MedicineItem.exists({ sku: sku.trim().toUpperCase() });
    if (exists) {
      return res.status(400).json({ message: "An item with this SKU already exists" });
    }

    const item = await MedicineItem.create({
      name: name.trim(),
      sku: sku.trim().toUpperCase(),
      category: category?.trim() || "General",
      unitPrice: Math.max(0, Number(unitPrice) || 0),
      stockQty: Math.max(0, Number(stockQty) || 0),
      lowStockThreshold: Math.max(0, Number(lowStockThreshold) || 10),
      expiryDate: expiryDate ? new Date(expiryDate) : null,
      batchNumber: batchNumber?.trim().toUpperCase() || "",
      hsnCode: hsnCode?.trim() || "3004",
      manufacturer: manufacturer?.trim() || "",
      requiresColdChain: Boolean(requiresColdChain),
      requiresPrescription: Boolean(requiresPrescription),
    });

    res.status(201).json(item);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateInventoryItem = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid item ID" });
    }

    const item = await MedicineItem.findById(req.params.id);
    if (!item) {
      return res.status(404).json({ message: "Inventory item not found" });
    }

    if (req.body.name?.trim()) item.name = req.body.name.trim();
    if (req.body.sku?.trim()) item.sku = req.body.sku.trim().toUpperCase();
    if (req.body.category !== undefined) item.category = req.body.category.trim();
    if (req.body.unitPrice !== undefined) item.unitPrice = Math.max(0, Number(req.body.unitPrice) || 0);
    if (req.body.stockQty !== undefined) item.stockQty = Math.max(0, Number(req.body.stockQty) || 0);
    if (req.body.lowStockThreshold !== undefined) {
      item.lowStockThreshold = Math.max(0, Number(req.body.lowStockThreshold) || 10);
    }
    if (req.body.expiryDate !== undefined) {
      item.expiryDate = req.body.expiryDate ? new Date(req.body.expiryDate) : null;
    }
    if (req.body.batchNumber !== undefined) item.batchNumber = req.body.batchNumber.toString().trim().toUpperCase();
    if (req.body.hsnCode !== undefined) item.hsnCode = req.body.hsnCode.toString().trim() || "3004";
    if (req.body.manufacturer !== undefined) item.manufacturer = req.body.manufacturer.toString().trim();
    if (typeof req.body.isQuarantined === "boolean") item.isQuarantined = req.body.isQuarantined;
    if (typeof req.body.requiresColdChain === "boolean") {
      item.requiresColdChain = req.body.requiresColdChain;
    }
    if (typeof req.body.requiresPrescription === "boolean") {
      item.requiresPrescription = req.body.requiresPrescription;
    }

    const updated = await item.save();
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteInventoryItem = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid item ID" });
    }
    const deleted = await MedicineItem.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Inventory item not found" });
    }
    res.json({ message: "Inventory item deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.restockInventoryItem = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid item ID" });
    }
    const addedQty = Number(req.body?.addedQty);
    if (Number.isNaN(addedQty) || addedQty < 1) {
      return res.status(400).json({ message: "Restock quantity must be at least 1" });
    }

    const item = await MedicineItem.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Inventory item not found" });

    item.stockQty = (item.stockQty || 0) + addedQty;
    if (req.body.expiryDate) {
      item.expiryDate = new Date(req.body.expiryDate);
    }
    await item.save();

    const log = await RestockLog.create({
      item: item._id,
      itemName: item.name,
      sku: item.sku,
      addedQty,
      supplierName: req.body?.supplierName?.toString().trim() || "Direct Supplier",
      batchNo: req.body?.batchNo?.toString().trim() || "",
      purchaseCost: Math.max(0, Number(req.body?.purchaseCost) || 0),
      addedBy: req.user._id,
    });

    res.status(201).json({ message: `Added +${addedQty} units`, item, log });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getRestockHistory = async (req, res) => {
  try {
    const logs = await RestockLog.find()
      .populate("addedBy", "name")
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getExpiringInventory = async (req, res) => {
  try {
    const items = await MedicineItem.find({ expiryDate: { $ne: null } }).sort({ expiryDate: 1 });
    const now = new Date();
    const soon = new Date(now.getTime() + 30 * 24 * 3600 * 1000);
    const expired = items.filter((it) => new Date(it.expiryDate) < now);
    const expiringSoon = items.filter((it) => {
      const d = new Date(it.expiryDate);
      return d >= now && d <= soon;
    });
    const quarantined = await MedicineItem.find({ isQuarantined: true });
    res.json({ expired, expiringSoon, quarantined });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.toggleQuarantineItem = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid item ID" });
    }
    const item = await MedicineItem.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Inventory item not found" });
    item.isQuarantined = !item.isQuarantined;
    await item.save();
    await recordAudit({
      action: item.isQuarantined ? "INVENTORY_QUARANTINED" : "INVENTORY_RELEASED",
      req,
      target: item.sku,
      details: item.name,
    });
    res.json(item);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.scanLookupItem = async (req, res) => {
  try {
    const rawCode = (req.query?.code || "").toString().trim();
    if (!rawCode) {
      return res.status(400).json({ message: "Barcode, SKU, or Order code is required" });
    }

    const upperCode = rawCode.toUpperCase();
    const escaped = rawCode.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const safeRegex = new RegExp(escaped, "i");

    const products = await MedicineItem.find({
      $or: [
        { sku: upperCode },
        { batchNumber: upperCode },
        { sku: safeRegex },
        { batchNumber: safeRegex },
        { name: safeRegex },
      ],
    })
      .sort({ isQuarantined: 1, stockQty: -1, name: 1 })
      .limit(10)
      .lean();

    const exactProduct =
      products.find(
        (p) => p.sku === upperCode || (p.batchNumber && p.batchNumber === upperCode)
      ) ||
      products[0] ||
      null;

    const orderFilter = {
      $or: [{ orderId: safeRegex }, { sealNumber: upperCode }],
    };
    if (req.user?.role === "delivery") {
      orderFilter.assignedDeliveryBoy = req.user._id;
    }

    const matchedOrders = await Order.find(orderFilter)
      .select(
        "orderId customerName contact address city zipCode totalAmount paymentMethod paymentStatus orderStatus deliverySlot clinicalUrgency requiresColdChain requiresPrescription sealNumber deliveryTemperatureC items"
      )
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    res.json({
      code: rawCode,
      matched: Boolean(exactProduct || matchedOrders.length > 0),
      product: exactProduct,
      products,
      matchedOrders,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
