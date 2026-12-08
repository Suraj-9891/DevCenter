const mongoose = require("mongoose");
const ReturnRequest = require("../models/ReturnRequest");
const Order = require("../models/Order");
const Notification = require("../models/Notification");
const { broadcastEvent } = require("../utils/eventBus");
const { recordAudit } = require("../middlewares/rateLimiter");

// Public customer initiates return for a Delivered order
exports.createPublicReturn = async (req, res) => {
  try {
    const rawId = req.params.orderId?.toString().trim();
    const reason = req.body?.reason?.toString().trim();
    if (!rawId || !reason) {
      return res.status(400).json({ message: "Order ID and return reason are required" });
    }

    const escaped = rawId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const order = await Order.findOne({ orderId: { $regex: new RegExp(`^${escaped}$`, "i") } });
    if (!order) return res.status(404).json({ message: "Order not found" });

    if (order.orderStatus !== "Delivered") {
      return res.status(400).json({ message: "Returns can only be requested for delivered orders" });
    }

    const existing = await ReturnRequest.findOne({
      order: order._id,
      status: { $in: ["Requested", "Approved", "Pickup Assigned", "Picked Up"] },
    });
    if (existing) {
      return res.status(400).json({ message: "An active return request already exists for this order" });
    }

    const ret = await ReturnRequest.create({
      order: order._id,
      orderId: order.orderId,
      customerName: order.customerName || "",
      contact: order.contact || "",
      reason,
      refundAmount: Number(order.totalAmount) || 0,
    });

    await Notification.create({
      recipientRole: "admin",
      title: `Return Requested: ${order.orderId}`,
      message: `${order.customerName || "Customer"} — ${reason}`,
      link: "/admin/returns",
    });
    broadcastEvent("return:requested", { orderId: order.orderId, returnId: ret._id });

    res.status(201).json({ message: "Return request submitted for hub review", returnRequest: ret });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Admin: list all returns
exports.getAllReturns = async (req, res) => {
  try {
    const items = await ReturnRequest.find()
      .populate("pickupRider", "name email phone")
      .sort({ createdAt: -1 });
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Admin: review or assign reverse pickup
exports.updateReturnRequest = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid return ID" });
    }
    const ret = await ReturnRequest.findById(req.params.id);
    if (!ret) return res.status(404).json({ message: "Return request not found" });

    const { status, pickupRider, adminNote, refundAmount } = req.body;
    const validStatuses = ["Requested", "Approved", "Pickup Assigned", "Picked Up", "Refunded", "Rejected"];
    if (status && validStatuses.includes(status)) {
      ret.status = status;
      if (status === "Refunded") ret.refundedAt = new Date();
    }
    if (pickupRider !== undefined) {
      if (pickupRider && mongoose.Types.ObjectId.isValid(pickupRider)) {
        ret.pickupRider = pickupRider;
        if (!status || status === "Requested" || status === "Approved") {
          ret.status = "Pickup Assigned";
        }
        await Notification.create({
          recipientUser: pickupRider,
          recipientRole: "delivery",
          title: `Reverse Pickup Assigned: ${ret.orderId}`,
          message: `Collect return parcel from ${ret.customerName}`,
          link: "/delivery/orders",
        });
      } else if (!pickupRider) {
        ret.pickupRider = null;
      }
    }
    if (adminNote !== undefined) ret.adminNote = adminNote.toString().trim();
    if (refundAmount !== undefined) ret.refundAmount = Math.max(0, Number(refundAmount) || 0);

    await ret.save();
    await ret.populate("pickupRider", "name email phone");
    await recordAudit({
      action: `RETURN_${ret.status.toUpperCase().replace(/\s+/g, "_")}`,
      req,
      target: ret.orderId,
      details: ret.adminNote || ret.reason,
    });
    broadcastEvent("return:updated", { orderId: ret.orderId, status: ret.status });

    res.json(ret);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Rider: view assigned pickups & mark picked up
exports.getMyPickups = async (req, res) => {
  try {
    const items = await ReturnRequest.find({ pickupRider: req.user._id }).sort({ createdAt: -1 });
    res.json(items);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.markReturnPickedUp = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid return ID" });
    }
    const ret = await ReturnRequest.findById(req.params.id);
    if (!ret) return res.status(404).json({ message: "Return request not found" });

    if (
      req.user.role !== "admin" &&
      ret.pickupRider?.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ message: "Not authorized for this reverse pickup" });
    }

    ret.status = "Picked Up";
    ret.pickedUpAt = new Date();
    await ret.save();
    broadcastEvent("return:updated", { orderId: ret.orderId, status: ret.status });

    res.json({ message: "Reverse pickup marked collected", returnRequest: ret });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
