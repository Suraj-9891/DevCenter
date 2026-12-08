const mongoose = require("mongoose");
const ReferralRecord = require("../models/ReferralRecord");
const Order = require("../models/Order");
const { adjustWalletInternal, normalizeContact } = require("./walletController");
const { recordAudit } = require("../middlewares/rateLimiter");

exports.createPublicReferral = async (req, res) => {
  try {
    const { orderId, referrerName, referrerContact, refereeName, refereeContact } = req.body;

    let resolvedName = (referrerName || "").toString().trim();
    let resolvedContact = normalizeContact(referrerContact);
    let sourceOrderId = (orderId || "").toString().trim();

    if (sourceOrderId) {
      const escaped = sourceOrderId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const order = await Order.findOne({ orderId: { $regex: new RegExp(`^${escaped}$`, "i") } });
      if (order) {
        if (!resolvedName) resolvedName = order.customerName || "Valued Customer";
        if (!resolvedContact) resolvedContact = normalizeContact(order.contact || order.customerPhone);
        sourceOrderId = order.orderId;
      }
    }

    if (!resolvedName || !resolvedContact) {
      return res
        .status(400)
        .json({ message: "Referrer name and valid contact phone are required" });
    }

    const code = `REF-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    const record = await ReferralRecord.create({
      code,
      referrerName: resolvedName,
      referrerContact: resolvedContact,
      refereeName: (refereeName || "").toString().trim(),
      refereeContact: normalizeContact(refereeContact),
      sourceOrderId,
      rewardAmount: 50,
      status: "Issued",
    });

    res.status(201).json({
      code: record.code,
      rewardAmount: record.rewardAmount,
      status: record.status,
      recordId: record._id,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getReferrals = async (req, res) => {
  try {
    const list = await ReferralRecord.find().sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.creditReferralReward = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid referral ID" });
    }
    const rec = await ReferralRecord.findById(req.params.id);
    if (!rec) return res.status(404).json({ message: "Referral record not found" });
    if (rec.status === "Credited") {
      return res.status(400).json({ message: "Referral reward has already been credited" });
    }

    const wallet = await adjustWalletInternal({
      contact: rec.referrerContact,
      customerName: rec.referrerName,
      type: "Credit",
      amount: rec.rewardAmount || 50,
      reason: `Referral Bonus (${rec.code})`,
      orderId: rec.sourceOrderId || "",
      actorName: req.user?.name || "Admin",
    });

    rec.status = "Credited";
    rec.creditedAt = new Date();
    rec.creditedBy = req.user?.name || "Admin";
    await rec.save();

    await recordAudit({
      action: "REFERRAL_CREDITED",
      req,
      target: rec.code,
      details: `Credited ₹${rec.rewardAmount} to ${rec.referrerName} (${rec.referrerContact})`,
    });

    res.json({ record: rec, walletBalance: wallet.balance });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};
