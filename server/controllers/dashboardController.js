const Order = require("../models/Order");
const DeliveryRecord = require("../models/DeliveryRecord");
const ExpenseClaim = require("../models/ExpenseClaim");
const AuditLog = require("../models/AuditLog");
const MedicineItem = require("../models/MedicineItem");
const DeliveryZone = require("../models/DeliveryZone");
const Coupon = require("../models/Coupon");
const ReturnRequest = require("../models/ReturnRequest");
const HubSettings = require("../models/HubSettings");
const SubscriptionPlan = require("../models/SubscriptionPlan");
const FieldIncident = require("../models/FieldIncident");
const VaultEntry = require("../models/VaultEntry");
const EodReport = require("../models/EodReport");
const User = require("../models/User");
const ShiftLog = require("../models/ShiftLog");
const BackorderItem = require("../models/BackorderItem");
const VendorInvoice = require("../models/VendorInvoice");
const PowerBackupLog = require("../models/PowerBackupLog");
const MedicalRental = require("../models/MedicalRental");
const CapaTicket = require("../models/CapaTicket");
const AdrReport = require("../models/AdrReport");
const RiderAdjustment = require("../models/RiderAdjustment");
const SpoilageClaim = require("../models/SpoilageClaim");
const { recordAudit } = require("../middlewares/rateLimiter");
const { adjustWalletInternal } = require("./walletController");

