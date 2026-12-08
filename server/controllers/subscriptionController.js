const mongoose = require("mongoose");
const SubscriptionPlan = require("../models/SubscriptionPlan");
const Order = require("../models/Order");
const { broadcastEvent } = require("../utils/eventBus");

const advanceNextRun = (dateVal, frequency) => {
  const base = dateVal ? new Date(dateVal) : new Date();
  const days = frequency === "Weekly" ? 7 : frequency === "BiWeekly" ? 14 : 30;
  return new Date(base.getTime() + days * 24 * 3600 * 1000);
};

exports.getSubscriptions = async (req, res) => {
  try {
    const plans = await SubscriptionPlan.find().sort({ createdAt: -1 });
    res.json(plans);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createSubscription = async (req, res) => {
  try {
    const {
      customerName,
      contact,
      address,
      city,
      zipCode,
      items,
      totalAmount,
      paymentMethod,
      priority,
      requiresColdChain,
      requiresPrescription,
      frequency,
      nextRunAt,
    } = req.body;

    if (!customerName?.trim() || !contact?.trim() || !address?.trim()) {
      return res.status(400).json({ message: "Customer name, contact, and address are required" });
    }

    const plan = await SubscriptionPlan.create({
      customerName: customerName.trim(),
      contact: contact.trim(),
      address: address.trim(),
      city: city?.trim() || "",
      zipCode: zipCode?.trim() || "",
      items: Array.isArray(items) ? items : [],
      totalAmount: Math.max(0, Number(totalAmount) || 0),
      paymentMethod: paymentMethod === "ONLINE" ? "ONLINE" : "COD",
      priority: priority === "Urgent" ? "Urgent" : "Normal",
      requiresColdChain: Boolean(requiresColdChain),
      requiresPrescription: Boolean(requiresPrescription),
      frequency: ["Weekly", "BiWeekly", "Monthly"].includes(frequency) ? frequency : "Monthly",
      nextRunAt: nextRunAt ? new Date(nextRunAt) : new Date(),
    });

    res.status(201).json(plan);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.toggleSubscription = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid subscription ID" });
    }
    const plan = await SubscriptionPlan.findById(req.params.id);
    if (!plan) return res.status(404).json({ message: "Subscription plan not found" });
    plan.isActive = !plan.isActive;
    await plan.save();
    res.json(plan);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteSubscription = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid subscription ID" });
    }
    const deleted = await SubscriptionPlan.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Subscription plan not found" });
    res.json({ message: "Subscription deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const spawnOrderFromPlan = async (plan, actor) => {
  const rand = Math.floor(10000 + Math.random() * 90000);
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const orderId = `SUB-${rand}`;
  const slaHours = plan.priority === "Urgent" || plan.requiresColdChain ? 2 : 6;

  const order = await Order.create({
    orderId,
    verificationCode: otp,
    customerName: plan.customerName,
    contact: plan.contact,
    address: plan.address,
    city: plan.city,
    zipCode: plan.zipCode,
    totalAmount: plan.totalAmount,
    subtotal: plan.totalAmount,
    paymentMethod: plan.paymentMethod,
    priority: plan.priority,
    requiresColdChain: plan.requiresColdChain,
    requiresPrescription: plan.requiresPrescription,
    items: plan.items,
    promisedBy: new Date(Date.now() + slaHours * 3600 * 1000),
    timeline: [
      {
        status: "Pending",
        note: `Auto-generated from ${plan.frequency} refill plan`,
        actorName: actor?.name || "Subscription Engine",
        actorRole: actor?.role || "admin",
        timestamp: new Date(),
      },
    ],
  });

  plan.lastOrderId = orderId;
  plan.nextRunAt = advanceNextRun(plan.nextRunAt, plan.frequency);
  await plan.save();
  return order;
};

exports.triggerSubscriptionNow = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid subscription ID" });
    }
    const plan = await SubscriptionPlan.findById(req.params.id);
    if (!plan) return res.status(404).json({ message: "Subscription plan not found" });

    const order = await spawnOrderFromPlan(plan, req.user);
    broadcastEvent("order:created", { orderId: order.orderId });
    res.status(201).json({ message: `Generated refill order ${order.orderId}`, order, plan });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.runDueSubscriptions = async (req, res) => {
  try {
    const now = new Date();
    const duePlans = await SubscriptionPlan.find({
      isActive: true,
      nextRunAt: { $lte: now },
    });

    const createdOrders = [];
    for (const plan of duePlans) {
      const ord = await spawnOrderFromPlan(plan, req.user);
      createdOrders.push(ord);
    }

    if (createdOrders.length > 0) {
      broadcastEvent("order:created", { count: createdOrders.length });
    }

    res.json({
      generatedCount: createdOrders.length,
      orders: createdOrders,
      message: `Generated ${createdOrders.length} due refill order(s)`,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
