const mongoose = require("mongoose");
const Order = require("../models/Order");
const User = require("../models/User");
const MedicineItem = require("../models/MedicineItem");
const Coupon = require("../models/Coupon");
const DispatchRule = require("../models/DispatchRule");
const ClinicAccount = require("../models/ClinicAccount");
const CustomerWallet = require("../models/CustomerWallet");
const Notification = require("../models/Notification");
const { broadcastEvent } = require("../utils/eventBus");
const { dispatchWebhooks } = require("../utils/webhookDispatcher");
const { recordAudit } = require("../middlewares/rateLimiter");
const { adjustWalletInternal, normalizeContact } = require("./walletController");

const VALID_SLOTS = [
  "Anytime",
  "Morning (8AM-12PM)",
  "Afternoon (12PM-4PM)",
  "Evening (4PM-8PM)",
  "Night Emergency (8PM-11PM)",
];

const sanitizeItems = (items) => {
  if (!Array.isArray(items)) return [];
  return items
    .filter((item) => item && item.name && item.name.toString().trim())
    .map((item) => ({
      name: item.name.toString().trim(),
      qty: Math.max(1, Number(item.qty) || 1),
      price: Math.max(0, Number(item.price) || 0),
    }));
};

const buildOrderPayload = (body, actor = null) => {
  const {
    orderId,
    verificationCode,
    customerName,
    contact,
    address,
    city,
    zipCode,
    location,
    totalAmount,
    paymentMethod,
    priority,
    requiresColdChain,
    requiresPrescription,
    prescriptionRef,
    promisedBy,
    items,
  } = body;

  const cleanOrderId = orderId?.toString().trim();
  const cleanCode = verificationCode?.toString().trim();
  const numericAmount = Number(totalAmount);

  if (!cleanOrderId || !cleanCode || !customerName?.trim()) {
    return {
      error: "Order ID, verification code, and customer name are required",
    };
  }

  if (Number.isNaN(numericAmount) || numericAmount < 0) {
    return { error: "Total amount must be a valid positive number" };
  }

  const isUrgent = priority === "Urgent";
  const isCold = Boolean(requiresColdChain);
  let resolvedPromisedBy = promisedBy ? new Date(promisedBy) : null;
  if (!resolvedPromisedBy || Number.isNaN(resolvedPromisedBy.getTime())) {
    const slaHours = isUrgent || isCold ? 2 : 6;
    resolvedPromisedBy = new Date(Date.now() + slaHours * 3600 * 1000);
  }

  return {
    payload: {
      orderId: cleanOrderId,
      verificationCode: cleanCode,
      customerName: customerName.trim(),
      contact: contact?.toString().trim() || "",
      address: address?.toString().trim() || "",
      city: city?.toString().trim() || "",
      zipCode: zipCode?.toString().trim() || "",
      location: location?.toString().trim() || "",
      totalAmount: numericAmount,
      subtotal: Math.max(0, Number(body.subtotal) || numericAmount),
      discountAmount: Math.max(0, Number(body.discountAmount) || 0),
      walletUsed: Math.max(0, Number(body.walletUsed) || 0),
      gstAmount: Math.max(0, Number(body.gstAmount) || 0),
      couponCode: body.couponCode?.toString().trim().toUpperCase() || "",
      paymentMethod: ["ONLINE", "B2B_CREDIT"].includes(paymentMethod) ? paymentMethod : "COD",
      clinicAccount:
        paymentMethod === "B2B_CREDIT" && mongoose.Types.ObjectId.isValid(body.clinicAccount)
          ? body.clinicAccount
          : null,
      deliverySlot: VALID_SLOTS.includes(body.deliverySlot) ? body.deliverySlot : "Anytime",
      branchCode: body.branchCode?.toString().trim().toUpperCase() || "MAIN",
      scheduledFor: body.scheduledFor ? new Date(body.scheduledFor) : null,
      priority: isUrgent ? "Urgent" : "Normal",
      requiresColdChain: isCold,
      dispatchTempC:
        body.dispatchTempC !== undefined && body.dispatchTempC !== "" && !Number.isNaN(Number(body.dispatchTempC))
          ? Number(body.dispatchTempC)
          : null,
      tempExcursion:
        isCold &&
        body.dispatchTempC !== undefined &&
        body.dispatchTempC !== "" &&
        (Number(body.dispatchTempC) < 2 || Number(body.dispatchTempC) > 8),
      requiresPrescription: Boolean(requiresPrescription),
      prescriptionRef: prescriptionRef?.toString().trim() || "",
      rxImageUrl:
        typeof body.rxImageUrl === "string" && body.rxImageUrl.startsWith("data:image/")
          ? body.rxImageUrl
          : "",
      promisedBy: resolvedPromisedBy,
      items: sanitizeItems(items),
      clinicalUrgency: ["Routine", "Post-Surgery", "ICU / Emergency", "Maternity / Pediatric"].includes(
        body.clinicalUrgency
      )
        ? body.clinicalUrgency
        : "Routine",
      urgencyNotes: (body.urgencyNotes || "").toString().trim(),
      timeline: [
        {
          status: "Pending",
          note: "Order registered in HubCenter",
          actorName: actor?.name || "Admin",
          actorRole: actor?.role || "admin",
          timestamp: new Date(),
        },
      ],
    },
  };
};

const pushTimeline = (order, { status, note, user }) => {
  if (!Array.isArray(order.timeline)) order.timeline = [];
  order.timeline.push({
    status,
    note: note || "",
    actorName: user?.name || "System",
    actorRole: user?.role || "system",
    timestamp: new Date(),
  });
};