// Admin Dashboard Stats
exports.getAdminStats = async (req, res) => {
  try {
    const totalOrders = await Order.countDocuments();
    const delivered = await Order.countDocuments({ orderStatus: "Delivered" });
    const pending = await Order.countDocuments({ orderStatus: "Pending" });

    const totalRevenue = await Order.aggregate([
      { $match: { orderStatus: "Delivered" } },
      { $group: { _id: null, total: { $sum: "$totalAmount" } } },
    ]);

    res.json({
      totalOrders,
      delivered,
      pending,
      revenue: totalRevenue[0]?.total || 0,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Executive Financial & SLA Operations Report
exports.getExecutiveReports = async (req, res) => {
  try {
    const { from, to } = req.query;
    const matchFilter = {};
    if (from || to) {
      matchFilter.createdAt = {};
      if (from) matchFilter.createdAt.$gte = new Date(from);
      if (to) {
        const end = new Date(to);
        end.setHours(23, 59, 59, 999);
        matchFilter.createdAt.$lte = end;
      }
    }

    const orders = await Order.find(matchFilter).select(
      "orderStatus paymentMethod totalAmount priority requiresColdChain requiresPrescription failureReason deliveredAt promisedBy createdAt"
    );

    const statusCounts = {};
    const failureReasons = {};
    let totalRevenue = 0;
    let codRevenue = 0;
    let digitalRevenue = 0;
    let urgentCount = 0;
    let coldChainCount = 0;
    let rxCount = 0;
    let slaEvaluated = 0;
    let slaMet = 0;

    for (const o of orders) {
      statusCounts[o.orderStatus] = (statusCounts[o.orderStatus] || 0) + 1;
      if (o.priority === "Urgent") urgentCount++;
      if (o.requiresColdChain) coldChainCount++;
      if (o.requiresPrescription) rxCount++;

      if (o.failureReason) {
        failureReasons[o.failureReason] = (failureReasons[o.failureReason] || 0) + 1;
      }

      if (o.orderStatus === "Delivered") {
        const amt = Number(o.totalAmount) || 0;
        totalRevenue += amt;
        if ((o.paymentMethod || "").toUpperCase() === "COD") codRevenue += amt;
        else digitalRevenue += amt;

        if (o.promisedBy && o.deliveredAt) {
          slaEvaluated++;
          if (new Date(o.deliveredAt) <= new Date(o.promisedBy)) slaMet++;
        }
      }
    }

    const expenseQuery = { status: "Approved" };
    if (matchFilter.createdAt) expenseQuery.createdAt = matchFilter.createdAt;
    const approvedClaims = await ExpenseClaim.find(expenseQuery).select("amount category");
    const totalApprovedExpenses = approvedClaims.reduce((s, c) => s + (c.amount || 0), 0);

    const codPendingRecords = await DeliveryRecord.find({
      paymentMethod: "COD",
      settled: false,
    }).select("amount");
    const pendingCodSettlement = codPendingRecords.reduce((s, r) => s + (r.amount || 0), 0);

    res.json({
      totalOrders: orders.length,
      deliveredCount: statusCounts.Delivered || 0,
      failedCount: statusCounts["Failed Attempt"] || 0,
      cancelledCount: statusCounts.Cancelled || 0,
      requestedCount: statusCounts.Requested || 0,
      totalRevenue,
      codRevenue,
      digitalRevenue,
      urgentCount,
      coldChainCount,
      rxCount,
      slaComplianceRate: slaEvaluated > 0 ? Math.round((slaMet / slaEvaluated) * 100) : 100,
      totalApprovedExpenses,
      pendingCodSettlement,
      statusBreakdown: Object.entries(statusCounts).map(([name, value]) => ({ name, value })),
      failureBreakdown: Object.entries(failureReasons).map(([reason, count]) => ({ reason, count })),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Security & Operational Audit Feed
exports.getAuditLogs = async (req, res) => {
  try {
    const limit = Math.min(100, Math.max(10, Number(req.query.limit) || 50));
    const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(limit);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Morning Operations Briefing Summary
exports.getOperationsBriefing = async (req, res) => {
  try {
    const now = new Date();
    const soonThreshold = new Date(Date.now() + 30 * 24 * 3600 * 1000);

    const [
      requestedOrders,
      overdueSlas,
      pendingExpenses,
      openReturns,
      meds,
      riders,
    ] = await Promise.all([
      Order.countDocuments({ orderStatus: "Requested" }),
      Order.countDocuments({
        orderStatus: { $in: ["Pending", "Assigned", "Out for Delivery", "Failed Attempt"] },
        promisedBy: { $lt: now },
      }),
      ExpenseClaim.countDocuments({ status: "Pending" }),
      ReturnRequest.countDocuments({
        status: { $in: ["Requested", "Approved", "Pickup Assigned", "Picked Up"] },
      }),
      MedicineItem.find().select("stockQty lowStockThreshold"),
      User.find({ role: "delivery" }).select("licenseExpiry kycVerified"),
    ]);

    const lowStockItems = meds.filter(
      (m) => (m.stockQty || 0) <= (m.lowStockThreshold || 10)
    ).length;

    const expiringLicenses = riders.filter(
      (r) =>
        (r.licenseExpiry && new Date(r.licenseExpiry) <= soonThreshold) ||
        r.kycVerified === false
    ).length;

    res.json({
      requestedOrders,
      overdueSlas,
      pendingExpenses,
      openReturns,
      lowStockItems,
      expiringLicenses,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Full System Data Backup JSON Archive
exports.getSystemBackup = async (req, res) => {
  try {
    const [orders, inventory, zones, coupons, returns, expenses, settings] =
      await Promise.all([
        Order.find().sort({ createdAt: -1 }),
        MedicineItem.find(),
        DeliveryZone.find(),
        Coupon.find(),
        ReturnRequest.find(),
        ExpenseClaim.find(),
        HubSettings.findOne({ key: "default" }),
      ]);

    await recordAudit({
      action: "SYSTEM_BACKUP_EXPORT",
      req,
      target: "Full Hub JSON Archive",
      details: `${orders.length} orders, ${inventory.length} SKUs`,
    });

    res.json({
      exportedAt: new Date().toISOString(),
      counts: {
        orders: orders.length,
        inventory: inventory.length,
        zones: zones.length,
        coupons: coupons.length,
        returns: returns.length,
        expenses: expenses.length,
      },
      data: { orders, inventory, zones, coupons, returns, expenses, settings },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Live Fleet Radar & ZIP Zone Load Matrix
exports.getLiveRadar = async (req, res) => {
  try {
    const [riders, activeOrders] = await Promise.all([
      User.find({ role: "delivery" })
        .select("name phone vehicleType vehicleNumber serviceZone isAvailable currentLocation lastActiveAt")
        .lean(),
      Order.find({ orderStatus: { $in: ["Pending", "Assigned", "Out for Delivery"] } })
        .select("orderId customerName zipCode city orderStatus priority requiresColdChain assignedDeliveryBoy deliverySlot")
        .lean(),
    ]);

    const riderOrders = new Map();
    const zipClustersMap = new Map();

    for (const o of activeOrders) {
      if (o.assignedDeliveryBoy) {
        const rid = o.assignedDeliveryBoy.toString();
        if (!riderOrders.has(rid)) riderOrders.set(rid, []);
        riderOrders.get(rid).push({
          orderId: o.orderId,
          customerName: o.customerName,
          zipCode: o.zipCode,
          orderStatus: o.orderStatus,
          priority: o.priority,
        });
      }

      const zipKey = (o.zipCode || "UNSPECIFIED").trim();
      if (!zipClustersMap.has(zipKey)) {
        zipClustersMap.set(zipKey, {
          zipCode: zipKey,
          city: o.city || "",
          pending: 0,
          assigned: 0,
          outForDelivery: 0,
          coldChain: 0,
          total: 0,
        });
      }
      const cl = zipClustersMap.get(zipKey);
      cl.total += 1;
      if (o.requiresColdChain) cl.coldChain += 1;
      if (o.orderStatus === "Pending") cl.pending += 1;
      else if (o.orderStatus === "Assigned") cl.assigned += 1;
      else if (o.orderStatus === "Out for Delivery") cl.outForDelivery += 1;
    }

    const fleet = riders.map((r) => {
      const assignedList = riderOrders.get(r._id.toString()) || [];
      return {
        _id: r._id,
        name: r.name,
        phone: r.phone || "",
        vehicleType: r.vehicleType || "Bike",
        vehicleNumber: r.vehicleNumber || "",
        serviceZone: r.serviceZone || "All",
        isAvailable: r.isAvailable,
        currentLocation: r.currentLocation || null,
        lastActiveAt: r.lastActiveAt || null,
        activeStops: assignedList,
      };
    });

    res.json({
      fleet,
      zipClusters: Array.from(zipClustersMap.values()).sort((a, b) => b.total - a.total),
      totalActiveOrders: activeOrders.length,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GST Tax Register & Cold-Chain Audit Exports
exports.getComplianceExports = async (req, res) => {
  try {
    const query = {};
    if (req.query.from || req.query.to) {
      query.createdAt = {};
      if (req.query.from) query.createdAt.$gte = new Date(req.query.from);
      if (req.query.to) {
        const end = new Date(req.query.to);
        end.setHours(23, 59, 59, 999);
        query.createdAt.$lte = end;
      }
    }

    const orders = await Order.find(query)
      .populate("assignedDeliveryBoy", "name")
      .sort({ createdAt: -1 })
      .lean();

    const gstRows = orders.map((o) => ({
      orderId: o.orderId,
      date: o.createdAt,
      customerName: o.customerName || "",
      city: o.city || "",
      zipCode: o.zipCode || "",
      paymentMethod: o.paymentMethod,
      subtotal: o.subtotal ?? o.totalAmount ?? 0,
      discountAmount: o.discountAmount || 0,
      gstAmount: o.gstAmount || 0,
      totalAmount: o.totalAmount || 0,
      status: o.orderStatus,
    }));

    const coldChainRows = orders
      .filter((o) => o.requiresColdChain)
      .map((o) => ({
        orderId: o.orderId,
        date: o.createdAt,
        customerName: o.customerName || "",
        riderName: o.assignedDeliveryBoy?.name || "Unassigned",
        dispatchTempC: o.dispatchTempC ?? "",
        deliveryTempC: o.deliveryTempC ?? "",
        tempExcursion: Boolean(o.tempExcursion),
        complianceVerified: Boolean(o.complianceChecks?.coldChainIntact),
        status: o.orderStatus,
      }));

    res.json({ gstRows, coldChainRows });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Automated SLA Aging & Dispatch Escalations Monitor
exports.getEscalations = async (req, res) => {
  try {
    const now = Date.now();
    const min15Ago = new Date(now - 15 * 60 * 1000);
    const min30Ago = new Date(now - 30 * 60 * 1000);
    const in30Min = new Date(now + 30 * 60 * 1000);

    const activeOrders = await Order.find({
      orderStatus: { $in: ["Pending", "Assigned", "Out for Delivery"] },
    })
      .populate("assignedDeliveryBoy", "name")
      .sort({ createdAt: 1 })
      .lean();

    const unassignedOver15m = activeOrders.filter(
      (o) => o.orderStatus === "Pending" && new Date(o.createdAt) < min15Ago
    );
    const pickupStalledOver30m = activeOrders.filter(
      (o) =>
        o.orderStatus === "Assigned" &&
        o.assignedAt &&
        new Date(o.assignedAt) < min30Ago
    );
    const slaAtRisk = activeOrders.filter(
      (o) => o.promisedBy && new Date(o.promisedBy) <= in30Min
    );
    const activeTempExcursions = activeOrders.filter(
      (o) => o.requiresColdChain && o.tempExcursion
    );

    res.json({
      unassignedOver15m,
      pickupStalledOver30m,
      slaAtRisk,
      activeTempExcursions,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Customer Feedback & Sentiment Analytics Console
exports.getFeedbackAnalytics = async (req, res) => {
  try {
    const rated = await Order.find({ "customerRating.score": { $gte: 1 } })
      .populate("assignedDeliveryBoy", "name")
      .sort({ "customerRating.ratedAt": -1, updatedAt: -1 })
      .lean();

    const dist = [1, 2, 3, 4, 5].map((star) => ({ star: `${star}★`, count: 0 }));
    let sum = 0;
    let promoters = 0;
    let passives = 0;
    let detractors = 0;
    const riderMap = new Map();

    const reviews = rated.map((o) => {
      const score = Number(o.customerRating.score) || 5;
      sum += score;
      if (dist[score - 1]) dist[score - 1].count += 1;
      if (score >= 4) promoters += 1;
      else if (score === 3) passives += 1;
      else detractors += 1;

      const rName = o.assignedDeliveryBoy?.name || "Unassigned";
      if (!riderMap.has(rName)) riderMap.set(rName, { riderName: rName, count: 0, total: 0 });
      const rm = riderMap.get(rName);
      rm.count += 1;
      rm.total += score;

      return {
        orderId: o.orderId,
        customerName: o.customerName || "Customer",
        riderName: rName,
        score,
        feedback: o.customerRating.feedback || "",
        ratedAt: o.customerRating.ratedAt || o.updatedAt,
        followUpNote: o.customerRating.followUpNote || "",
        followedUpBy: o.customerRating.followedUpBy || "",
      };
    });

    const totalRatings = reviews.length;
    const riderBreakdown = Array.from(riderMap.values())
      .map((r) => ({ riderName: r.riderName, count: r.count, avg: Number((r.total / r.count).toFixed(2)) }))
      .sort((a, b) => b.avg - a.avg);

    res.json({
      totalRatings,
      avgScore: totalRatings ? Number((sum / totalRatings).toFixed(2)) : 0,
      promotersPct: totalRatings ? Math.round((promoters / totalRatings) * 100) : 0,
      passivesPct: totalRatings ? Math.round((passives / totalRatings) * 100) : 0,
      detractorsPct: totalRatings ? Math.round((detractors / totalRatings) * 100) : 0,
      distribution: dist,
      riderBreakdown,
      reviews,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.saveFeedbackFollowup = async (req, res) => {
  try {
    const note = req.body?.followUpNote?.toString().trim();
    if (!note) return res.status(400).json({ message: "Follow-up note is required" });
    const order = await Order.findOne({ orderId: req.params.orderId });
    if (!order) return res.status(404).json({ message: "Order not found" });

    order.customerRating = {
      ...(order.customerRating?.toObject?.() || order.customerRating || {}),
      followUpNote: note,
      followedUpBy: req.user?.name || "Admin",
      followedUpAt: new Date(),
    };
    await order.save();
    await recordAudit({
      action: "FEEDBACK_FOLLOWUP",
      req,
      target: order.orderId,
      details: note.slice(0, 80),
    });
    res.json(order.customerRating);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// 7-Day Dispatch Capacity Planner & Refill Forecast
exports.getDispatchPlanner = async (req, res) => {
  try {
    const days = Math.min(14, Math.max(1, Number(req.query.days) || 7));
    const dayKeys = [];
    const buckets = new Map();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 0; i < days; i++) {
      const d = new Date(today.getTime() + i * 24 * 3600 * 1000);
      const ymd = d.toISOString().slice(0, 10);
      dayKeys.push(ymd);
      buckets.set(ymd, {
        date: ymd,
        label: i === 0 ? "Today" : i === 1 ? "Tomorrow" : d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }),
        ordersCount: 0,
        coldChainCount: 0,
        urgentCount: 0,
        dueSubscriptionsCount: 0,
        slots: { Anytime: 0, Morning: 0, Afternoon: 0, Evening: 0, Night: 0 },
        orders: [],
        subscriptions: [],
      });
    }

    const endRange = new Date(today.getTime() + days * 24 * 3600 * 1000);
    const [activeOrders, activeSubs] = await Promise.all([
      Order.find({
        orderStatus: { $in: ["Requested", "Pending", "Assigned", "Out for Delivery"] },
      })
        .select("orderId customerName city zipCode orderStatus priority requiresColdChain deliverySlot scheduledFor promisedBy createdAt branchCode")
        .lean(),
      SubscriptionPlan.find({ isActive: true, nextRunAt: { $lte: endRange } }).lean(),
    ]);

    const todayKey = dayKeys[0];
    for (const o of activeOrders) {
      const rawDate = o.scheduledFor || o.promisedBy || o.createdAt;
      let key = rawDate ? new Date(rawDate).toISOString().slice(0, 10) : todayKey;
      if (key < todayKey) key = todayKey;
      const b = buckets.get(key);
      if (!b) continue;
      b.ordersCount += 1;
      if (o.requiresColdChain) b.coldChainCount += 1;
      if (o.priority === "Urgent") b.urgentCount += 1;
      const slot = o.deliverySlot || "Anytime";
      if (slot.startsWith("Morning")) b.slots.Morning += 1;
      else if (slot.startsWith("Afternoon")) b.slots.Afternoon += 1;
      else if (slot.startsWith("Evening")) b.slots.Evening += 1;
      else if (slot.startsWith("Night")) b.slots.Night += 1;
      else b.slots.Anytime += 1;
      b.orders.push(o);
    }

    for (const s of activeSubs) {
      let key = s.nextRunAt ? new Date(s.nextRunAt).toISOString().slice(0, 10) : todayKey;
      if (key < todayKey) key = todayKey;
      const b = buckets.get(key);
      if (!b) continue;
      b.dueSubscriptionsCount += 1;
      b.subscriptions.push(s);
    }

    res.json({ days: dayKeys.map((k) => buckets.get(k)) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

async function computeLiveEodMetrics() {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const soon = new Date(Date.now() + 30 * 24 * 3600 * 1000);

  const [
    totalOrdersToday,
    deliveredToday,
    pendingActiveOrders,
    openIncidents,
    pendingReturns,
    unsettledCodRows,
    vaultEntries,
    expiringSkuCount,
  ] = await Promise.all([
    Order.countDocuments({ createdAt: { $gte: startOfDay } }),
    Order.countDocuments({ orderStatus: "Delivered", deliveredAt: { $gte: startOfDay } }),
    Order.countDocuments({ orderStatus: { $in: ["Requested", "Pending", "Assigned", "Out for Delivery", "Failed Attempt"] } }),
    FieldIncident.countDocuments({ status: { $ne: "Resolved" } }),
    ReturnRequest.countDocuments({ status: "Requested" }),
    DeliveryRecord.find({ paymentMethod: "COD", settled: false }).select("amount").lean(),
    VaultEntry.find().select("type amount").lean(),
    MedicineItem.countDocuments({ expiryDate: { $ne: null, $lte: soon } }),
  ]);

  const unsettledCodAmount = unsettledCodRows.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
  let vaultBalance = 0;
  for (const e of vaultEntries) {
    if (e.type === "Opening Float" || e.type === "COD Deposit In") {
      vaultBalance += Number(e.amount) || 0;
    } else {
      vaultBalance -= Number(e.amount) || 0;
    }
  }

  return {
    totalOrdersToday,
    deliveredToday,
    pendingActiveOrders,
    openIncidents,
    pendingReturns,
    unsettledCodAmount: Math.round(unsettledCodAmount * 100) / 100,
    vaultBalance: Math.round(vaultBalance * 100) / 100,
    expiringSkuCount,
  };
}

// Daily Hub Shift Handover & EOD Supervisor Snapshot
exports.getEodSnapshot = async (req, res) => {
  try {
    const [liveMetrics, history] = await Promise.all([
      computeLiveEodMetrics(),
      EodReport.find().sort({ createdAt: -1 }).limit(30).lean(),
    ]);
    res.json({
      reportDate: new Date().toISOString().slice(0, 10),
      liveMetrics,
      history,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createEodSignoff = async (req, res) => {
  try {
    const { shiftName, handoverNotes, checklistVerified } = req.body;
    const liveMetrics = await computeLiveEodMetrics();
    const reportDate = new Date().toISOString().slice(0, 10);

    const doc = await EodReport.create({
      reportDate,
      shiftName: (shiftName || "Evening Shift").toString().trim(),
      supervisorName: req.user?.name || "Admin Supervisor",
      handoverNotes: (handoverNotes || "").toString().trim(),
      checklistVerified: {
        coldChainChecked: checklistVerified?.coldChainChecked !== false,
        vaultReconciled: checklistVerified?.vaultReconciled !== false,
        incidentsReviewed: checklistVerified?.incidentsReviewed !== false,
      },
      metrics: liveMetrics,
    });

    await recordAudit({
      action: "EOD_SIGNOFF",
      req,
      target: `${reportDate} (${doc.shiftName})`,
      details: `Delivered ${liveMetrics.deliveredToday} | Vault ₹${liveMetrics.vaultBalance}`,
    });

    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Late-SLA Goodwill Compensation Engine
exports.getSlaBreaches = async (req, res) => {
  try {
    const orders = await Order.find({
      orderStatus: "Delivered",
      promisedBy: { $ne: null },
      deliveredAt: { $ne: null },
      $expr: { $gt: ["$deliveredAt", "$promisedBy"] },
    })
      .select(
        "orderId customerName contact city totalAmount promisedBy deliveredAt slaCompensated"
      )
      .sort({ deliveredAt: -1 })
      .limit(100)
      .lean();
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.compensateSlaBreach = async (req, res) => {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId });
    if (!order) return res.status(404).json({ message: "Order not found" });
    if (order.slaCompensated) {
      return res.status(400).json({ message: "SLA goodwill credit already issued for this order" });
    }
    const amt = Math.min(500, Math.max(10, Number(req.body?.amount) || 50));
    const wallet = await adjustWalletInternal({
      contact: order.contact || order.customerPhone,
      customerName: order.customerName,
      type: "Credit",
      amount: amt,
      reason: `Late-SLA Goodwill Credit (${order.orderId})`,
      orderId: order.orderId,
      actorName: req.user?.name || "Admin",
    });

    order.slaCompensated = true;
    await order.save();
    await recordAudit({
      action: "SLA_COMPENSATION_ISSUED",
      req,
      target: order.orderId,
      details: `Credited ₹${amt} to ${order.customerName}`,
    });

    res.json({ orderId: order.orderId, amount: amt, walletBalance: wallet.balance });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// Batch 15 Analytics 1: Zone Service SLA Breach & Excursion Matrix
exports.getZoneSlaMatrix = async (req, res) => {
  try {
    const orders = await Order.find({
      orderStatus: { $in: ["Delivered", "Failed Attempt", "Assigned", "Out for Delivery"] },
    })
      .select("zipCode city orderStatus promisedBy deliveredAt createdAt tempExcursion totalAmount")
      .lean();

    const zoneMap = new Map();
    for (const o of orders) {
      const zip = (o.zipCode || "UNKNOWN").toString().trim().toUpperCase();
      if (!zoneMap.has(zip)) {
        zoneMap.set(zip, {
          zipCode: zip,
          city: o.city || "Local",
          totalOrders: 0,
          deliveredCount: 0,
          failedCount: 0,
          onTimeCount: 0,
          slaEvaluated: 0,
          excursionCount: 0,
          totalMinutes: 0,
          timeSamples: 0,
        });
      }
      const entry = zoneMap.get(zip);
      entry.totalOrders += 1;
      if (o.tempExcursion) entry.excursionCount += 1;
      if (o.orderStatus === "Failed Attempt") entry.failedCount += 1;
      if (o.orderStatus === "Delivered") {
        entry.deliveredCount += 1;
        if (o.promisedBy && o.deliveredAt) {
          entry.slaEvaluated += 1;
          if (new Date(o.deliveredAt) <= new Date(o.promisedBy)) {
            entry.onTimeCount += 1;
          }
        }
        if (o.createdAt && o.deliveredAt) {
          const mins = Math.max(
            1,
            Math.round((new Date(o.deliveredAt).getTime() - new Date(o.createdAt).getTime()) / 60000)
          );
          entry.totalMinutes += mins;
          entry.timeSamples += 1;
        }
      }
    }

    const matrix = Array.from(zoneMap.values())
      .map((z) => ({
        zipCode: z.zipCode,
        city: z.city,
        totalOrders: z.totalOrders,
        deliveredCount: z.deliveredCount,
        failedCount: z.failedCount,
        excursionCount: z.excursionCount,
        onTimePct: z.slaEvaluated > 0 ? Math.round((z.onTimeCount / z.slaEvaluated) * 100) : 100,
        avgDeliveryMins: z.timeSamples > 0 ? Math.round(z.totalMinutes / z.timeSamples) : 0,
      }))
      .sort((a, b) => a.onTimePct - b.onTimePct || b.totalOrders - a.totalOrders);

    res.json(matrix);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Batch 15 Analytics 2: Staff Handover & Live Shift Audit Board
exports.getShiftAudit = async (req, res) => {
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const [riders, recentShifts, todayEod] = await Promise.all([
      User.find({ role: "delivery" })
        .select("name email phone dutyStatus isAvailable vehicleNumber serviceZone lastActiveAt")
        .sort({ name: 1 })
        .lean(),
      ShiftLog.find({ startedAt: { $gte: startOfDay } }).sort({ startedAt: -1 }).lean(),
      EodReport.find({ createdAt: { $gte: startOfDay } }).sort({ createdAt: -1 }).limit(5).lean(),
    ]);

    const openShiftIds = new Set(recentShifts.filter((s) => !s.endedAt).map((s) => s.rider?.toString()));
    const summary = {
      totalRiders: riders.length,
      onDuty: riders.filter((r) => (r.dutyStatus || (r.isAvailable ? "On Duty" : "Off Duty")) === "On Duty").length,
      onBreak: riders.filter((r) => r.dutyStatus === "On Break").length,
      offDuty: riders.filter((r) => (r.dutyStatus || (!r.isAvailable ? "Off Duty" : "On Duty")) === "Off Duty").length,
      activeClockedIn: openShiftIds.size,
      todayEodCount: todayEod.length,
    };

    const roster = riders.map((r) => ({
      ...r,
      dutyStatus: r.dutyStatus || (r.isAvailable ? "On Duty" : "Off Duty"),
      clockedIn: openShiftIds.has(r._id.toString()),
    }));

    res.json({ summary, roster, recentShifts, todayEod });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Batch 15 Analytics 3: Executive Hub Pulse Risk & Module Counters
exports.getAdminInsights = async (req, res) => {
  try {
    const [
      backorderOpenCount,
      unpaidBills,
      openOutagesCount,
      activeRentalsCount,
      openCapaCount,
      openAdrCount,
    ] = await Promise.all([
      BackorderItem.countDocuments({ status: { $ne: "Fulfilled" } }),
      VendorInvoice.find({ paymentStatus: { $ne: "Paid" } }).select("totalAmount").lean(),
      PowerBackupLog.countDocuments({ isResolved: false }),
      MedicalRental.countDocuments({ status: { $in: ["Active", "Overdue"] } }),
      CapaTicket.countDocuments({ status: { $ne: "Verified Closed" } }),
      AdrReport.countDocuments({ status: { $ne: "Closed" } }),
    ]);

    const unpaidVendorBillsTotal = unpaidBills.reduce((s, b) => s + (Number(b.totalAmount) || 0), 0);

    res.json({
      backorderOpenCount,
      unpaidVendorBillsCount: unpaidBills.length,
      unpaidVendorBillsTotal,
      openOutagesCount,
      activeRentalsCount,
      openCapaCount,
      openAdrCount,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Batch 16 Feature 10: Executive Financial Net P&L & Margin Analytics
exports.getAdminPnlSummary = async (req, res) => {
  try {
    const { from, to } = req.query || {};
    const dateFilter = {};
    if (from || to) {
      dateFilter.createdAt = {};
      if (from) dateFilter.createdAt.$gte = new Date(from);
      if (to) {
        const end = new Date(to);
        end.setHours(23, 59, 59, 999);
        dateFilter.createdAt.$lte = end;
      }
    }

    const [orders, vendorBills, adjustments, expenses, spoilage] = await Promise.all([
      Order.find({ orderStatus: "Delivered", ...dateFilter })
        .select("totalAmount gstAmount discountAmount paymentMethod createdAt")
        .lean(),
      VendorInvoice.find(dateFilter).select("totalAmount paymentStatus").lean(),
      RiderAdjustment.find(dateFilter).select("type amount").lean(),
      ExpenseClaim.find({ status: "Approved", ...dateFilter }).select("amount category").lean(),
      SpoilageClaim.find(dateFilter).select("estimatedLossInr settledAmountInr").lean(),
    ]);

    const grossRevenue = orders.reduce((s, o) => s + (Number(o.totalAmount) || 0), 0);
    const totalGstCollected = orders.reduce((s, o) => s + (Number(o.gstAmount) || 0), 0);
    const totalDiscounts = orders.reduce((s, o) => s + (Number(o.discountAmount) || 0), 0);
    const vendorPayables = vendorBills.reduce((s, b) => s + (Number(b.totalAmount) || 0), 0);
    const riderBonuses = adjustments
      .filter((a) => a.type === "Bonus" || a.type === "Festival Incentive")
      .reduce((s, a) => s + (Number(a.amount) || 0), 0);
    const riderRecoveries = adjustments
      .filter((a) => a.type === "SLA Penalty" || a.type === "Damage Recovery")
      .reduce((s, a) => s + (Number(a.amount) || 0), 0);
    const approvedExpenses = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const spoilageGrossLoss = spoilage.reduce((s, c) => s + (Number(c.estimatedLossInr) || 0), 0);
    const spoilageRecovered = spoilage.reduce((s, c) => s + (Number(c.settledAmountInr) || 0), 0);
    const netSpoilageCost = Math.max(0, spoilageGrossLoss - spoilageRecovered);

    const netOperatingMargin =
      grossRevenue - totalGstCollected - vendorPayables - riderBonuses + riderRecoveries - approvedExpenses - netSpoilageCost;

    res.json({
      deliveredOrdersCount: orders.length,
      grossRevenue: Math.round(grossRevenue * 100) / 100,
      totalGstCollected: Math.round(totalGstCollected * 100) / 100,
      totalDiscounts: Math.round(totalDiscounts * 100) / 100,
      vendorPayables: Math.round(vendorPayables * 100) / 100,
      riderBonuses: Math.round(riderBonuses * 100) / 100,
      riderRecoveries: Math.round(riderRecoveries * 100) / 100,
      approvedExpenses: Math.round(approvedExpenses * 100) / 100,
      spoilageGrossLoss: Math.round(spoilageGrossLoss * 100) / 100,
      spoilageRecovered: Math.round(spoilageRecovered * 100) / 100,
      netSpoilageCost: Math.round(netSpoilageCost * 100) / 100,
      netOperatingMargin: Math.round(netOperatingMargin * 100) / 100,
      marginPct:
        grossRevenue > 0 ? Math.round((netOperatingMargin / grossRevenue) * 1000) / 10 : 0,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
