const crypto = require("crypto");
const mongoose = require("mongoose");
const WebhookEndpoint = require("../models/WebhookEndpoint");
const { sendSingleWebhook } = require("../utils/webhookDispatcher");

exports.getWebhooks = async (req, res) => {
  try {
    const hooks = await WebhookEndpoint.find().sort({ createdAt: -1 });
    res.json(hooks);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createWebhook = async (req, res) => {
  try {
    const { name, targetUrl, secret, events } = req.body;
    if (!name?.trim() || !targetUrl?.trim()) {
      return res.status(400).json({ message: "Webhook name and target URL are required" });
    }
    const hook = await WebhookEndpoint.create({
      name: name.trim(),
      targetUrl: targetUrl.trim(),
      secret: secret?.trim() || crypto.randomBytes(16).toString("hex"),
      events: Array.isArray(events) && events.length ? events : ["order:created", "order:delivered"],
    });
    res.status(201).json(hook);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.testWebhook = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid webhook ID" });
    }
    const hook = await WebhookEndpoint.findById(req.params.id);
    if (!hook) return res.status(404).json({ message: "Webhook endpoint not found" });

    const result = await sendSingleWebhook(hook, "hubcenter:ping", {
      message: "HubCenter Webhook Verification Ping",
      webhookId: hook._id,
    });
    res.json({ result, webhook: hook });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteWebhook = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid webhook ID" });
    }
    const deleted = await WebhookEndpoint.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Webhook not found" });
    res.json({ message: "Webhook removed" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