const applySoftStockDeduction = async (items = []) => {
  const warnings = [];
  for (const line of items) {
    if (!line?.name) continue;
    const med = await MedicineItem.findOne({
      name: { $regex: new RegExp(`^${line.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
    });
    if (!med) continue;
    if (med.isQuarantined) {
      warnings.push(`${med.name} is QUARANTINED — verify stock batch before dispatch`);
    } else if (med.expiryDate && new Date(med.expiryDate) < new Date()) {
      warnings.push(`${med.name} batch ${med.batchNumber || ""} is EXPIRED`);
    }
    med.stockQty = Math.max(0, (med.stockQty || 0) - (Number(line.qty) || 1));
    await med.save();
    if (med.stockQty <= med.lowStockThreshold) {
      warnings.push(`${med.name} stock is low (${med.stockQty} left)`);
    }
  }
  return warnings;
};

// Create Order
exports.createOrder = async (req, res) => {
  try {
    const { error, payload } = buildOrderPayload(req.body, req.user);
    if (error) {
      return res.status(400).json({ message: error });
    }

    const existingOrder = await Order.findOne({ orderId: payload.orderId });
    if (existingOrder) {
      return res.status(400).json({ message: "Order ID already exists" });
    }

    if (payload.paymentMethod === "B2B_CREDIT") {
      payload.paymentStatus = "Paid";
    }

    if (payload.walletUsed > 0) {
      try {
        await adjustWalletInternal({
          contact: payload.contact,
          customerName: payload.customerName,
          type: "Debit",
          amount: payload.walletUsed,
          reason: "Order Payment Store Credit Redemption",
          orderId: payload.orderId,
          actorName: req.user?.name || "Admin",
        });
      } catch (wErr) {
        return res.status(400).json({ message: wErr.message });
      }
    }

    const order = await Order.create(payload);
    if (payload.paymentMethod === "B2B_CREDIT" && payload.clinicAccount) {
      await ClinicAccount.findByIdAndUpdate(payload.clinicAccount, {
        $inc: { currentBalance: payload.totalAmount },
      }).catch(() => {});
    }
    if (payload.couponCode) {
      await Coupon.updateOne({ code: payload.couponCode }, { $inc: { usedCount: 1 } }).catch(
        () => {}
      );
    }
    const stockWarnings = await applySoftStockDeduction(payload.items);
    await recordAudit({
      action: "ORDER_CREATED",
      req,
      target: order.orderId,
      details: `Amount ₹${order.totalAmount}`,
    });
    broadcastEvent("order:created", { orderId: order.orderId });
    dispatchWebhooks("order:created", {
      orderId: order.orderId,
      totalAmount: order.totalAmount,
      branchCode: order.branchCode,
    });

    res.status(201).json({ ...order.toObject(), stockWarnings });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Public Customer Order Request (Enters Admin Approval Queue as "Requested")
exports.createPublicOrderRequest = async (req, res) => {
  try {
    const rand = Math.floor(10000 + Math.random() * 90000);
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const orderId = `REQ-${rand}`;

    const body = {
      ...req.body,
      orderId,
      verificationCode: otp,
    };

    const { error, payload } = buildOrderPayload(body, {
      name: req.body.customerName || "Public Customer",
      role: "public",
    });
    if (error) {
      return res.status(400).json({ message: error });
    }

    payload.orderStatus = "Requested";
    payload.requestedSource = "public";
    payload.timeline = [
      {
        status: "Requested",
        note: "Submitted via public order request form",
        actorName: payload.customerName,
        actorRole: "public",
        timestamp: new Date(),
      },
    ];

    if (payload.paymentMethod === "B2B_CREDIT") {
      payload.paymentStatus = "Paid";
    }

    if (payload.walletUsed > 0) {
      try {
        await adjustWalletInternal({
          contact: payload.contact,
          customerName: payload.customerName,
          type: "Debit",
          amount: payload.walletUsed,
          reason: "Order Payment Store Credit Redemption",
          orderId: payload.orderId,
          actorName: req.user?.name || "Admin",
        });
      } catch (wErr) {
        return res.status(400).json({ message: wErr.message });
      }
    }

    const order = await Order.create(payload);
    if (payload.paymentMethod === "B2B_CREDIT" && payload.clinicAccount) {
      await ClinicAccount.findByIdAndUpdate(payload.clinicAccount, {
        $inc: { currentBalance: payload.totalAmount },
      }).catch(() => {});
    }
    await Notification.create({
      recipientRole: "admin",
      title: `New Order Request: ${order.orderId}`,
      message: `${order.customerName} (${order.city}) awaits approval`,
      link: "/admin/orders",
    });
    broadcastEvent("order:requested", { orderId: order.orderId });
    await recordAudit({
      action: "PUBLIC_ORDER_REQUESTED",
      req,
      target: order.orderId,
      details: `${order.customerName} (${order.city})`,
    });

    res.status(201).json({
      message: "Order request submitted for hub approval",
      orderId: order.orderId,
      orderStatus: order.orderStatus,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Admin Approve Public Order Request ("Requested" -> "Pending")
exports.approveOrderRequest = async (req, res) => {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId });
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }
    if (order.orderStatus !== "Requested") {
      return res.status(400).json({ message: "Only Requested orders can be approved" });
    }

    order.orderStatus = "Pending";
    pushTimeline(order, {
      status: "Pending",
      note: "Public order request approved by admin",
      user: req.user,
    });
    await order.save();
    await recordAudit({
      action: "ORDER_APPROVED",
      req,
      target: order.orderId,
      details: "Moved from Requested to Pending",
    });

    res.json({ message: "Order request approved", order });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Bulk Create Orders (CSV Import)
exports.bulkCreateOrders = async (req, res) => {
  try {
    const rows = req.body?.orders;
    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(400).json({ message: "Provide a non-empty orders array" });
    }

    if (rows.length > 200) {
      return res
        .status(400)
        .json({ message: "Maximum 200 orders can be imported in one batch" });
    }

    const created = [];
    const errors = [];
    let skippedCount = 0;

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const { error, payload } = buildOrderPayload(row, req.user);
      if (error) {
        errors.push({ row: i + 1, orderId: row?.orderId || "", reason: error });
        continue;
      }

      const exists = await Order.exists({ orderId: payload.orderId });
      if (exists) {
        skippedCount++;
        continue;
      }

      if (payload.paymentMethod === "B2B_CREDIT") {
      payload.paymentStatus = "Paid";
    }

    if (payload.walletUsed > 0) {
      try {
        await adjustWalletInternal({
          contact: payload.contact,
          customerName: payload.customerName,
          type: "Debit",
          amount: payload.walletUsed,
          reason: "Order Payment Store Credit Redemption",
          orderId: payload.orderId,
          actorName: req.user?.name || "Admin",
        });
      } catch (wErr) {
        return res.status(400).json({ message: wErr.message });
      }
    }

    const order = await Order.create(payload);
    if (payload.paymentMethod === "B2B_CREDIT" && payload.clinicAccount) {
      await ClinicAccount.findByIdAndUpdate(payload.clinicAccount, {
        $inc: { currentBalance: payload.totalAmount },
      }).catch(() => {});
    }
      created.push(order);
    }

    res.status(201).json({
      createdCount: created.length,
      skippedCount,
      errors,
      orders: created,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Update Order (Admin edit)
exports.updateOrder = async (req, res) => {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId });
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (order.orderStatus === "Delivered") {
      return res
        .status(400)
        .json({ message: "Delivered orders cannot be modified" });
    }

    const editableStrings = [
      "customerName",
      "contact",
      "address",
      "city",
      "zipCode",
      "location",
      "verificationCode",
    ];
    for (const key of editableStrings) {
      if (req.body[key] !== undefined && req.body[key].toString().trim()) {
        order[key] = req.body[key].toString().trim();
      }
    }

    if (req.body.totalAmount !== undefined) {
      const num = Number(req.body.totalAmount);
      if (Number.isNaN(num) || num < 0) {
        return res
          .status(400)
          .json({ message: "Total amount must be a valid positive number" });
      }
      order.totalAmount = num;
    }

    if (req.body.paymentMethod === "COD" || req.body.paymentMethod === "ONLINE") {
      order.paymentMethod = req.body.paymentMethod;
    }

    if (req.body.priority === "Urgent" || req.body.priority === "Normal") {
      order.priority = req.body.priority;
    }

    const validUrgencies = ["Routine", "Post-Surgery", "ICU / Emergency", "Maternity / Pediatric"];
    if (validUrgencies.includes(req.body.clinicalUrgency)) {
      order.clinicalUrgency = req.body.clinicalUrgency;
    }

    if (req.body.urgencyNotes !== undefined) {
      order.urgencyNotes = req.body.urgencyNotes.toString().trim();
    }

    if (typeof req.body.requiresColdChain === "boolean") {
      order.requiresColdChain = req.body.requiresColdChain;
    }

    if (typeof req.body.requiresPrescription === "boolean") {
      order.requiresPrescription = req.body.requiresPrescription;
    }

    if (req.body.prescriptionRef !== undefined) {
      order.prescriptionRef = req.body.prescriptionRef.toString().trim();
    }

    if (req.body.promisedBy) {
      const nextDate = new Date(req.body.promisedBy);
      if (!Number.isNaN(nextDate.getTime())) {
        order.promisedBy = nextDate;
      }
    }

    if (Array.isArray(req.body.items)) {
      order.items = sanitizeItems(req.body.items);
    }

    pushTimeline(order, {
      status: order.orderStatus,
      note: "Order details updated by admin",
      user: req.user,
    });

    await order.save();
    await order.populate(
      "assignedDeliveryBoy",
      "name email isAvailable phone vehicleType vehicleNumber serviceZone currentLocation"
    );

    res.json({ message: "Order updated successfully", order });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Cancel Order (Admin)
exports.cancelOrder = async (req, res) => {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId });
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (order.orderStatus === "Delivered") {
      return res
        .status(400)
        .json({ message: "Delivered orders cannot be cancelled" });
    }

    order.orderStatus = "Cancelled";
    order.cancelledReason =
      req.body?.reason?.toString().trim() || "Cancelled by Admin";
    pushTimeline(order, {
      status: "Cancelled",
      note: order.cancelledReason,
      user: req.user,
    });

    await order.save();
    await order.populate(
      "assignedDeliveryBoy",
      "name email isAvailable phone vehicleType vehicleNumber serviceZone currentLocation"
    );
    await recordAudit({
      action: "ORDER_CANCELLED",
      req,
      target: order.orderId,
      details: order.cancelledReason,
    });

    res.json({ message: "Order cancelled", order });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Public Order Tracking (sanitized — never exposes OTP, phone, or full address)
exports.trackOrderPublic = async (req, res) => {
  try {
    const rawId = req.params.orderId?.toString().trim();
    if (!rawId) {
      return res.status(400).json({ message: "Order ID is required" });
    }

    const escaped = rawId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const order = await Order.findOne({
      orderId: { $regex: new RegExp(`^${escaped}$`, "i") },
    }).populate("assignedDeliveryBoy", "name vehicleType currentLocation");

    if (!order) {
      return res.status(404).json({ message: "No order found with this ID" });
    }

    const maskName = (name) => {
      if (!name) return "Valued Customer";
      const parts = name.trim().split(/\s+/);
      if (parts.length === 1) return `${parts[0].slice(0, 2)}***`;
      return `${parts[0]} ${parts[1].charAt(0)}***`;
    };

    const riderLoc =
      order.orderStatus === "Out for Delivery" &&
      order.assignedDeliveryBoy?.currentLocation?.lat != null &&
      order.assignedDeliveryBoy?.currentLocation?.lng != null
        ? {
            lat: order.assignedDeliveryBoy.currentLocation.lat,
            lng: order.assignedDeliveryBoy.currentLocation.lng,
            updatedAt: order.assignedDeliveryBoy.currentLocation.updatedAt || null,
          }
        : null;

    res.json({
      orderId: order.orderId,
      customerDisplay: maskName(order.customerName),
      city: order.city || "",
      location: order.location || "",
      totalAmount: order.totalAmount || 0,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      orderStatus: order.orderStatus,
      priority: order.priority || "Normal",
      requiresColdChain: Boolean(order.requiresColdChain),
      dispatchTempC: order.dispatchTempC ?? null,
      deliveryTempC: order.deliveryTempC ?? null,
      tempExcursion: Boolean(order.tempExcursion),
      requiresPrescription: Boolean(order.requiresPrescription),
      rxApproved: order.rxApproved ?? null,
      deliverySlot: order.deliverySlot || "Anytime",
      branchCode: order.branchCode || "MAIN",
      scheduledFor: order.scheduledFor || null,
      dropMode: order.dropMode || "Hand-to-Recipient",
      deliveryGeo: order.deliveryGeo?.lat != null ? order.deliveryGeo : null,
      substitution: order.substitution?.status && order.substitution.status !== "None" ? order.substitution : null,
      subtotal: order.subtotal ?? order.totalAmount ?? 0,
      discountAmount: order.discountAmount || 0,
      gstAmount: order.gstAmount || 0,
      items: order.items || [],
      walletUsed: order.walletUsed || 0,
      assignedPartnerName: order.assignedDeliveryBoy?.name || null,
      assignedPartnerVehicle: order.assignedDeliveryBoy?.vehicleType || null,
      riderLocation: riderLoc,
      promisedBy: order.promisedBy || null,
      sealNumber: order.sealNumber || "",
      sealVerifiedAtDelivery: Boolean(order.sealVerifiedAtDelivery),
      attemptCount: order.attemptCount || 0,
      maxAttempts: order.maxAttempts || 3,
      rescheduledSlot: order.rescheduledSlot || "",
      callbackRequested: order.callbackRequested?.requested ? order.callbackRequested : null,
      customerRating: order.customerRating?.score ? order.customerRating : null,
      timeline: (order.timeline || []).map((ev) => ({
        status: ev.status,
        note: ev.note,
        timestamp: ev.timestamp,
      })),
      createdAt: order.createdAt,
      assignedAt: order.assignedAt || null,
      deliveredAt: order.deliveredAt || null,
      updatedAt: order.updatedAt,
      failureReason: order.failureReason || null,
      cancelledReason: order.cancelledReason || null,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Privacy-Gated Phone + ZIP Multi-Order Lookup
exports.trackOrdersByPhone = async (req, res) => {
  try {
    const contact = req.body?.contact?.toString().trim();
    const zipCode = req.body?.zipCode?.toString().trim();
    if (!contact || !zipCode) {
      return res
        .status(400)
        .json({ message: "Both mobile number and delivery ZIP code are required" });
    }

    const cleanDigits = contact.replace(/\D/g, "").slice(-10);
    const orders = await Order.find({
      zipCode,
      contact: { $regex: new RegExp(`${cleanDigits}$`) },
    })
      .sort({ createdAt: -1 })
      .limit(15)
      .select("orderId orderStatus priority totalAmount createdAt");

    res.json({ count: orders.length, orders });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Same-Destination Pending Order Bundle Suggestions (Admin)
exports.getBundleSuggestions = async (req, res) => {
  try {
    const pending = await Order.find({ orderStatus: "Pending" })
      .sort({ createdAt: 1 })
      .select("orderId customerName contact address city zipCode totalAmount priority");

    const groups = new Map();
    for (const o of pending) {
      const phoneKey = (o.contact || "").replace(/\D/g, "").slice(-10);
      const addrKey = `${(o.address || "").trim().toLowerCase()}|${(o.zipCode || "").trim()}`;
      const key = phoneKey || addrKey;
      if (!key) continue;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(o);
    }

    const bundles = [];
    for (const [key, list] of groups.entries()) {
      if (list.length >= 2) {
        bundles.push({
          key,
          customerName: list[0].customerName,
          contact: list[0].contact,
          city: list[0].city,
          zipCode: list[0].zipCode,
          orderIds: list.map((x) => x.orderId),
          totalAmount: list.reduce((s, x) => s + (Number(x.totalAmount) || 0), 0),
        });
      }
    }

    res.json(bundles);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Public Customer Delivery Feedback / Rating (Once per Delivered Order)
exports.rateDeliveredOrder = async (req, res) => {
  try {
    const rawId = req.params.orderId?.toString().trim();
    const score = Number(req.body?.score);
    const feedback = req.body?.feedback?.toString().trim().slice(0, 400) || "";

    if (!rawId || Number.isNaN(score) || score < 1 || score > 5) {
      return res
        .status(400)
        .json({ message: "Valid Order ID and rating score (1-5) are required" });
    }

    const escaped = rawId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const order = await Order.findOne({
      orderId: { $regex: new RegExp(`^${escaped}$`, "i") },
    });

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (order.orderStatus !== "Delivered") {
      return res
        .status(400)
        .json({ message: "Feedback can only be submitted after delivery" });
    }

    if (order.customerRating?.score) {
      return res
        .status(400)
        .json({ message: "Feedback has already been submitted for this order" });
    }

    order.customerRating = {
      score: Math.round(score),
      feedback,
      ratedAt: new Date(),
    };
    pushTimeline(order, {
      status: "Delivered",
      note: `Customer rated ${Math.round(score)}/5 stars`,
      user: { name: "Customer", role: "customer" },
    });

    await order.save();
    res.json({ message: "Thank you for your feedback!", customerRating: order.customerRating });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Smart Auto-Dispatch Pending Orders (Urgent-first + Zone-aware + Load-balanced)
exports.autoAssignOrders = async (req, res) => {
  try {
    const pendingOrders = await Order.find({ orderStatus: "Pending" }).sort({
      createdAt: 1,
    });

    if (pendingOrders.length === 0) {
      return res.json({ assignedCount: 0, message: "No pending orders to assign", orders: [] });
    }

    const [riders, activeRules] = await Promise.all([
      User.find({ role: "delivery", isAvailable: true }).select(
        "name email serviceZone vehicleType isAvailable"
      ),
      DispatchRule.find({ isActive: true }).sort({ priorityOrder: 1 }).lean(),
    ]);

    if (riders.length === 0) {
      return res
        .status(400)
        .json({ message: "No online/available delivery partners right now" });
    }

    const openOrders = await Order.find({
      assignedDeliveryBoy: { $in: riders.map((r) => r._id) },
      orderStatus: { $in: ["Assigned", "Out for Delivery", "Failed Attempt"] },
    }).select("assignedDeliveryBoy");

    const loadMap = new Map();
    for (const r of riders) loadMap.set(r._id.toString(), 0);
    for (const o of openOrders) {
      const id = o.assignedDeliveryBoy?.toString();
      if (id && loadMap.has(id)) loadMap.set(id, loadMap.get(id) + 1);
    }

    // Urgent & Cold-Chain first
    pendingOrders.sort((a, b) => {
      const scoreA = (a.priority === "Urgent" ? 2 : 0) + (a.requiresColdChain ? 1 : 0);
      const scoreB = (b.priority === "Urgent" ? 2 : 0) + (b.requiresColdChain ? 1 : 0);
      return scoreB - scoreA;
    });

    const assignedResults = [];
    const now = new Date();

    for (const order of pendingOrders) {
      const cityLower = (order.city || "").toLowerCase();
      const zipStr = (order.zipCode || "").trim();

      let chosen = null;
      let matchedRuleName = "";

      for (const rule of activeRules) {
        if (rule.matchZipPrefix && !zipStr.startsWith(rule.matchZipPrefix)) continue;
        if (rule.matchColdChain !== null && Boolean(order.requiresColdChain) !== rule.matchColdChain) {
          continue;
        }
        if (rule.matchUrgent !== null && (order.priority === "Urgent") !== rule.matchUrgent) {
          continue;
        }
        if (rule.preferredRider) {
          const directRider = riders.find((r) => r._id.toString() === rule.preferredRider.toString());
          if (directRider) {
            chosen = directRider;
            matchedRuleName = rule.name;
            break;
          }
        }
        if (rule.preferredVehicleType) {
          const vType = rule.preferredVehicleType.toLowerCase();
          const matchingVehicleRiders = riders.filter(
            (r) => (r.vehicleType || "").toLowerCase() === vType
          );
          if (matchingVehicleRiders.length > 0) {
            matchingVehicleRiders.sort(
              (r1, r2) => (loadMap.get(r1._id.toString()) || 0) - (loadMap.get(r2._id.toString()) || 0)
            );
            chosen = matchingVehicleRiders[0];
            matchedRuleName = rule.name;
            break;
          }
        }
      }

      if (!chosen) {
        const sortedRiders = [...riders].sort((r1, r2) => {
          const z1 = (r1.serviceZone || "").toLowerCase();
          const z2 = (r2.serviceZone || "").toLowerCase();
          const match1 = z1 && ((cityLower && z1.includes(cityLower)) || (zipStr && z1.includes(zipStr))) ? 1 : 0;
          const match2 = z2 && ((cityLower && z2.includes(cityLower)) || (zipStr && z2.includes(zipStr))) ? 1 : 0;
          if (match2 !== match1) return match2 - match1;
          return (loadMap.get(r1._id.toString()) || 0) - (loadMap.get(r2._id.toString()) || 0);
        });
        chosen = sortedRiders[0];
      }

      order.assignedDeliveryBoy = chosen._id;
      order.orderStatus = "Assigned";
      order.assignedAt = now;
      order.failureReason = undefined;
      pushTimeline(order, {
        status: "Assigned",
        note: matchedRuleName
          ? `Auto-dispatched to ${chosen.name} via rule "${matchedRuleName}"`
          : `Auto-dispatched to ${chosen.name}`,
        user: req.user,
      });

      await order.save();
      await order.populate(
        "assignedDeliveryBoy",
        "name email isAvailable phone vehicleType vehicleNumber serviceZone currentLocation"
      );
      loadMap.set(chosen._id.toString(), (loadMap.get(chosen._id.toString()) || 0) + 1);
      assignedResults.push(order);
    }

    res.json({
      assignedCount: assignedResults.length,
      message: `Auto-dispatched ${assignedResults.length} pending orders across ${riders.length} online partners`,
      orders: assignedResults,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Bulk Assign Selected Orders to a Rider (Admin)
exports.bulkAssignOrders = async (req, res) => {
  try {
    const { orderIds, deliveryBoyId } = req.body;
    if (!Array.isArray(orderIds) || orderIds.length === 0 || !mongoose.Types.ObjectId.isValid(deliveryBoyId)) {
      return res.status(400).json({ message: "Provide orderIds array and valid deliveryBoyId" });
    }

    const deliveryUser = await User.findOne({ _id: deliveryBoyId, role: "delivery" });
    if (!deliveryUser) {
      return res.status(404).json({ message: "Delivery partner not found" });
    }

    const orders = await Order.find({
      orderId: { $in: orderIds },
      orderStatus: { $nin: ["Delivered", "Cancelled", "Requested"] },
    });

    const now = new Date();
    const updated = [];
    for (const order of orders) {
      order.assignedDeliveryBoy = deliveryBoyId;
      order.orderStatus = "Assigned";
      order.assignedAt = now;
      order.failureReason = undefined;
      pushTimeline(order, {
        status: "Assigned",
        note: `Bulk assigned to ${deliveryUser.name}`,
        user: req.user,
      });
      await order.save();
      await order.populate(
        "assignedDeliveryBoy",
        "name email isAvailable phone vehicleType vehicleNumber serviceZone currentLocation"
      );
      updated.push(order);
    }

    res.json({
      assignedCount: updated.length,
      message: `Assigned ${updated.length} selected order(s) to ${deliveryUser.name}`,
      orders: updated,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Returning Customer CRM Directory (Aggregated from Orders + Wallets)
exports.getCustomerDirectory = async (req, res) => {
  try {
    const [orders, wallets] = await Promise.all([
      Order.find()
        .sort({ createdAt: -1 })
        .select("customerName contact address city zipCode location totalAmount createdAt priority"),
      CustomerWallet.find(),
    ]);

    const walletMap = new Map();
    for (const w of wallets) {
      walletMap.set(w.contact, w);
    }

    const map = new Map();
    for (const o of orders) {
      const key = (o.contact || o.customerName || "").trim().toLowerCase();
      if (!key) continue;

      if (!map.has(key)) {
        const normPhone = normalizeContact(o.contact);
        const wallet = normPhone ? walletMap.get(normPhone) : null;
        map.set(key, {
          key,
          customerName: o.customerName || "Unknown",
          contact: o.contact || "",
          address: o.address || "",
          city: o.city || "",
          zipCode: o.zipCode || "",
          location: o.location || "",
          orderCount: 0,
          totalSpent: 0,
          walletBalance: wallet?.balance || 0,
          walletTransactions: wallet?.transactions?.slice(0, 10) || [],
          lastOrderAt: o.createdAt,
        });
      }

      const entry = map.get(key);
      entry.orderCount += 1;
      entry.totalSpent += Number(o.totalAmount) || 0;
    }

    res.json(Array.from(map.values()).sort((a, b) => b.orderCount - a.orderCount));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Reschedule Failed Attempt (Admin / Rider)
exports.rescheduleOrder = async (req, res) => {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId });
    if (!order) return res.status(404).json({ message: "Order not found" });

    if (req.user.role !== "admin" && order.assignedDeliveryBoy?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized for this order" });
    }

    if (order.orderStatus === "Delivered" || order.orderStatus === "Cancelled") {
      return res.status(400).json({ message: `Cannot reschedule ${order.orderStatus} order` });
    }

    const slot = req.body?.slot?.toString().trim() || "Next Available Slot";
    order.orderStatus = order.assignedDeliveryBoy ? "Assigned" : "Pending";
    order.rescheduledSlot = slot;
    order.rescheduledAt = new Date();
    order.failureReason = undefined;
    pushTimeline(order, {
      status: order.orderStatus,
      note: `Rescheduled for: ${slot}`,
      user: req.user,
    });
    await order.save();
    await order.populate(
      "assignedDeliveryBoy",
      "name email isAvailable phone vehicleType vehicleNumber serviceZone currentLocation"
    );

    res.json({ message: "Delivery rescheduled", order });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Public Customer Failed-Attempt Slot Recovery
exports.rescheduleOrderPublic = async (req, res) => {
  try {
    const rawId = req.params.orderId?.toString().trim();
    const slot = req.body?.slot?.toString().trim();
    if (!rawId || !slot) {
      return res.status(400).json({ message: "Order ID and delivery slot are required" });
    }

    const escaped = rawId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const order = await Order.findOne({ orderId: { $regex: new RegExp(`^${escaped}$`, "i") } });
    if (!order) return res.status(404).json({ message: "Order not found" });

    if (order.orderStatus !== "Failed Attempt") {
      return res.status(400).json({ message: "Self-reschedule is available only after a failed attempt" });
    }
    if ((order.attemptCount || 0) >= (order.maxAttempts || 3)) {
      return res.status(400).json({ message: "Maximum re-attempts reached. Please request hub callback." });
    }

    order.orderStatus = order.assignedDeliveryBoy ? "Assigned" : "Pending";
    order.rescheduledSlot = slot;
    order.rescheduledAt = new Date();
    order.failureReason = undefined;
    pushTimeline(order, {
      status: order.orderStatus,
      note: `Customer rescheduled slot: ${slot}`,
      user: { name: "Customer", role: "customer" },
    });
    await order.save();

    res.json({ message: `Re-delivery scheduled for ${slot}`, orderStatus: order.orderStatus, rescheduledSlot: slot });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Add Operational Note to Order (Admin / Assigned Rider)
exports.addOrderNote = async (req, res) => {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId });
    if (!order) return res.status(404).json({ message: "Order not found" });

    if (req.user.role !== "admin" && order.assignedDeliveryBoy?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized for this order" });
    }

    const message = req.body?.message?.toString().trim();
    if (!message) return res.status(400).json({ message: "Note message is required" });

    if (!Array.isArray(order.notes)) order.notes = [];
    order.notes.push({
      message,
      authorName: req.user.name,
      authorRole: req.user.role,
      createdAt: new Date(),
    });
    await order.save();

    res.status(201).json({ message: "Note added", notes: order.notes });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Public Customer Hub-Callback Request
exports.requestOrderCallback = async (req, res) => {
  try {
    const rawId = req.params.orderId?.toString().trim();
    if (!rawId) return res.status(400).json({ message: "Order ID is required" });

    const escaped = rawId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const order = await Order.findOne({ orderId: { $regex: new RegExp(`^${escaped}$`, "i") } });
    if (!order) return res.status(404).json({ message: "Order not found" });

    const preferredTime = req.body?.preferredTime?.toString().trim() || "Anytime today";
    const note = req.body?.note?.toString().trim().slice(0, 250) || "Customer requested callback";

    order.callbackRequested = {
      requested: true,
      preferredTime,
      note,
      resolved: false,
      requestedAt: new Date(),
    };
    pushTimeline(order, {
      status: order.orderStatus,
      note: `Callback requested (${preferredTime})`,
      user: { name: "Customer", role: "customer" },
    });
    await order.save();
    broadcastEvent("order:updated", { orderId: order.orderId, status: order.orderStatus });

    res.json({ message: "Callback request sent to hub team", callbackRequested: order.callbackRequested });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Regenerate 6-digit OTP for Active Order (Admin)
exports.resendOrderOtp = async (req, res) => {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId });
    if (!order) return res.status(404).json({ message: "Order not found" });

    if (order.orderStatus === "Delivered" || order.orderStatus === "Cancelled") {
      return res.status(400).json({ message: `Cannot regenerate OTP for ${order.orderStatus} order` });
    }

    const newOtp = Math.floor(100000 + Math.random() * 900000).toString();
    order.verificationCode = newOtp;
    order.otpRegeneratedAt = new Date();
    pushTimeline(order, {
      status: order.orderStatus,
      note: "New verification OTP regenerated by admin",
      user: req.user,
    });
    await order.save();
    await recordAudit({
      action: "OTP_REGENERATED",
      req,
      target: order.orderId,
      details: "Fresh 6-digit OTP generated",
    });
    broadcastEvent("order:updated", { orderId: order.orderId });

    res.json({ message: "New OTP generated", orderId: order.orderId, verificationCode: newOtp, order });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Propose Alternate Medicine Substitution (Admin)
exports.proposeSubstitution = async (req, res) => {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId });
    if (!order) return res.status(404).json({ message: "Order not found" });

    const { originalItem, proposedItem, priceDiff, note } = req.body || {};
    if (!originalItem?.trim() || !proposedItem?.trim()) {
      return res.status(400).json({ message: "Original and proposed medicine names are required" });
    }

    order.substitution = {
      status: "Proposed",
      originalItem: originalItem.trim(),
      proposedItem: proposedItem.trim(),
      priceDiff: Number(priceDiff) || 0,
      note: note?.toString().trim() || "",
      updatedAt: new Date(),
    };
    pushTimeline(order, {
      status: order.orderStatus,
      note: `Substitution proposed: ${originalItem.trim()} → ${proposedItem.trim()}`,
      user: req.user,
    });
    await order.save();
    await order.populate(
      "assignedDeliveryBoy",
      "name email isAvailable phone vehicleType vehicleNumber serviceZone currentLocation"
    );
    broadcastEvent("order:updated", { orderId: order.orderId });
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Apply Tamper-Evident Security Bag Seal Tag (Admin)
exports.sealOrderPackage = async (req, res) => {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId });
    if (!order) return res.status(404).json({ message: "Order not found" });

    const rawSeal = (req.body?.sealNumber || "").toString().trim().toUpperCase();
    const sealNumber = rawSeal || `SEAL-${Math.floor(10000 + Math.random() * 90000)}`;

    order.sealNumber = sealNumber;
    order.sealedBy = req.user?.name || "Admin";
    order.sealedAt = new Date();
    order.sealVerifiedAtDelivery = false;
    pushTimeline(order, {
      status: order.orderStatus,
      note: `Tamper-evident seal applied (${sealNumber}) by ${order.sealedBy}`,
      user: req.user,
    });

    await order.save();
    await order.populate(
      "assignedDeliveryBoy",
      "name email isAvailable phone vehicleType vehicleNumber serviceZone currentLocation"
    );
    await recordAudit({
      action: "ORDER_SEALED",
      req,
      target: order.orderId,
      details: sealNumber,
    });
    res.json({ message: `Package sealed (${sealNumber})`, order });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Pharmacy Prescription (Rx) Archive & Inspector Audit Vault (Admin)
exports.getRxVaultOrders = async (req, res) => {
  try {
    const orders = await Order.find({
      $or: [
        { requiresPrescription: true },
        { rxImageUrl: { $exists: true, $ne: "" } },
        { prescriptionRef: { $exists: true, $ne: "" } },
      ],
    })
      .select(
        "orderId customerName contact city orderStatus requiresPrescription prescriptionRef rxImageUrl rxApproved rxReviewedBy rxReviewedAt createdAt totalAmount items"
      )
      .sort({ createdAt: -1 })
      .lean();
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Public Customer Approves or Declines Substitution
exports.respondSubstitutionPublic = async (req, res) => {
  try {
    const rawId = req.params.orderId?.toString().trim();
    const escaped = (rawId || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const order = await Order.findOne({ orderId: { $regex: new RegExp(`^${escaped}$`, "i") } });
    if (!order) return res.status(404).json({ message: "Order not found" });
    if (order.substitution?.status !== "Proposed") {
      return res.status(400).json({ message: "No pending substitution proposal on this order" });
    }

    const approved = Boolean(req.body?.approved);
    order.substitution.status = approved ? "Approved" : "Declined";
    order.substitution.updatedAt = new Date();
    pushTimeline(order, {
      status: order.orderStatus,
      note: approved
        ? `Customer approved substitution (${order.substitution.proposedItem})`
        : `Customer declined substitution (${order.substitution.proposedItem})`,
      user: { name: order.customerName || "Customer", role: "customer" },
    });
    await order.save();

    await Notification.create({
      recipientRole: "admin",
      title: `Substitution ${order.substitution.status}: ${order.orderId}`,
      message: `${order.substitution.originalItem} → ${order.substitution.proposedItem}`,
      link: "/admin/orders",
    });
    broadcastEvent("order:updated", { orderId: order.orderId });
    res.json({ message: `Substitution ${order.substitution.status.toLowerCase()}`, substitution: order.substitution });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Verify or Reject Uploaded Prescription (Rx) Image Before Dispatch
exports.verifyOrderRx = async (req, res) => {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId });
    if (!order) return res.status(404).json({ message: "Order not found" });

    const approved = Boolean(req.body?.approved);
    order.rxApproved = approved;
    order.rxReviewedBy = req.user?.name || "Pharmacist";
    order.rxReviewedAt = new Date();
    pushTimeline(order, {
      status: order.orderStatus,
      note: approved ? `Rx verified by ${order.rxReviewedBy}` : `Rx rejected by ${order.rxReviewedBy}`,
      user: req.user,
    });
    await order.save();
    await order.populate(
      "assignedDeliveryBoy",
      "name email isAvailable phone vehicleType vehicleNumber serviceZone currentLocation"
    );
    await recordAudit({
      action: approved ? "RX_APPROVED" : "RX_REJECTED",
      req,
      target: order.orderId,
      details: req.body?.note || order.prescriptionRef || "",
    });
    broadcastEvent("order:updated", { orderId: order.orderId });
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Apply Tamper-Evident Security Bag Seal Tag (Admin)
exports.sealOrderPackage = async (req, res) => {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId });
    if (!order) return res.status(404).json({ message: "Order not found" });

    const rawSeal = (req.body?.sealNumber || "").toString().trim().toUpperCase();
    const sealNumber = rawSeal || `SEAL-${Math.floor(10000 + Math.random() * 90000)}`;

    order.sealNumber = sealNumber;
    order.sealedBy = req.user?.name || "Admin";
    order.sealedAt = new Date();
    order.sealVerifiedAtDelivery = false;
    pushTimeline(order, {
      status: order.orderStatus,
      note: `Tamper-evident seal applied (${sealNumber}) by ${order.sealedBy}`,
      user: req.user,
    });

    await order.save();
    await order.populate(
      "assignedDeliveryBoy",
      "name email isAvailable phone vehicleType vehicleNumber serviceZone currentLocation"
    );
    await recordAudit({
      action: "ORDER_SEALED",
      req,
      target: order.orderId,
      details: sealNumber,
    });
    res.json({ message: `Package sealed (${sealNumber})`, order });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Pharmacy Prescription (Rx) Archive & Inspector Audit Vault (Admin)
exports.getRxVaultOrders = async (req, res) => {
  try {
    const orders = await Order.find({
      $or: [
        { requiresPrescription: true },
        { rxImageUrl: { $exists: true, $ne: "" } },
        { prescriptionRef: { $exists: true, $ne: "" } },
      ],
    })
      .select(
        "orderId customerName contact city orderStatus requiresPrescription prescriptionRef rxImageUrl rxApproved rxReviewedBy rxReviewedAt createdAt totalAmount items"
      )
      .sort({ createdAt: -1 })
      .lean();
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Assign Order
exports.assignOrder = async (req, res) => {
  try {
    const { orderId, deliveryBoyId } = req.body;

    if (!orderId || !mongoose.Types.ObjectId.isValid(deliveryBoyId)) {
      return res
        .status(400)
        .json({ message: "Valid orderId and deliveryBoyId are required" });
    }

    const deliveryUser = await User.findOne({
      _id: deliveryBoyId,
      role: "delivery",
    });
    if (!deliveryUser) {
      return res.status(404).json({ message: "Delivery partner not found" });
    }

    const order = await Order.findOne({ orderId });
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (order.orderStatus === "Delivered" || order.orderStatus === "Cancelled") {
      return res.status(400).json({
        message: `${order.orderStatus} orders cannot be reassigned`,
      });
    }

    if (order.requiresPrescription && order.rxImageUrl && order.rxApproved !== true) {
      return res.status(400).json({
        message: "Pharmacist Rx approval is required before dispatching this prescription image order",
      });
    }

    order.assignedDeliveryBoy = deliveryBoyId;
    order.orderStatus = "Assigned";
    order.assignedAt = new Date();
    order.failureReason = undefined;
    pushTimeline(order, {
      status: "Assigned",
      note: `Assigned to ${deliveryUser.name}`,
      user: req.user,
    });

    await order.save();
    await order.populate(
      "assignedDeliveryBoy",
      "name email isAvailable phone vehicleType vehicleNumber serviceZone currentLocation"
    );
    await Notification.create({
      recipientUser: deliveryBoyId,
      recipientRole: "delivery",
      title: `New Delivery Assigned: ${order.orderId}`,
      message: `${order.customerName} — ${order.city || "Local Hub"}`,
      link: "/delivery/orders",
    });
    broadcastEvent("order:assigned", { orderId: order.orderId, deliveryBoyId });
    dispatchWebhooks("order:assigned", {
      orderId: order.orderId,
      deliveryBoy: deliveryUser.name,
    });

    res.json({ message: "Order assigned successfully", order });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get All Orders
exports.getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find().populate(
      "assignedDeliveryBoy",
      "name email isAvailable phone vehicleType vehicleNumber serviceZone currentLocation"
    );
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get My Orders
exports.getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({
      assignedDeliveryBoy: req.user._id,
    }).populate(
      "assignedDeliveryBoy",
      "name email isAvailable phone vehicleType vehicleNumber serviceZone currentLocation"
    );

    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update Clinical Urgency Priority Tier
exports.updateOrderUrgency = async (req, res) => {
  try {
    const validTiers = ["Routine", "Post-Surgery", "ICU / Emergency", "Maternity / Pediatric"];
    const { clinicalUrgency, urgencyNotes } = req.body || {};
    if (!validTiers.includes(clinicalUrgency)) {
      return res.status(400).json({ message: "Invalid clinical urgency tier" });
    }
    const order = await Order.findOne({ orderId: req.params.orderId });
    if (!order) return res.status(404).json({ message: "Order not found" });

    order.clinicalUrgency = clinicalUrgency;
    if (urgencyNotes !== undefined) order.urgencyNotes = urgencyNotes.toString().trim();
    if (clinicalUrgency === "ICU / Emergency" || clinicalUrgency === "Post-Surgery") {
      order.priority = "Urgent";
    }
    pushTimeline(order, {
      status: order.orderStatus,
      note: `Clinical Urgency set to ${clinicalUrgency}${order.urgencyNotes ? ` (${order.urgencyNotes})` : ""}`,
      user: req.user,
    });
    await order.save();
    broadcastEvent("order:updated", { orderId: order.orderId });
    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Patient / Clinic Monthly Consolidated GST Tax Statement
exports.getPatientMonthlyStatement = async (req, res) => {
  try {
    const phone = (req.query.phone || "").toString().trim();
    const month = (req.query.month || "").toString().trim(); // e.g. YYYY-MM
    if (!phone) {
      return res.status(400).json({ message: "Patient or clinic phone number is required" });
    }
    const digits = phone.replace(/\D/g, "");
    const safePattern = digits.length >= 6 ? digits.slice(-8) : phone.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const filter = {
      contact: { $regex: new RegExp(safePattern, "i") },
      orderStatus: { $ne: "Cancelled" },
    };
    if (/^\d{4}-\d{2}$/.test(month)) {
      const start = new Date(`${month}-01T00:00:00.000Z`);
      const end = new Date(start);
      end.setUTCMonth(end.getUTCMonth() + 1);
      filter.createdAt = { $gte: start, $lt: end };
    }

    const orders = await Order.find(filter)
      .select(
        "orderId customerName contact address city totalAmount subtotal gstAmount discountAmount walletUsed paymentMethod paymentStatus orderStatus requiresColdChain sealNumber prescriptionRef createdAt"
      )
      .sort({ createdAt: -1 });

    const totals = orders.reduce(
      (acc, o) => {
        acc.orderCount += 1;
        acc.subtotal += Number(o.subtotal ?? o.totalAmount ?? 0);
        acc.gstAmount += Number(o.gstAmount || 0);
        acc.discountAmount += Number(o.discountAmount || 0);
        acc.netTotal += Number(o.totalAmount || 0);
        if (o.requiresColdChain) acc.coldChainCount += 1;
        return acc;
      },
      { orderCount: 0, subtotal: 0, gstAmount: 0, discountAmount: 0, netTotal: 0, coldChainCount: 0 }
    );

    res.json({
      query: { phone, month: month || "ALL" },
      customerName: orders[0]?.customerName || "",
      totals,
      orders,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
