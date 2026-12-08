const mongoose = require("mongoose");
const ClinicAccount = require("../models/ClinicAccount");
const { recordAudit } = require("../middlewares/rateLimiter");

exports.getB2BAccounts = async (req, res) => {
  try {
    const accounts = await ClinicAccount.find().sort({ clinicName: 1 });
    res.json(accounts);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createB2BAccount = async (req, res) => {
  try {
    const { clinicName, contact, email, gstNumber, address, city, zipCode, creditLimit } = req.body;
    if (!clinicName?.trim() || !contact?.trim()) {
      return res.status(400).json({ message: "Clinic name and contact are required" });
    }

    const account = await ClinicAccount.create({
      clinicName: clinicName.trim(),
      contact: contact.trim(),
      email: email?.trim() || "",
      gstNumber: gstNumber?.trim().toUpperCase() || "",
      address: address?.trim() || "",
      city: city?.trim() || "",
      zipCode: zipCode?.trim() || "",
      creditLimit: Math.max(0, Number(creditLimit) || 50000),
    });
    res.status(201).json(account);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.recordB2BPayment = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid clinic account ID" });
    }
    const amount = Number(req.body?.amount);
    if (Number.isNaN(amount) || amount <= 0) {
      return res.status(400).json({ message: "Valid settlement payment amount (> 0) required" });
    }

    const account = await ClinicAccount.findById(req.params.id);
    if (!account) return res.status(404).json({ message: "Clinic account not found" });

    account.currentBalance = Math.max(0, (account.currentBalance || 0) - amount);
    account.lastSettledAt = new Date();
    await account.save();

    await recordAudit({
      action: "B2B_CREDIT_PAYMENT",
      req,
      target: account.clinicName,
      details: `Received ₹${amount} | Remaining Due ₹${account.currentBalance}`,
    });

    res.json({ message: "Payment recorded", account });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteB2BAccount = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid clinic account ID" });
    }
    const deleted = await ClinicAccount.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Clinic account not found" });
    res.json({ message: "Clinic account deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.addContractRate = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid clinic account ID" });
    }
    const { sku, medicineName, agreedUnitPrice, minQty } = req.body;
    if (!sku?.trim() || !medicineName?.trim() || agreedUnitPrice === undefined) {
      return res.status(400).json({ message: "SKU, medicine name, and agreed price are required" });
    }
    const account = await ClinicAccount.findById(req.params.id);
    if (!account) return res.status(404).json({ message: "Clinic account not found" });

    const cleanSku = sku.trim().toUpperCase();
    account.contractRates = (account.contractRates || []).filter((r) => r.sku !== cleanSku);
    account.contractRates.unshift({
      sku: cleanSku,
      medicineName: medicineName.trim(),
      agreedUnitPrice: Math.max(0, Number(agreedUnitPrice) || 0),
      minQty: Math.max(1, Number(minQty) || 1),
    });
    await account.save();
    res.json(account);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.removeContractRate = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid clinic account ID" });
    }
    const account = await ClinicAccount.findById(req.params.id);
    if (!account) return res.status(404).json({ message: "Clinic account not found" });
    const targetSku = (req.params.sku || "").toString().trim().toUpperCase();
    account.contractRates = (account.contractRates || []).filter((r) => r.sku !== targetSku);
    await account.save();
    res.json(account);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
