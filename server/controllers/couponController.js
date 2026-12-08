const mongoose = require("mongoose");
const Coupon = require("../models/Coupon");

exports.getCoupons = async (req, res) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    res.json(coupons);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createCoupon = async (req, res) => {
  try {
    const { code, discountType, discountValue, minOrderAmount, maxDiscount, expiresAt, isActive } =
      req.body;
    const cleanCode = code?.toString().trim().toUpperCase();
    if (!cleanCode) return res.status(400).json({ message: "Coupon code is required" });

    const exists = await Coupon.exists({ code: cleanCode });
    if (exists) return res.status(400).json({ message: "Coupon code already exists" });

    const coupon = await Coupon.create({
      code: cleanCode,
      discountType: discountType === "FLAT" ? "FLAT" : "PERCENT",
      discountValue: Math.max(1, Number(discountValue) || 10),
      minOrderAmount: Math.max(0, Number(minOrderAmount) || 0),
      maxDiscount: Math.max(0, Number(maxDiscount) || 0),
      expiresAt: expiresAt ? new Date(expiresAt) : null,
      isActive: isActive !== false,
    });
    res.status(201).json(coupon);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateCoupon = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid coupon ID" });
    }
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) return res.status(404).json({ message: "Coupon not found" });

    if (req.body.discountType === "FLAT" || req.body.discountType === "PERCENT") {
      coupon.discountType = req.body.discountType;
    }
    if (req.body.discountValue !== undefined) {
      coupon.discountValue = Math.max(1, Number(req.body.discountValue) || 1);
    }
    if (req.body.minOrderAmount !== undefined) {
      coupon.minOrderAmount = Math.max(0, Number(req.body.minOrderAmount) || 0);
    }
    if (req.body.maxDiscount !== undefined) {
      coupon.maxDiscount = Math.max(0, Number(req.body.maxDiscount) || 0);
    }
    if (req.body.expiresAt !== undefined) {
      coupon.expiresAt = req.body.expiresAt ? new Date(req.body.expiresAt) : null;
    }
    if (typeof req.body.isActive === "boolean") coupon.isActive = req.body.isActive;

    const updated = await coupon.save();
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteCoupon = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid coupon ID" });
    }
    const deleted = await Coupon.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Coupon not found" });
    res.json({ message: "Coupon deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.validateCoupon = async (req, res) => {
  try {
    const cleanCode = req.body?.code?.toString().trim().toUpperCase();
    const orderAmount = Math.max(0, Number(req.body?.orderAmount) || 0);
    if (!cleanCode) return res.status(400).json({ message: "Coupon code is required" });

    const coupon = await Coupon.findOne({ code: cleanCode, isActive: true });
    if (!coupon) return res.status(404).json({ message: "Invalid or inactive coupon code" });

    if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
      return res.status(400).json({ message: "Coupon has expired" });
    }
    if (orderAmount < coupon.minOrderAmount) {
      return res.status(400).json({
        message: `Minimum order amount ₹${coupon.minOrderAmount} required for ${coupon.code}`,
      });
    }

    let discountAmount =
      coupon.discountType === "FLAT"
        ? coupon.discountValue
        : (orderAmount * coupon.discountValue) / 100;

    if (coupon.maxDiscount > 0) {
      discountAmount = Math.min(discountAmount, coupon.maxDiscount);
    }
    discountAmount = Math.min(orderAmount, Math.round(discountAmount));

    res.json({
      valid: true,
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      discountAmount,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
