const crypto = require("crypto");
const mongoose = require("mongoose");
const Order = require("../models/Order");
const DeliveryRecord = require("../models/DeliveryRecord");
const ExpenseClaim = require("../models/ExpenseClaim");
const VaultEntry = require("../models/VaultEntry");
const HubSettings = require("../models/HubSettings");
const RiderBagTempLog = require("../models/RiderBagTempLog");
const CodDepositRequest = require("../models/CodDepositRequest");
const RiderFloatRequest = require("../models/RiderFloatRequest");
const StaffCredential = require("../models/StaffCredential");
const MedicalRental = require("../models/MedicalRental");
const RiderAdjustment = require("../models/RiderAdjustment");
const User = require("../models/User");
const Notification = require("../models/Notification");
const { broadcastEvent } = require("../utils/eventBus");
const { dispatchWebhooks } = require("../utils/webhookDispatcher");
const { recordAudit } = require("../middlewares/rateLimiter");

const isAuthorizedForOrder = (order, user) => {
  if (!user) return false;
  if (user.role === "admin") return true;
  return order.assignedDeliveryBoy?.toString() === user._id.toString();
};

const pushTimeline = (order, { status, note, user }) => {
  if (!Array.isArray(order.timeline)) order.timeline = [];
  order.timeline.push({
    status,
    note: note || "",
    actorName: user?.name || "Rider",
    actorRole: user?.role || "delivery",
    timestamp: new Date(),
  });
};

const verifyRazorpaySignature = ({ orderId, paymentId, signature }) => {
  const secret = process.env.RAZORPAY_SECRET;
  if (!secret || !orderId || !paymentId || !signature) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(signature.toString(), "utf8");
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
};

