const mongoose = require("mongoose");
const HubBranch = require("../models/HubBranch");

exports.getBranches = async (req, res) => {
  try {
    const branches = await HubBranch.find().sort({ code: 1 });
    res.json(branches);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createBranch = async (req, res) => {
  try {
    const { code, name, city, address, managerName, phone } = req.body;
    if (!code?.trim() || !name?.trim()) {
      return res.status(400).json({ message: "Branch code and name are required" });
    }
    const cleanCode = code.trim().toUpperCase();
    const exists = await HubBranch.findOne({ code: cleanCode });
    if (exists) return res.status(400).json({ message: "Branch code already exists" });

    const branch = await HubBranch.create({
      code: cleanCode,
      name: name.trim(),
      city: city?.trim() || "",
      address: address?.trim() || "",
      managerName: managerName?.trim() || "",
      phone: phone?.trim() || "",
    });
    res.status(201).json(branch);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteBranch = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid branch ID" });
    }
    const deleted = await HubBranch.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Branch not found" });
    res.json({ message: "Branch removed" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
