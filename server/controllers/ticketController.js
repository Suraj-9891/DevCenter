const mongoose = require("mongoose");
const SupportTicket = require("../models/SupportTicket");
const Order = require("../models/Order");
const Notification = require("../models/Notification");
const { broadcastEvent } = require("../utils/eventBus");
const { dispatchWebhooks } = require("../utils/webhookDispatcher");
const { recordAudit } = require("../middlewares/rateLimiter");
const { adjustWalletInternal } = require("./walletController");

exports.createPublicTicket = async (req, res) => {
  try {
    const rawId = req.params.orderId?.toString().trim();
    const { category, description, photoUrl } = req.body || {};
    if (!rawId || !description?.trim()) {
      return res.status(400).json({ message: "Order ID and issue description are required" });
    }

    const escaped = rawId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const order = await Order.findOne({ orderId: { $regex: new RegExp(`^${escaped}$`, "i") } });
    if (!order) return res.status(404).json({ message: "Order not found" });

    const ticketCode = `TKT-${Date.now().toString().slice(-6)}${Math.floor(10 + Math.random() * 89)}`;
    const ticket = await SupportTicket.create({
      ticketCode,
      order: order._id,
      orderId: order.orderId,
      customerName: order.customerName || "",
      contact: order.contact || "",
      category: category || "Other",
      description: description.trim(),
      photoUrl: typeof photoUrl === "string" && photoUrl.startsWith("data:image/") ? photoUrl : "",
    });

    await Notification.create({
      recipientRole: "admin",
      title: `Support Ticket ${ticketCode} (${order.orderId})`,
      message: `${ticket.category}: ${ticket.description.slice(0, 90)}`,
      link: "/admin/tickets",
    });
    broadcastEvent("ticket:updated", { ticketCode, orderId: order.orderId, status: ticket.status });

    res.status(201).json(ticket);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getPublicTicketsForOrder = async (req, res) => {
  try {
    const rawId = req.params.orderId?.toString().trim();
    if (!rawId) return res.json([]);
    const escaped = rawId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const tickets = await SupportTicket.find({
      orderId: { $regex: new RegExp(`^${escaped}$`, "i") },
    })
      .select("ticketCode orderId category description status adminReply creditAmount createdAt resolvedAt")
      .sort({ createdAt: -1 });
    res.json(tickets);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getAllTickets = async (req, res) => {
  try {
    const tickets = await SupportTicket.find().sort({ createdAt: -1 });
    res.json(tickets);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateTicket = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid ticket ID" });
    }
    const ticket = await SupportTicket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });

    const prevStatus = ticket.status;
    const { status, adminReply, creditAmount } = req.body || {};
    const validStatuses = ["Open", "Investigating", "Resolved", "Credit Issued", "Closed"];
    if (status && validStatuses.includes(status)) {
      ticket.status = status;
      if (["Resolved", "Credit Issued", "Closed"].includes(status) && !ticket.resolvedAt) {
        ticket.resolvedAt = new Date();
      }
    }
    if (adminReply !== undefined) ticket.adminReply = adminReply.toString().trim();

    const creditVal = Math.max(0, Number(creditAmount) || 0);
    if (
      ticket.status === "Credit Issued" &&
      prevStatus !== "Credit Issued" &&
      creditVal > 0 &&
      ticket.contact
    ) {
      await adjustWalletInternal({
        contact: ticket.contact,
        customerName: ticket.customerName,
        type: "Credit",
        amount: creditVal,
        reason: `Ticket ${ticket.ticketCode} Resolution Credit`,
        orderId: ticket.orderId,
        actorName: req.user?.name || "Admin",
      });
      ticket.creditAmount = creditVal;
    }

    await ticket.save();
    await recordAudit({
      action: `TICKET_${ticket.status.toUpperCase().replace(/\s+/g, "_")}`,
      req,
      target: ticket.ticketCode,
      details: ticket.adminReply || ticket.category,
    });
    broadcastEvent("ticket:updated", {
      ticketCode: ticket.ticketCode,
      orderId: ticket.orderId,
      status: ticket.status,
    });
    dispatchWebhooks("ticket:updated", {
      ticketCode: ticket.ticketCode,
      orderId: ticket.orderId,
      status: ticket.status,
    });

    res.json(ticket);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