// 1. Verify Code
exports.verifyCode = async (req, res) => {
  try {
    const { orderId, verificationCode } = req.body;

    if (!orderId || !verificationCode?.toString().trim()) {
      return res
        .status(400)
        .json({ message: "Order ID and verification code are required" });
    }

    const order = await Order.findOne({ orderId });
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (!isAuthorizedForOrder(order, req.user)) {
      return res.status(403).json({ message: "Not authorized for this order" });
    }

    if (order.orderStatus === "Delivered" || order.orderStatus === "Cancelled") {
      return res
        .status(400)
        .json({ message: `Order is already ${order.orderStatus}` });
    }

    if (order.verificationCode.trim() !== verificationCode.toString().trim()) {
      return res.status(400).json({ message: "Invalid verification code" });
    }

    order.orderStatus = "Out for Delivery";
    order.failureReason = undefined;
    pushTimeline(order, {
      status: "Out for Delivery",
      note: "OTP verified with recipient",
      user: req.user,
    });
    await order.save();

    res.json({ message: "Code verified successfully", order });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 2. Complete Delivery + Payment + Optional POD/Signature + Razorpay HMAC check
exports.completeDelivery = async (req, res) => {
  try {
    const {
      orderId,
      paymentMethod,
      paymentId,
      razorpay_order_id,
      razorpay_signature,
      proofImageUrl,
      signatureData,
      complianceChecks,
      deliveryTempC,
      dropMode,
      deliveryGeo,
      sealVerifiedAtDelivery,
      splitPayment,
    } = req.body;

    if (!orderId) {
      return res.status(400).json({ message: "Order ID is required" });
    }

    const order = await Order.findOne({ orderId });
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (!isAuthorizedForOrder(order, req.user)) {
      return res.status(403).json({ message: "Not authorized for this order" });
    }

    if (order.orderStatus === "Delivered" || order.orderStatus === "Cancelled") {
      return res
        .status(400)
        .json({ message: `Order is already ${order.orderStatus}` });
    }

    if (razorpay_signature || razorpay_order_id) {
      const valid = verifyRazorpaySignature({
        orderId: razorpay_order_id,
        paymentId,
        signature: razorpay_signature,
      });
      if (!valid) {
        return res
          .status(400)
          .json({ message: "Invalid Razorpay payment signature" });
      }
    }

    const allowedMethods = ["COD", "ONLINE", "ONLINE-RazorPay", "B2B_CREDIT"];
    const resolvedMethod = allowedMethods.includes(paymentMethod)
      ? paymentMethod
      : order.paymentMethod || "COD";

    const now = new Date();
    order.paymentMethod = resolvedMethod;
    order.paymentStatus = "Paid";
    order.orderStatus = "Delivered";
    order.deliveredAt = now;
    order.failureReason = undefined;

    if (paymentId) {
      order.paymentId = paymentId;
    }
    if (proofImageUrl && typeof proofImageUrl === "string") {
      order.proofImageUrl = proofImageUrl;
    }
    if (signatureData && typeof signatureData === "string") {
      order.signatureData = signatureData;
    }
    if (complianceChecks && typeof complianceChecks === "object") {
      order.complianceChecks = {
        rxVerified: Boolean(complianceChecks.rxVerified),
        coldChainIntact: Boolean(complianceChecks.coldChainIntact),
        checkedAt: now,
      };
    }
    if (deliveryTempC !== undefined && deliveryTempC !== "" && !Number.isNaN(Number(deliveryTempC))) {
      const tempVal = Number(deliveryTempC);
      order.deliveryTempC = tempVal;
      if (order.requiresColdChain && (tempVal < 2 || tempVal > 8)) {
        order.tempExcursion = true;
      }
    }
    const validDropModes = ["Hand-to-Recipient", "Security Gate", "Pharmacy Reception", "Left at Door"];
    if (validDropModes.includes(dropMode)) {
      order.dropMode = dropMode;
    }
    if (deliveryGeo && typeof deliveryGeo === "object" && deliveryGeo.lat != null && deliveryGeo.lng != null) {
      order.deliveryGeo = {
        lat: Number(deliveryGeo.lat),
        lng: Number(deliveryGeo.lng),
        accuracyM: Number(deliveryGeo.accuracyM) || null,
        capturedAt: now,
      };
    }
    if (order.sealNumber && typeof sealVerifiedAtDelivery === "boolean") {
      order.sealVerifiedAtDelivery = sealVerifiedAtDelivery;
    }

    let recordedCodAmount = order.totalAmount;
    let splitNote = "";
    if (
      splitPayment &&
      typeof splitPayment === "object" &&
      (Number(splitPayment.cashAmount) > 0 || Number(splitPayment.upiAmount) > 0)
    ) {
      const cashAmt = Math.max(0, Number(splitPayment.cashAmount) || 0);
      const upiAmt = Math.max(0, Number(splitPayment.upiAmount) || 0);
      const upiRef = (splitPayment.upiRef || "").toString().trim();
      order.splitPayment = { cashAmount: cashAmt, upiAmount: upiAmt, upiRef };
      if (resolvedMethod === "COD" && cashAmt + upiAmt > 0) {
        recordedCodAmount = cashAmt;
        splitNote = ` [Split Cash ₹${cashAmt} + UPI ₹${upiAmt}${upiRef ? ` (${upiRef})` : ""}]`;
      }
    }

    pushTimeline(order, {
      status: "Delivered",
      note: `Completed via ${resolvedMethod}${splitNote}`,
      user: req.user,
    });

    await order.save();

    await DeliveryRecord.create({
      deliveryBoy: req.user._id,
      order: order._id,
      amount: recordedCodAmount,
      paymentMethod: resolvedMethod,
      date: now,
      settled: resolvedMethod !== "COD" || recordedCodAmount === 0,
      ...(resolvedMethod !== "COD" || recordedCodAmount === 0 ? { settledAt: now } : {}),
    });

    await Notification.create({
      recipientRole: "admin",
      title: `Order Delivered: ${order.orderId}`,
      message: `${req.user.name} completed ₹${order.totalAmount} (${resolvedMethod})`,
      link: "/admin/orders",
    });
    broadcastEvent("order:delivered", { orderId: order.orderId });
    dispatchWebhooks("order:delivered", {
      orderId: order.orderId,
      paymentMethod: resolvedMethod,
      totalAmount: order.totalAmount,
      dropMode: order.dropMode,
    });

    res.json({ message: "Order delivered successfully", order });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 3. Mark Delivery Failed Attempt
exports.markDeliveryFailed = async (req, res) => {
  try {
    const { orderId, reason } = req.body;
    if (!orderId || !reason?.toString().trim()) {
      return res
        .status(400)
        .json({ message: "Order ID and failure reason are required" });
    }

    const order = await Order.findOne({ orderId });
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (!isAuthorizedForOrder(order, req.user)) {
      return res.status(403).json({ message: "Not authorized for this order" });
    }

    if (order.orderStatus === "Delivered" || order.orderStatus === "Cancelled") {
      return res
        .status(400)
        .json({ message: `Order is already ${order.orderStatus}` });
    }

    order.orderStatus = "Failed Attempt";
    order.attemptCount = (order.attemptCount || 0) + 1;
    order.failureReason = reason.toString().trim();
    pushTimeline(order, {
      status: "Failed Attempt",
      note: `Attempt #${order.attemptCount}: ${order.failureReason}`,
      user: req.user,
    });
    await order.save();
    await Notification.create({
      recipientRole: "admin",
      title: `Failed Attempt: ${order.orderId}`,
      message: `${req.user.name} — ${order.failureReason}`,
      link: "/admin/orders",
    });
    broadcastEvent("order:updated", { orderId: order.orderId, status: "Failed Attempt" });

    res.json({ message: "Delivery attempt logged", order });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 4. Delivery Boy Report
exports.getMyDeliveryRecords = async (req, res) => {
  try {
    const records = await DeliveryRecord.find({
      deliveryBoy: req.user._id,
    })
      .populate("order")
      .sort({ createdAt: -1 });

    res.json(records);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 5. Admin Settlements & Rider COD + Commission + Expense Reconciliation
exports.getAllSettlements = async (req, res) => {
  try {
    const records = await DeliveryRecord.find()
      .populate("deliveryBoy", "name email isAvailable commissionPerDelivery urgentBonus")
      .populate("order", "orderId customerName totalAmount orderStatus paymentMethod priority")
      .sort({ createdAt: -1 });

    const approvedExpenses = await ExpenseClaim.find({ status: "Approved" }).select("rider amount");
    const expenseByRider = new Map();
    for (const ex of approvedExpenses) {
      const k = ex.rider?.toString();
      if (k) expenseByRider.set(k, (expenseByRider.get(k) || 0) + (ex.amount || 0));
    }

    const riderMap = new Map();

    for (const rec of records) {
      const riderId = rec.deliveryBoy?._id?.toString() || "unknown";
      const commRate = rec.deliveryBoy?.commissionPerDelivery ?? 30;
      const urgentRate = rec.deliveryBoy?.urgentBonus ?? 15;

      if (!riderMap.has(riderId)) {
        riderMap.set(riderId, {
          deliveryBoyId: riderId,
          name: rec.deliveryBoy?.name || "Unknown Rider",
          email: rec.deliveryBoy?.email || "",
          totalDeliveries: 0,
          codTotal: 0,
          codPending: 0,
          codSettled: 0,
          onlineTotal: 0,
          commissionEarned: 0,
          urgentBonuses: 0,
          approvedExpenses: expenseByRider.get(riderId) || 0,
          netPayable: 0,
        });
      }

      const summary = riderMap.get(riderId);
      const amount = Number(rec.amount) || 0;
      const isCod = (rec.paymentMethod || "").toUpperCase() === "COD";

      summary.totalDeliveries += 1;
      summary.commissionEarned += commRate;
      if (rec.order?.priority === "Urgent") {
        summary.urgentBonuses += urgentRate;
      }

      if (isCod) {
        summary.codTotal += amount;
        if (rec.settled) summary.codSettled += amount;
        else summary.codPending += amount;
      } else {
        summary.onlineTotal += amount;
      }

      summary.netPayable =
        summary.commissionEarned +
        summary.urgentBonuses +
        summary.approvedExpenses -
        summary.codPending;
    }

    const settings = await HubSettings.findOne({ key: "default" }).select("maxCodHoldLimit").lean();
    const maxCodHoldLimit = settings?.maxCodHoldLimit ?? 25000;

    const ridersList = Array.from(riderMap.values()).map((r) => ({
      ...r,
      overCodLimit: r.codPending > maxCodHoldLimit,
    }));

    res.json({
      records,
      riders: ridersList,
      maxCodHoldLimit,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Rider Own Earnings + Payout Summary
exports.getMyEarningsSummary = async (req, res) => {
  try {
    const rider = await User.findById(req.user._id).select("commissionPerDelivery urgentBonus");
    const records = await DeliveryRecord.find({ deliveryBoy: req.user._id }).populate(
      "order",
      "priority"
    );
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const [expenses, settings, todayDeposits, todayFloats] = await Promise.all([
      ExpenseClaim.find({ rider: req.user._id, status: "Approved" }).select("amount"),
      HubSettings.findOne({ key: "default" }).select("maxCodHoldLimit").lean(),
      CodDepositRequest.find({
        rider: req.user._id,
        createdAt: { $gte: startOfDay },
      }).lean(),
      RiderFloatRequest.find({
        rider: req.user._id,
        status: "Approved",
      }).lean(),
    ]);
    const maxCodHoldLimit = settings?.maxCodHoldLimit ?? 25000;

    const commRate = rider?.commissionPerDelivery ?? 30;
    const urgentRate = rider?.urgentBonus ?? 15;
    let commissionEarned = 0;
    let urgentBonuses = 0;
    let codPending = 0;
    let todayDeliveredCount = 0;
    let todayCodCollected = 0;

    for (const r of records) {
      commissionEarned += commRate;
      if (r.order?.priority === "Urgent") urgentBonuses += urgentRate;
      if ((r.paymentMethod || "").toUpperCase() === "COD" && !r.settled) {
        codPending += Number(r.amount) || 0;
      }
      if (r.date && new Date(r.date) >= startOfDay) {
        todayDeliveredCount += 1;
        if ((r.paymentMethod || "").toUpperCase() === "COD") {
          todayCodCollected += Number(r.amount) || 0;
        }
      }
    }

    const todayVerifiedDeposits = todayDeposits
      .filter((d) => d.status === "Verified")
      .reduce((s, d) => s + (Number(d.amount) || 0), 0);
    const todayPendingDeposits = todayDeposits
      .filter((d) => d.status === "Pending")
      .reduce((s, d) => s + (Number(d.amount) || 0), 0);
    const todayApprovedFloats = todayFloats.reduce((s, f) => s + (Number(f.amount) || 0), 0);
    const netHandoverDue = Math.max(0, codPending - todayVerifiedDeposits + todayApprovedFloats);

    const approvedExpenses = expenses.reduce((s, e) => s + (e.amount || 0), 0);
    res.json({
      totalDeliveries: records.length,
      commissionRate: commRate,
      urgentBonusRate: urgentRate,
      commissionEarned,
      urgentBonuses,
      approvedExpenses,
      codPending,
      maxCodHoldLimit,
      overCodLimit: codPending > maxCodHoldLimit,
      netPayable: commissionEarned + urgentBonuses + approvedExpenses - codPending,
      shiftHandover: {
        todayDeliveredCount,
        todayCodCollected,
        todayVerifiedDeposits,
        todayPendingDeposits,
        todayApprovedFloats,
        netHandoverDue,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 6. Settle a Single DeliveryRecord
exports.settleRecord = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid record ID" });
    }

    const record = await DeliveryRecord.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ message: "Delivery record not found" });
    }

    const refCode = `STL-${Math.floor(100000 + Math.random() * 900000)}`;
    record.settled = true;
    record.settledAt = new Date();
    record.settledBy = req.user._id;
    record.settlementRef = refCode;
    record.settlementNote = req.body?.note?.toString().trim() || "Cash deposited at hub";
    await record.save();

    res.json({ message: "COD record marked settled", settlementRef: refCode, record });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 7. Settle All Unsettled COD Records for a Rider
exports.settleAllForRider = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.deliveryBoyId)) {
      return res.status(400).json({ message: "Invalid deliveryBoyId" });
    }

    const batchRef = `STL-${Math.floor(100000 + Math.random() * 900000)}`;
    const result = await DeliveryRecord.updateMany(
      {
        deliveryBoy: req.params.deliveryBoyId,
        paymentMethod: "COD",
        settled: { $ne: true },
      },
      {
        $set: {
          settled: true,
          settledAt: new Date(),
          settledBy: req.user._id,
          settlementRef: batchRef,
          settlementNote: req.body?.note?.toString().trim() || "Batch COD settlement",
        },
      }
    );

    res.json({
      message: "All pending COD records settled for rider",
      settlementRef: batchRef,
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 8. Rider Fuel, Cold-Pack & Expense Claims
exports.createExpenseClaim = async (req, res) => {
  try {
    const { category, amount, description, receiptImageUrl } = req.body;
    const numericAmount = Number(amount);
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ message: "Valid expense amount (> 0) is required" });
    }

    const claim = await ExpenseClaim.create({
      rider: req.user._id,
      category: category || "Fuel",
      amount: numericAmount,
      description: description?.toString().trim() || "",
      receiptImageUrl: receiptImageUrl?.toString() || "",
    });

    res.status(201).json(claim);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getExpenseClaims = async (req, res) => {
  try {
    const filter = req.user.role === "admin" ? {} : { rider: req.user._id };
    const claims = await ExpenseClaim.find(filter)
      .populate("rider", "name email")
      .sort({ createdAt: -1 });
    res.json(claims);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.reviewExpenseClaim = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid claim ID" });
    }
    const status = req.body?.status;
    if (!["Approved", "Rejected"].includes(status)) {
      return res.status(400).json({ message: "Status must be Approved or Rejected" });
    }

    const claim = await ExpenseClaim.findByIdAndUpdate(
      req.params.id,
      {
        status,
        reviewedBy: req.user._id,
        reviewedAt: new Date(),
      },
      { new: true }
    ).populate("rider", "name email");

    if (!claim) return res.status(404).json({ message: "Expense claim not found" });

    await recordAudit({
      action: `EXPENSE_${status.toUpperCase()}`,
      req,
      target: claim.rider?.name || claim._id.toString(),
      details: `${claim.category} ₹${claim.amount}`,
    });

    if (claim.rider?._id) {
      await Notification.create({
        recipientUser: claim.rider._id,
        recipientRole: "delivery",
        title: `Expense ${status}: ₹${claim.amount}`,
        message: `${claim.category} claim was ${status.toLowerCase()}`,
        link: "/delivery/earnings",
      });
    }
    broadcastEvent("expense:reviewed", { claimId: claim._id, status });

    res.json({ message: `Expense claim ${status.toLowerCase()}`, claim });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Rider SLA Leaderboard & Compliance Badges
exports.getRiderLeaderboard = async (req, res) => {
  try {
    const [riders, orders] = await Promise.all([
      User.find({ role: "delivery" }).select("name email vehicleType serviceZone").lean(),
      Order.find({ assignedDeliveryBoy: { $ne: null } })
        .select("assignedDeliveryBoy orderStatus deliveredAt promisedBy requiresColdChain tempExcursion customerRating attemptCount")
        .lean(),
    ]);

    const statsMap = new Map();
    for (const r of riders) {
      statsMap.set(r._id.toString(), {
        riderId: r._id.toString(),
        name: r.name,
        email: r.email,
        vehicleType: r.vehicleType || "Bike",
        serviceZone: r.serviceZone || "All",
        deliveredCount: 0,
        slaEligible: 0,
        slaOnTime: 0,
        coldCount: 0,
        coldClean: 0,
        ratingSum: 0,
        ratingCount: 0,
        failedCount: 0,
      });
    }

    for (const o of orders) {
      const id = o.assignedDeliveryBoy?.toString();
      const s = statsMap.get(id);
      if (!s) continue;

      if (o.orderStatus === "Failed Attempt" || (o.attemptCount || 0) > 0) {
        s.failedCount += 1;
      }
      if (o.orderStatus === "Delivered") {
        s.deliveredCount += 1;
        if (o.promisedBy) {
          s.slaEligible += 1;
          if (o.deliveredAt && new Date(o.deliveredAt) <= new Date(o.promisedBy)) {
            s.slaOnTime += 1;
          }
        }
        if (o.requiresColdChain) {
          s.coldCount += 1;
          if (!o.tempExcursion) s.coldClean += 1;
        }
        if (o.customerRating?.score) {
          s.ratingSum += Number(o.customerRating.score);
          s.ratingCount += 1;
        }
      }
    }

    const leaderboard = Array.from(statsMap.values())
      .map((s) => {
        const slaOnTimePct = s.slaEligible ? Math.round((s.slaOnTime / s.slaEligible) * 100) : 100;
        const coldChainCleanPct = s.coldCount ? Math.round((s.coldClean / s.coldCount) * 100) : 100;
        const avgRating = s.ratingCount ? Number((s.ratingSum / s.ratingCount).toFixed(1)) : 5.0;
        let badgeTier = "Standard Partner";
        if (s.deliveredCount >= 5 && slaOnTimePct >= 90 && coldChainCleanPct >= 95) {
          badgeTier = "Platinum Courier";
        } else if (s.deliveredCount >= 2 && coldChainCleanPct === 100) {
          badgeTier = "Cold-Chain Guardian";
        } else if (slaOnTimePct >= 85 && s.deliveredCount >= 1) {
          badgeTier = "Reliable Partner";
        }
        return {
          ...s,
          slaOnTimePct,
          coldChainCleanPct,
          avgRating,
          badgeTier,
        };
      })
      .sort((a, b) => b.deliveredCount - a.deliveredCount || b.slaOnTimePct - a.slaOnTimePct);

    res.json(leaderboard);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Hub Counter Cash Vault & Petty-Cash Drawer
exports.getVaultEntries = async (req, res) => {
  try {
    const [entries, settledCodAgg] = await Promise.all([
      VaultEntry.find().sort({ createdAt: -1 }).limit(50),
      DeliveryRecord.aggregate([
        { $match: { paymentMethod: "COD", settled: true } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
    ]);

    let drawerBalance = 0;
    for (const e of entries) {
      if (e.type === "Opening Float" || e.type === "COD Deposit In") {
        drawerBalance += Number(e.amount) || 0;
      } else {
        drawerBalance -= Number(e.amount) || 0;
      }
    }

    res.json({
      entries,
      drawerBalance: Math.round(drawerBalance * 100) / 100,
      totalCodSettled: settledCodAgg[0]?.total || 0,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createVaultEntry = async (req, res) => {
  try {
    const { type, amount, reference, note } = req.body;
    const validTypes = ["Opening Float", "Bank Deposit", "Rider Change Issue", "Petty Cash Out", "COD Deposit In"];
    if (!validTypes.includes(type)) {
      return res.status(400).json({ message: "Valid vault entry type is required" });
    }
    const amt = Number(amount);
    if (Number.isNaN(amt) || amt <= 0) {
      return res.status(400).json({ message: "Valid positive amount is required" });
    }
    const entry = await VaultEntry.create({
      type,
      amount: amt,
      reference: reference?.toString().trim() || "",
      note: note?.toString().trim() || "",
      recordedBy: req.user?.name || "Admin",
    });
    await recordAudit({
      action: `VAULT_${type.toUpperCase().replace(/\s+/g, "_")}`,
      req,
      target: entry.reference || type,
      details: `₹${amt} ${entry.note}`,
    });
    res.status(201).json(entry);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Rider Arriving Soon (~5m) Live ETA Notification
exports.notifyArrival = async (req, res) => {
  try {
    const { orderId } = req.body || {};
    if (!orderId) return res.status(400).json({ message: "Order ID is required" });
    const order = await Order.findOne({ orderId });
    if (!order) return res.status(404).json({ message: "Order not found" });
    if (!isAuthorizedForOrder(order, req.user)) {
      return res.status(403).json({ message: "Not authorized for this order" });
    }

    pushTimeline(order, {
      status: order.orderStatus,
      note: "Rider is arriving within ~5 minutes",
      user: req.user,
    });
    await order.save();
    broadcastEvent("order:updated", { orderId: order.orderId });
    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Rider Field Emergency Float & Cash Advance Requests
exports.getFloatRequests = async (req, res) => {
  try {
    const filter = req.user.role === "admin" ? {} : { rider: req.user._id };
    const list = await RiderFloatRequest.find(filter)
      .populate("rider", "name phone email")
      .sort({ createdAt: -1 });
    res.json(list);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createFloatRequest = async (req, res) => {
  try {
    const { amount, purpose, notes } = req.body || {};
    const num = Number(amount);
    if (!num || num <= 0) {
      return res.status(400).json({ message: "Valid advance float amount is required" });
    }
    const validPurposes = ["Emergency Fuel", "Change Cash Float", "Toll / Parking", "Tyre Puncture"];
    const doc = await RiderFloatRequest.create({
      rider: req.user._id,
      amount: num,
      purpose: validPurposes.includes(purpose) ? purpose : "Emergency Fuel",
      notes: (notes || "").toString().trim(),
      status: "Pending",
    });

    await Notification.create({
      recipientRole: "admin",
      title: `Field Float Request: ₹${num}`,
      message: `${req.user.name || "Rider"} requested ₹${num} (${doc.purpose})`,
      link: "/admin/settlements",
    });
    res.status(201).json(doc);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.resolveFloatRequest = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid float request ID" });
    }
    const { status } = req.body || {};
    if (!["Approved", "Recovered", "Rejected"].includes(status)) {
      return res.status(400).json({ message: "Invalid float status" });
    }
    const doc = await RiderFloatRequest.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Float request not found" });

    doc.status = status;
    doc.approvedBy = req.user?.name || "Admin";
    if (status === "Recovered") doc.recoveredAt = new Date();
    await doc.save();

    res.json(doc);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Batch 14 Feature 1: Rider Pre-Delivery Customer Contact Outcome Logger
exports.logContactAttempt = async (req, res) => {
  try {
    const validOutcomes = ["Answered", "No Reply", "Gate Drop Requested"];
    const { orderId, outcome, note } = req.body || {};
    if (!orderId || !validOutcomes.includes(outcome)) {
      return res.status(400).json({ message: "Order ID and valid contact outcome are required" });
    }
    const order = await Order.findOne({ orderId });
    if (!order) return res.status(404).json({ message: "Order not found" });
    if (!isAuthorizedForOrder(order, req.user)) {
      return res.status(403).json({ message: "Not authorized for this order" });
    }

    const cleanNote = (note || "").toString().trim();
    order.contactOutcome = { status: outcome, note: cleanNote, timestamp: new Date() };
    pushTimeline(order, {
      status: order.orderStatus,
      note: `Contact Attempt (${outcome})${cleanNote ? `: ${cleanNote}` : ""}`,
      user: req.user,
    });
    await order.save();
    broadcastEvent("order:updated", { orderId: order.orderId });
    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Batch 14 Feature 4: Hub Parcel Scan Intake (Assigned -> Out for Delivery)
exports.pickupScanOrder = async (req, res) => {
  try {
    const code = (req.body?.code || req.body?.orderId || "").toString().trim();
    if (!code) {
      return res.status(400).json({ message: "Order ID or security seal code is required" });
    }

    const order = await Order.findOne({
      assignedDeliveryBoy: req.user._id,
      $or: [{ orderId: code }, { sealNumber: code.toUpperCase() }],
    });
    if (!order) {
      return res.status(404).json({ message: "No assigned parcel found matching that code" });
    }
    if (order.orderStatus === "Delivered" || order.orderStatus === "Cancelled") {
      return res.status(400).json({ message: `Order is already ${order.orderStatus}` });
    }

    order.orderStatus = "Out for Delivery";
    pushTimeline(order, {
      status: "Out for Delivery",
      note: "Rider scanned & picked up parcel at Hub Dispatch Desk",
      user: req.user,
    });
    await order.save();
    broadcastEvent("order:updated", { orderId: order.orderId });
    res.json({ message: `${order.orderId} marked Out for Delivery`, order });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Batch 14 Feature 3: Rider Personal Performance & SLA Insights
exports.getMyPerformance = async (req, res) => {
  try {
    const myOrders = await Order.find({ assignedDeliveryBoy: req.user._id }).lean();
    const delivered = myOrders.filter((o) => o.orderStatus === "Delivered");
    const failed = myOrders.filter((o) => o.orderStatus === "Failed Attempt");

    let slaEvaluated = 0;
    let slaOnTime = 0;
    let coldEvaluated = 0;
    let coldClean = 0;
    let ratingSum = 0;
    let ratingCount = 0;
    const recentFeedback = [];

    for (const o of delivered) {
      if (o.promisedBy && o.deliveredAt) {
        slaEvaluated += 1;
        if (new Date(o.deliveredAt) <= new Date(o.promisedBy)) slaOnTime += 1;
      }
      if (o.requiresColdChain) {
        coldEvaluated += 1;
        if (!o.tempExcursion) coldClean += 1;
      }
      if (o.customerRating?.score) {
        ratingSum += Number(o.customerRating.score);
        ratingCount += 1;
        if (recentFeedback.length < 8) {
          recentFeedback.push({
            orderId: o.orderId,
            score: o.customerRating.score,
            feedback: o.customerRating.feedback || "",
            ratedAt: o.customerRating.ratedAt || o.deliveredAt,
          });
        }
      }
    }

    res.json({
      totalAssigned: myOrders.length,
      deliveredCount: delivered.length,
      failedCount: failed.length,
      slaOnTimePct: slaEvaluated > 0 ? Math.round((slaOnTime / slaEvaluated) * 100) : 100,
      coldChainCompliancePct: coldEvaluated > 0 ? Math.round((coldClean / coldEvaluated) * 100) : 100,
      avgRating: ratingCount > 0 ? Number((ratingSum / ratingCount).toFixed(2)) : null,
      ratingCount,
      recentFeedback,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Batch 14 Feature 6: Rider Own Document & Compliance Vault
exports.getMyCredentials = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select("name phone licenseNumber licenseExpiry insuranceExpiry backgroundVerified safetyScore kycVerified")
      .lean();
    const escapedName = (user?.name || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const certs = escapedName
      ? await StaffCredential.find({ staffName: { $regex: new RegExp(`^${escapedName}$`, "i") } })
          .sort({ expiryDate: 1 })
          .lean()
      : [];
    res.json({ profile: user, certificates: certs });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Batch 14 Feature 8: Assigned Medical Rental Pickups Queue
exports.getMyRentals = async (req, res) => {
  try {
    const riderName = (req.user?.name || "").trim();
    const list = await MedicalRental.find({
      status: { $in: ["Active", "Overdue"] },
      ...(riderName ? { assignedRider: { $regex: new RegExp(riderName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") } } : {}),
    })
      .sort({ dueReturnAt: 1 })
      .lean();
    res.json(list);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.pickupMyRental = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid rental ID" });
    }
    const doc = await MedicalRental.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Rental record not found" });

    doc.status = "Returned";
    doc.returnedAt = new Date();
    doc.conditionOnReturn =
      (req.body?.conditionOnReturn || `Picked up by ${req.user?.name || "Rider"}`).toString().trim();
    await doc.save();

    res.json(doc);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Batch 14 Feature 9: Live Shift Dispatch Briefing Counts
exports.getRiderBriefing = async (req, res) => {
  try {
    const activeOrders = await Order.find({
      assignedDeliveryBoy: req.user._id,
      orderStatus: { $in: ["Assigned", "Out for Delivery"] },
    }).lean();

    const coldChainCount = activeOrders.filter((o) => o.requiresColdChain).length;
    const urgentClinicalCount = activeOrders.filter(
      (o) => o.priority === "Urgent" || (o.clinicalUrgency && o.clinicalUrgency !== "Routine")
    ).length;
    const sealedCount = activeOrders.filter((o) => Boolean(o.sealNumber)).length;

    res.json({
      activeStopCount: activeOrders.length,
      coldChainCount,
      urgentClinicalCount,
      sealedCount,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Rider Insulated Box Cold-Chain Temp Log
exports.getMyBagTempLogs = async (req, res) => {
  try {
    const filter = req.user.role === "admin" ? {} : { rider: req.user._id };
    const logs = await RiderBagTempLog.find(filter).sort({ createdAt: -1 }).limit(50);
    res.json(logs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.logBagTemp = async (req, res) => {
  try {
    const { tempC, orderId, note } = req.body || {};
    const tempVal = Number(tempC);
    if (tempC === undefined || tempC === "" || Number.isNaN(tempVal)) {
      return res.status(400).json({ message: "Valid numeric carrier temperature (°C) required" });
    }
    const excursion = tempVal < 2 || tempVal > 8;
    const log = await RiderBagTempLog.create({
      rider: req.user._id,
      riderName: req.user.name || "Rider",
      tempC: tempVal,
      excursion,
      orderId: (orderId || "").toString().trim(),
      note: (note || "").toString().trim(),
    });
    if (excursion) {
      await Notification.create({
        recipientRole: "admin",
        title: `Rider Box Thermal Alert (${tempVal}°C)`,
        message: `${log.riderName} logged out-of-range carrier temp ${tempVal}°C`,
        link: "/admin/orders",
      });
    }
    res.status(201).json(log);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Rider COD Cash Handover Deposit Requests
exports.getCodDeposits = async (req, res) => {
  try {
    const filter = req.user.role === "admin" ? {} : { rider: req.user._id };
    const list = await CodDepositRequest.find(filter).sort({ createdAt: -1 }).limit(50);
    res.json(list);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createCodDeposit = async (req, res) => {
  try {
    const { amount, method, reference } = req.body || {};
    const amt = Number(amount);
    if (Number.isNaN(amt) || amt <= 0) {
      return res.status(400).json({ message: "Valid deposit amount (> 0) required" });
    }
    const depositCode = `DEP-${Math.floor(100000 + Math.random() * 900000)}`;
    const validMethod = method === "UPI Bank Deposit" ? "UPI Bank Deposit" : "Hub Cash Counter";
    const doc = await CodDepositRequest.create({
      depositCode,
      rider: req.user._id,
      riderName: req.user.name || "Rider",
      amount: amt,
      method: validMethod,
      reference: (reference || "").toString().trim(),
      status: "Pending",
    });
    await Notification.create({
      recipientRole: "admin",
      title: `COD Deposit Request (${depositCode})`,
      message: `${doc.riderName} submitted ₹${amt} via ${validMethod}`,
      link: "/admin/settlements",
    });
    res.status(201).json(doc);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.verifyCodDeposit = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid deposit ID" });
    }
    const doc = await CodDepositRequest.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Deposit request not found" });
    doc.status = "Verified";
    doc.verifiedBy = req.user?.name || "Admin";
    doc.verifiedAt = new Date();
    await doc.save();

    await recordAudit({
      action: "COD_DEPOSIT_VERIFIED",
      req,
      target: doc.depositCode,
      details: `${doc.riderName} — ₹${doc.amount}`,
    });
    res.json(doc);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Batch 14 Feature 1: Rider Pre-Delivery Customer Contact Outcome Logger
exports.logContactAttempt = async (req, res) => {
  try {
    const validOutcomes = ["Answered", "No Reply", "Gate Drop Requested"];
    const { orderId, outcome, note } = req.body || {};
    if (!orderId || !validOutcomes.includes(outcome)) {
      return res.status(400).json({ message: "Order ID and valid contact outcome are required" });
    }
    const order = await Order.findOne({ orderId });
    if (!order) return res.status(404).json({ message: "Order not found" });
    if (!isAuthorizedForOrder(order, req.user)) {
      return res.status(403).json({ message: "Not authorized for this order" });
    }

    const cleanNote = (note || "").toString().trim();
    order.contactOutcome = { status: outcome, note: cleanNote, timestamp: new Date() };
    pushTimeline(order, {
      status: order.orderStatus,
      note: `Contact Attempt (${outcome})${cleanNote ? `: ${cleanNote}` : ""}`,
      user: req.user,
    });
    await order.save();
    broadcastEvent("order:updated", { orderId: order.orderId });
    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Batch 14 Feature 4: Hub Parcel Scan Intake (Assigned -> Out for Delivery)
exports.pickupScanOrder = async (req, res) => {
  try {
    const code = (req.body?.code || req.body?.orderId || "").toString().trim();
    if (!code) {
      return res.status(400).json({ message: "Order ID or security seal code is required" });
    }

    const order = await Order.findOne({
      assignedDeliveryBoy: req.user._id,
      $or: [{ orderId: code }, { sealNumber: code.toUpperCase() }],
    });
    if (!order) {
      return res.status(404).json({ message: "No assigned parcel found matching that code" });
    }
    if (order.orderStatus === "Delivered" || order.orderStatus === "Cancelled") {
      return res.status(400).json({ message: `Order is already ${order.orderStatus}` });
    }

    order.orderStatus = "Out for Delivery";
    pushTimeline(order, {
      status: "Out for Delivery",
      note: "Rider scanned & picked up parcel at Hub Dispatch Desk",
      user: req.user,
    });
    await order.save();
    broadcastEvent("order:updated", { orderId: order.orderId });
    res.json({ message: `${order.orderId} marked Out for Delivery`, order });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Batch 14 Feature 3: Rider Personal Performance & SLA Insights
exports.getMyPerformance = async (req, res) => {
  try {
    const myOrders = await Order.find({ assignedDeliveryBoy: req.user._id }).lean();
    const delivered = myOrders.filter((o) => o.orderStatus === "Delivered");
    const failed = myOrders.filter((o) => o.orderStatus === "Failed Attempt");

    let slaEvaluated = 0;
    let slaOnTime = 0;
    let coldEvaluated = 0;
    let coldClean = 0;
    let ratingSum = 0;
    let ratingCount = 0;
    const recentFeedback = [];

    for (const o of delivered) {
      if (o.promisedBy && o.deliveredAt) {
        slaEvaluated += 1;
        if (new Date(o.deliveredAt) <= new Date(o.promisedBy)) slaOnTime += 1;
      }
      if (o.requiresColdChain) {
        coldEvaluated += 1;
        if (!o.tempExcursion) coldClean += 1;
      }
      if (o.customerRating?.score) {
        ratingSum += Number(o.customerRating.score);
        ratingCount += 1;
        if (recentFeedback.length < 8) {
          recentFeedback.push({
            orderId: o.orderId,
            score: o.customerRating.score,
            feedback: o.customerRating.feedback || "",
            ratedAt: o.customerRating.ratedAt || o.deliveredAt,
          });
        }
      }
    }

    res.json({
      totalAssigned: myOrders.length,
      deliveredCount: delivered.length,
      failedCount: failed.length,
      slaOnTimePct: slaEvaluated > 0 ? Math.round((slaOnTime / slaEvaluated) * 100) : 100,
      coldChainCompliancePct: coldEvaluated > 0 ? Math.round((coldClean / coldEvaluated) * 100) : 100,
      avgRating: ratingCount > 0 ? Number((ratingSum / ratingCount).toFixed(2)) : null,
      ratingCount,
      recentFeedback,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Batch 14 Feature 6: Rider Own Document & Compliance Vault
exports.getMyCredentials = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select("name phone licenseNumber licenseExpiry insuranceExpiry backgroundVerified safetyScore kycVerified")
      .lean();
    const escapedName = (user?.name || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const certs = escapedName
      ? await StaffCredential.find({ staffName: { $regex: new RegExp(`^${escapedName}$`, "i") } })
          .sort({ expiryDate: 1 })
          .lean()
      : [];
    res.json({ profile: user, certificates: certs });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Batch 14 Feature 8: Assigned Medical Rental Pickups Queue
exports.getMyRentals = async (req, res) => {
  try {
    const riderName = (req.user?.name || "").trim();
    const list = await MedicalRental.find({
      status: { $in: ["Active", "Overdue"] },
      ...(riderName ? { assignedRider: { $regex: new RegExp(riderName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") } } : {}),
    })
      .sort({ dueReturnAt: 1 })
      .lean();
    res.json(list);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.pickupMyRental = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid rental ID" });
    }
    const doc = await MedicalRental.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Rental record not found" });

    doc.status = "Returned";
    doc.returnedAt = new Date();
    doc.conditionOnReturn =
      (req.body?.conditionOnReturn || `Picked up by ${req.user?.name || "Rider"}`).toString().trim();
    await doc.save();

    res.json(doc);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Batch 14 Feature 9: Live Shift Dispatch Briefing Counts
exports.getRiderBriefing = async (req, res) => {
  try {
    const activeOrders = await Order.find({
      assignedDeliveryBoy: req.user._id,
      orderStatus: { $in: ["Assigned", "Out for Delivery"] },
    }).lean();

    const coldChainCount = activeOrders.filter((o) => o.requiresColdChain).length;
    const urgentClinicalCount = activeOrders.filter(
      (o) => o.priority === "Urgent" || (o.clinicalUrgency && o.clinicalUrgency !== "Routine")
    ).length;
    const sealedCount = activeOrders.filter((o) => Boolean(o.sealNumber)).length;

    res.json({
      activeStopCount: activeOrders.length,
      coldChainCount,
      urgentClinicalCount,
      sealedCount,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Rider Return-to-Origin (RTO) Hub Counter Handover
exports.rtoHandover = async (req, res) => {
  try {
    const { orderId, clerkName } = req.body || {};
    if (!orderId) return res.status(400).json({ message: "Order ID is required" });
    const order = await Order.findOne({ orderId });
    if (!order) return res.status(404).json({ message: "Order not found" });
    if (!isAuthorizedForOrder(order, req.user)) {
      return res.status(403).json({ message: "Not authorized for this order" });
    }

    order.rtoReturnedAt = new Date();
    order.rtoClerkName = (clerkName || "Hub Return Desk").toString().trim();
    pushTimeline(order, {
      status: order.orderStatus,
      note: `Undelivered parcel handed back at Hub RTO Desk (${order.rtoClerkName})`,
      user: req.user,
    });
    await order.save();
    broadcastEvent("order:updated", { orderId: order.orderId });
    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Rider Field Emergency Float & Cash Advance Requests
exports.getFloatRequests = async (req, res) => {
  try {
    const filter = req.user.role === "admin" ? {} : { rider: req.user._id };
    const list = await RiderFloatRequest.find(filter)
      .populate("rider", "name phone email")
      .sort({ createdAt: -1 });
    res.json(list);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createFloatRequest = async (req, res) => {
  try {
    const { amount, purpose, notes } = req.body || {};
    const num = Number(amount);
    if (!num || num <= 0) {
      return res.status(400).json({ message: "Valid advance float amount is required" });
    }
    const validPurposes = ["Emergency Fuel", "Change Cash Float", "Toll / Parking", "Tyre Puncture"];
    const doc = await RiderFloatRequest.create({
      rider: req.user._id,
      amount: num,
      purpose: validPurposes.includes(purpose) ? purpose : "Emergency Fuel",
      notes: (notes || "").toString().trim(),
      status: "Pending",
    });

    await Notification.create({
      recipientRole: "admin",
      title: `Field Float Request: ₹${num}`,
      message: `${req.user.name || "Rider"} requested ₹${num} (${doc.purpose})`,
      link: "/admin/settlements",
    });
    res.status(201).json(doc);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.resolveFloatRequest = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid float request ID" });
    }
    const { status } = req.body || {};
    if (!["Approved", "Recovered", "Rejected"].includes(status)) {
      return res.status(400).json({ message: "Invalid float status" });
    }
    const doc = await RiderFloatRequest.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Float request not found" });

    doc.status = status;
    doc.approvedBy = req.user?.name || "Admin";
    if (status === "Recovered") doc.recoveredAt = new Date();
    await doc.save();

    res.json(doc);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Batch 14 Feature 1: Rider Pre-Delivery Customer Contact Outcome Logger
exports.logContactAttempt = async (req, res) => {
  try {
    const validOutcomes = ["Answered", "No Reply", "Gate Drop Requested"];
    const { orderId, outcome, note } = req.body || {};
    if (!orderId || !validOutcomes.includes(outcome)) {
      return res.status(400).json({ message: "Order ID and valid contact outcome are required" });
    }
    const order = await Order.findOne({ orderId });
    if (!order) return res.status(404).json({ message: "Order not found" });
    if (!isAuthorizedForOrder(order, req.user)) {
      return res.status(403).json({ message: "Not authorized for this order" });
    }

    const cleanNote = (note || "").toString().trim();
    order.contactOutcome = { status: outcome, note: cleanNote, timestamp: new Date() };
    pushTimeline(order, {
      status: order.orderStatus,
      note: `Contact Attempt (${outcome})${cleanNote ? `: ${cleanNote}` : ""}`,
      user: req.user,
    });
    await order.save();
    broadcastEvent("order:updated", { orderId: order.orderId });
    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Batch 14 Feature 4: Hub Parcel Scan Intake (Assigned -> Out for Delivery)
exports.pickupScanOrder = async (req, res) => {
  try {
    const code = (req.body?.code || req.body?.orderId || "").toString().trim();
    if (!code) {
      return res.status(400).json({ message: "Order ID or security seal code is required" });
    }

    const order = await Order.findOne({
      assignedDeliveryBoy: req.user._id,
      $or: [{ orderId: code }, { sealNumber: code.toUpperCase() }],
    });
    if (!order) {
      return res.status(404).json({ message: "No assigned parcel found matching that code" });
    }
    if (order.orderStatus === "Delivered" || order.orderStatus === "Cancelled") {
      return res.status(400).json({ message: `Order is already ${order.orderStatus}` });
    }

    order.orderStatus = "Out for Delivery";
    pushTimeline(order, {
      status: "Out for Delivery",
      note: "Rider scanned & picked up parcel at Hub Dispatch Desk",
      user: req.user,
    });
    await order.save();
    broadcastEvent("order:updated", { orderId: order.orderId });
    res.json({ message: `${order.orderId} marked Out for Delivery`, order });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Batch 14 Feature 3: Rider Personal Performance & SLA Insights
exports.getMyPerformance = async (req, res) => {
  try {
    const myOrders = await Order.find({ assignedDeliveryBoy: req.user._id }).lean();
    const delivered = myOrders.filter((o) => o.orderStatus === "Delivered");
    const failed = myOrders.filter((o) => o.orderStatus === "Failed Attempt");

    let slaEvaluated = 0;
    let slaOnTime = 0;
    let coldEvaluated = 0;
    let coldClean = 0;
    let ratingSum = 0;
    let ratingCount = 0;
    const recentFeedback = [];

    for (const o of delivered) {
      if (o.promisedBy && o.deliveredAt) {
        slaEvaluated += 1;
        if (new Date(o.deliveredAt) <= new Date(o.promisedBy)) slaOnTime += 1;
      }
      if (o.requiresColdChain) {
        coldEvaluated += 1;
        if (!o.tempExcursion) coldClean += 1;
      }
      if (o.customerRating?.score) {
        ratingSum += Number(o.customerRating.score);
        ratingCount += 1;
        if (recentFeedback.length < 8) {
          recentFeedback.push({
            orderId: o.orderId,
            score: o.customerRating.score,
            feedback: o.customerRating.feedback || "",
            ratedAt: o.customerRating.ratedAt || o.deliveredAt,
          });
        }
      }
    }

    res.json({
      totalAssigned: myOrders.length,
      deliveredCount: delivered.length,
      failedCount: failed.length,
      slaOnTimePct: slaEvaluated > 0 ? Math.round((slaOnTime / slaEvaluated) * 100) : 100,
      coldChainCompliancePct: coldEvaluated > 0 ? Math.round((coldClean / coldEvaluated) * 100) : 100,
      avgRating: ratingCount > 0 ? Number((ratingSum / ratingCount).toFixed(2)) : null,
      ratingCount,
      recentFeedback,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Batch 14 Feature 6: Rider Own Document & Compliance Vault
exports.getMyCredentials = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select("name phone licenseNumber licenseExpiry insuranceExpiry backgroundVerified safetyScore kycVerified")
      .lean();
    const escapedName = (user?.name || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const certs = escapedName
      ? await StaffCredential.find({ staffName: { $regex: new RegExp(`^${escapedName}$`, "i") } })
          .sort({ expiryDate: 1 })
          .lean()
      : [];
    res.json({ profile: user, certificates: certs });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Batch 14 Feature 8: Assigned Medical Rental Pickups Queue
exports.getMyRentals = async (req, res) => {
  try {
    const riderName = (req.user?.name || "").trim();
    const list = await MedicalRental.find({
      status: { $in: ["Active", "Overdue"] },
      ...(riderName ? { assignedRider: { $regex: new RegExp(riderName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") } } : {}),
    })
      .sort({ dueReturnAt: 1 })
      .lean();
    res.json(list);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.pickupMyRental = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid rental ID" });
    }
    const doc = await MedicalRental.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Rental record not found" });

    doc.status = "Returned";
    doc.returnedAt = new Date();
    doc.conditionOnReturn =
      (req.body?.conditionOnReturn || `Picked up by ${req.user?.name || "Rider"}`).toString().trim();
    await doc.save();

    res.json(doc);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Batch 14 Feature 9: Live Shift Dispatch Briefing Counts
exports.getRiderBriefing = async (req, res) => {
  try {
    const activeOrders = await Order.find({
      assignedDeliveryBoy: req.user._id,
      orderStatus: { $in: ["Assigned", "Out for Delivery"] },
    }).lean();

    const coldChainCount = activeOrders.filter((o) => o.requiresColdChain).length;
    const urgentClinicalCount = activeOrders.filter(
      (o) => o.priority === "Urgent" || (o.clinicalUrgency && o.clinicalUrgency !== "Routine")
    ).length;
    const sealedCount = activeOrders.filter((o) => Boolean(o.sealNumber)).length;

    res.json({
      activeStopCount: activeOrders.length,
      coldChainCount,
      urgentClinicalCount,
      sealedCount,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Top 5 Delivery Feature 1: Multi-Parcel Batch Hub Scan Intake (Assigned -> Out for Delivery)
exports.pickupScanBatch = async (req, res) => {
  try {
    const rawCodes = Array.isArray(req.body?.codes) ? req.body.codes : [];
    const cleanCodes = Array.from(
      new Set(
        rawCodes
          .map((c) => (c || "").toString().trim())
          .filter(Boolean)
          .slice(0, 50)
      )
    );
    if (cleanCodes.length === 0) {
      return res.status(400).json({ message: "At least one Order ID or seal code is required" });
    }

    const upperCodes = cleanCodes.map((c) => c.toUpperCase());
    const matchingOrders = await Order.find({
      assignedDeliveryBoy: req.user._id,
      $or: [{ orderId: { $in: cleanCodes } }, { sealNumber: { $in: upperCodes } }],
    });

    const updatedOrderIds = [];
    const skipped = [];

    for (const order of matchingOrders) {
      if (order.orderStatus === "Delivered" || order.orderStatus === "Cancelled") {
        skipped.push({ orderId: order.orderId, reason: `Already ${order.orderStatus}` });
        continue;
      }
      if (order.orderStatus === "Out for Delivery") {
        skipped.push({ orderId: order.orderId, reason: "Already Out for Delivery" });
        continue;
      }
      order.orderStatus = "Out for Delivery";
      pushTimeline(order, {
        status: "Out for Delivery",
        note: "Rider batch-scanned parcel at Hub Dispatch Desk",
        user: req.user,
      });
      await order.save();
      updatedOrderIds.push(order.orderId);
      broadcastEvent("order:updated", { orderId: order.orderId });
    }

    res.json({
      message: `Dispatched ${updatedOrderIds.length} parcel(s) Out for Delivery`,
      updatedCount: updatedOrderIds.length,
      updatedOrderIds,
      skipped,
      notFoundCount: Math.max(0, cleanCodes.length - matchingOrders.length),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Top 5 Delivery Feature 2: Rider Bonuses, Incentives & Ledger Adjustments View
exports.getMyAdjustments = async (req, res) => {
  try {
    const items = await RiderAdjustment.find({ rider: req.user._id })
      .sort({ createdAt: -1 })
      .lean();

    let bonusTotal = 0;
    let deductionTotal = 0;
    for (const item of items) {
      const amt = Number(item.amount) || 0;
      if (item.type === "SLA Penalty" || item.type === "Damage Recovery") {
        deductionTotal += amt;
      } else {
        bonusTotal += amt;
      }
    }

    res.json({
      items,
      bonusTotal: Math.round(bonusTotal * 100) / 100,
      deductionTotal: Math.round(deductionTotal * 100) / 100,
      netAdjustment: Math.round((bonusTotal - deductionTotal) * 100) / 100,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Top 5 Delivery Feature 5: 1-Tap Live Traffic / Field Delay ETA Broadcast
exports.reportDeliveryDelay = async (req, res) => {
  try {
    const { orderId, delayMinutes, reason } = req.body || {};
    if (!orderId) return res.status(400).json({ message: "Order ID is required" });
    const mins = Math.min(180, Math.max(5, Number(delayMinutes) || 15));
    const cleanReason = (reason || "Traffic / Route Delay").toString().trim();

    const order = await Order.findOne({ orderId });
    if (!order) return res.status(404).json({ message: "Order not found" });
    if (!isAuthorizedForOrder(order, req.user)) {
      return res.status(403).json({ message: "Not authorized for this order" });
    }
    if (order.orderStatus === "Delivered" || order.orderStatus === "Cancelled") {
      return res.status(400).json({ message: `Order is already ${order.orderStatus}` });
    }

    if (order.promisedBy) {
      order.promisedBy = new Date(new Date(order.promisedBy).getTime() + mins * 60000);
    }

    pushTimeline(order, {
      status: order.orderStatus,
      note: `ETA Delay Broadcast (+${mins} mins): ${cleanReason}`,
      user: req.user,
    });
    await order.save();
    broadcastEvent("order:updated", { orderId: order.orderId });

    res.json({
      message: `Customer ETA extended by +${mins}m for ${order.orderId}`,
      order,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
