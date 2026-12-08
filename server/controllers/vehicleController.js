const mongoose = require("mongoose");
const Vehicle = require("../models/Vehicle");
const FuelLog = require("../models/FuelLog");

exports.getMyVehicles = async (req, res) => {
  try {
    const list = await Vehicle.find({ assignedRider: req.user._id }).sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getVehicles = async (req, res) => {
  try {
    const vehicles = await Vehicle.find()
      .populate("assignedRider", "name email phone")
      .sort({ createdAt: -1 });
    res.json(vehicles);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createVehicle = async (req, res) => {
  try {
    const {
      plateNumber,
      vehicleType,
      modelName,
      assignedRider,
      insuranceExpiry,
      pucExpiry,
      currentOdometerKm,
      nextServiceKm,
      status,
    } = req.body;

    if (!plateNumber?.trim()) {
      return res.status(400).json({ message: "Plate number is required" });
    }

    const exists = await Vehicle.findOne({ plateNumber: plateNumber.trim().toUpperCase() });
    if (exists) {
      return res.status(400).json({ message: "Vehicle plate number already registered" });
    }

    const vehicle = await Vehicle.create({
      plateNumber: plateNumber.trim().toUpperCase(),
      vehicleType: ["Bike", "Scooter", "Van", "EV", "Other"].includes(vehicleType) ? vehicleType : "Bike",
      modelName: modelName?.trim() || "",
      assignedRider: assignedRider && mongoose.Types.ObjectId.isValid(assignedRider) ? assignedRider : null,
      insuranceExpiry: insuranceExpiry || null,
      pucExpiry: pucExpiry || null,
      currentOdometerKm: Math.max(0, Number(currentOdometerKm) || 0),
      nextServiceKm: Math.max(0, Number(nextServiceKm) || 5000),
      status: ["Active", "In Service", "Grounded"].includes(status) ? status : "Active",
    });

    await vehicle.populate("assignedRider", "name email phone");
    res.status(201).json(vehicle);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateVehicle = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid vehicle ID" });
    }
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) return res.status(404).json({ message: "Vehicle not found" });

    const { status, assignedRider, insuranceExpiry, pucExpiry, currentOdometerKm, nextServiceKm } = req.body;
    if (["Active", "In Service", "Grounded"].includes(status)) vehicle.status = status;
    if (assignedRider !== undefined) {
      vehicle.assignedRider =
        assignedRider && mongoose.Types.ObjectId.isValid(assignedRider) ? assignedRider : null;
    }
    if (insuranceExpiry !== undefined) vehicle.insuranceExpiry = insuranceExpiry || null;
    if (pucExpiry !== undefined) vehicle.pucExpiry = pucExpiry || null;
    if (currentOdometerKm !== undefined) vehicle.currentOdometerKm = Math.max(0, Number(currentOdometerKm) || 0);
    if (nextServiceKm !== undefined) vehicle.nextServiceKm = Math.max(0, Number(nextServiceKm) || 0);

    await vehicle.save();
    await vehicle.populate("assignedRider", "name email phone");
    res.json(vehicle);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.logVehicleService = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid vehicle ID" });
    }
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) return res.status(404).json({ message: "Vehicle not found" });

    const { note, cost, odometerKm } = req.body;
    if (!note?.trim()) return res.status(400).json({ message: "Maintenance note required" });

    const odo = Number(odometerKm);
    if (!Number.isNaN(odo) && odo > vehicle.currentOdometerKm) {
      vehicle.currentOdometerKm = odo;
    }

    vehicle.maintenanceLogs.unshift({
      note: note.trim(),
      cost: Math.max(0, Number(cost) || 0),
      odometerKm: Math.max(0, Number(odometerKm) || vehicle.currentOdometerKm),
      loggedBy: req.user?.name || "Admin",
    });

    await vehicle.save();
    await vehicle.populate("assignedRider", "name email phone");
    res.json(vehicle);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteVehicle = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid vehicle ID" });
    }
    const deleted = await Vehicle.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Vehicle not found" });
    res.json({ message: "Vehicle removed" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getFuelLogs = async (req, res) => {
  try {
    const filter = req.user.role === "admin" ? {} : { rider: req.user._id };
    const logs = await FuelLog.find(filter).sort({ createdAt: -1 }).limit(100);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createFuelLog = async (req, res) => {
  try {
    const { vehiclePlate, logType, odometerKm, amountPaid, stationName, receiptNote } = req.body;
    if (!vehiclePlate?.trim()) {
      return res.status(400).json({ message: "Vehicle plate is required" });
    }
    const log = await FuelLog.create({
      rider: req.user._id,
      riderName: req.user.name || "Rider",
      vehiclePlate: vehiclePlate.trim().toUpperCase(),
      logType: logType === "EV Battery Swap" ? "EV Battery Swap" : "Fuel Fill",
      odometerKm: Math.max(0, Number(odometerKm) || 0),
      amountPaid: Math.max(0, Number(amountPaid) || 0),
      stationName: (stationName || "").toString().trim(),
      receiptNote: (receiptNote || "").toString().trim(),
    });
    res.status(201).json(log);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteFuelLog = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid fuel log ID" });
    }
    const deleted = await FuelLog.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Fuel log not found" });
    res.json({ message: "Fuel log removed" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
