const mongoose = require("mongoose");
const User = require("../models/User");
const Order = require("../models/Order");
const DeliveryRecord = require("../models/DeliveryRecord");
const ShiftLog = require("../models/ShiftLog");

const VALID_VEHICLES = ["Bike", "Scooter", "Van", "EV", "Other"];

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  isAvailable: user.isAvailable !== false,
  lastActiveAt: user.lastActiveAt,
  phone: user.phone || "",
  vehicleType: user.vehicleType || "Bike",
  vehicleNumber: user.vehicleNumber || "",
  serviceZone: user.serviceZone || "",
  commissionPerDelivery: user.commissionPerDelivery ?? 30,
  urgentBonus: user.urgentBonus ?? 15,
  licenseNumber: user.licenseNumber || "",
  licenseExpiry: user.licenseExpiry || null,
  insuranceExpiry: user.insuranceExpiry || null,
  backgroundVerified: Boolean(user.backgroundVerified),
  safetyScore: user.safetyScore ?? 100,
  emergencyContact: user.emergencyContact || "",
  kycVerified: Boolean(user.kycVerified),
  currentLocation: user.currentLocation || null,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

// Get all delivery boys
exports.getDeliveryBoys = async (req, res) => {
  try {
    const deliveryBoys = await User.find({ role: "delivery" }).select(
      "name email isAvailable lastActiveAt phone vehicleType vehicleNumber serviceZone licenseNumber licenseExpiry insuranceExpiry backgroundVerified safetyScore emergencyContact kycVerified currentLocation"
    );
    res.json(deliveryBoys);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET ALL USERS (Admin + Delivery)
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password").sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// CREATE USER (Admin)
exports.createUser = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    const normalizedEmail = email?.trim().toLowerCase();

    if (!name?.trim() || !normalizedEmail || !password) {
      return res
        .status(400)
        .json({ message: "Name, email, and password are required" });
    }

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res
        .status(400)
        .json({ message: "A user with this email already exists" });
    }

    const user = new User({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: role === "admin" ? "admin" : "delivery",
      phone: req.body.phone?.toString().trim() || "",
      vehicleType: VALID_VEHICLES.includes(req.body.vehicleType)
        ? req.body.vehicleType
        : "Bike",
      vehicleNumber: req.body.vehicleNumber?.toString().trim() || "",
      serviceZone: req.body.serviceZone?.toString().trim() || "",
      licenseNumber: req.body.licenseNumber?.toString().trim() || "",
      licenseExpiry: req.body.licenseExpiry ? new Date(req.body.licenseExpiry) : null,
      insuranceExpiry: req.body.insuranceExpiry ? new Date(req.body.insuranceExpiry) : null,
      backgroundVerified: Boolean(req.body.backgroundVerified),
      safetyScore: req.body.safetyScore !== undefined ? Math.min(100, Math.max(0, Number(req.body.safetyScore) || 100)) : 100,
      emergencyContact: req.body.emergencyContact?.toString().trim() || "",
      kycVerified: Boolean(req.body.kycVerified),
    });

    const savedUser = await user.save();
    res.status(201).json(sanitizeUser(savedUser));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// UPDATE USER
exports.updateUser = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (req.body.email) {
      const normalizedEmail = req.body.email.trim().toLowerCase();
      const duplicate = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: user._id },
      });
      if (duplicate) {
        return res
          .status(400)
          .json({ message: "Email is already in use by another account" });
      }
      user.email = normalizedEmail;
    }

    user.name = req.body.name?.trim() || user.name;
    if (req.body.role === "admin" || req.body.role === "delivery") {
      user.role = req.body.role;
    }

    if (typeof req.body.isAvailable === "boolean") {
      user.isAvailable = req.body.isAvailable;
    }

    if (req.body.phone !== undefined) user.phone = req.body.phone.toString().trim();
    if (VALID_VEHICLES.includes(req.body.vehicleType)) {
      user.vehicleType = req.body.vehicleType;
    }
    if (req.body.vehicleNumber !== undefined) {
      user.vehicleNumber = req.body.vehicleNumber.toString().trim();
    }
    if (req.body.serviceZone !== undefined) {
      user.serviceZone = req.body.serviceZone.toString().trim();
    }
    if (req.body.licenseNumber !== undefined) {
      user.licenseNumber = req.body.licenseNumber.toString().trim();
    }
    if (req.body.licenseExpiry !== undefined) {
      user.licenseExpiry = req.body.licenseExpiry ? new Date(req.body.licenseExpiry) : null;
    }
    if (req.body.emergencyContact !== undefined) {
      user.emergencyContact = req.body.emergencyContact.toString().trim();
    }
    if (req.body.commissionPerDelivery !== undefined) {
      user.commissionPerDelivery = Math.max(0, Number(req.body.commissionPerDelivery) || 30);
    }
    if (req.body.urgentBonus !== undefined) {
      user.urgentBonus = Math.max(0, Number(req.body.urgentBonus) || 15);
    }
    if (req.body.licenseNumber !== undefined) {
      user.licenseNumber = req.body.licenseNumber.toString().trim();
    }
    if (req.body.licenseExpiry !== undefined) {
      user.licenseExpiry = req.body.licenseExpiry ? new Date(req.body.licenseExpiry) : null;
    }
    if (req.body.emergencyContact !== undefined) {
      user.emergencyContact = req.body.emergencyContact.toString().trim();
    }
    if (typeof req.body.kycVerified === "boolean") {
      user.kycVerified = req.body.kycVerified;
    }
    if (req.body.insuranceExpiry !== undefined) {
      user.insuranceExpiry = req.body.insuranceExpiry ? new Date(req.body.insuranceExpiry) : null;
    }
    if (typeof req.body.backgroundVerified === "boolean") {
      user.backgroundVerified = req.body.backgroundVerified;
    }
    if (req.body.safetyScore !== undefined) {
      user.safetyScore = Math.min(100, Math.max(0, Number(req.body.safetyScore) || 100));
    }

    if (req.body.password && req.body.password.trim()) {
      user.password = req.body.password;
    }

    const updated = await user.save();
    res.json(sanitizeUser(updated));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// UPDATE LOGGED-IN USER AVAILABILITY + RECORD SHIFT ATTENDANCE
exports.updateMyAvailability = async (req, res) => {
  try {
    const isAvailable = Boolean(req.body.isAvailable);
    const now = new Date();
    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { isAvailable, lastActiveAt: now },
      { new: true }
    ).select("_id name email role isAvailable lastActiveAt");

    if (!updated) {
      return res.status(404).json({ message: "User not found" });
    }

    const openShift = await ShiftLog.findOne({ rider: req.user._id, endedAt: null }).sort({
      startedAt: -1,
    });

    if (isAvailable && !openShift) {
      await ShiftLog.create({ rider: req.user._id, startedAt: now });
    } else if (!isAvailable && openShift) {
      openShift.endedAt = now;
      openShift.durationMinutes = Math.max(
        1,
        Math.round((now.getTime() - new Date(openShift.startedAt).getTime()) / 60000)
      );
      await openShift.save();
    }

    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET RIDER SHIFT ATTENDANCE LOGS
exports.getShiftLogs = async (req, res) => {
  try {
    const targetRider =
      req.user.role === "admin" && req.query.riderId
        ? req.query.riderId
        : req.user.role === "admin"
          ? null
          : req.user._id;

    const filter = targetRider ? { rider: targetRider } : {};
    const shifts = await ShiftLog.find(filter)
      .populate("rider", "name email")
      .sort({ startedAt: -1 })
      .limit(50);

    res.json(shifts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.submitShiftChecklist = async (req, res) => {
  try {
    const { thermalBoxReady, icePacksCount, batteryOk, helmetWorn, odometerStartKm } = req.body || {};
    const checklist = {
      thermalBoxReady: Boolean(thermalBoxReady),
      icePacksCount: Math.max(0, Number(icePacksCount) || 0),
      batteryOk: Boolean(batteryOk),
      helmetWorn: Boolean(helmetWorn),
      odometerStartKm: Math.max(0, Number(odometerStartKm) || 0),
      completedAt: new Date(),
    };

    let shift = await ShiftLog.findOne({ rider: req.user._id, endedAt: null }).sort({ startedAt: -1 });
    if (!shift) {
      shift = await ShiftLog.create({
        rider: req.user._id,
        startedAt: new Date(),
        preShiftChecklist: checklist,
      });
    } else {
      shift.preShiftChecklist = checklist;
      await shift.save();
    }
    res.json(shift);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GEO-STAMPED SHIFT CLOCK-IN & CLOCK-OUT
exports.clockInShift = async (req, res) => {
  try {
    const existing = await ShiftLog.findOne({ rider: req.user._id, endedAt: null }).sort({ startedAt: -1 });
    if (existing) {
      return res.json(existing);
    }
    const { lat, lng } = req.body || {};
    const shift = await ShiftLog.create({
      rider: req.user._id,
      startedAt: new Date(),
      clockInGeo: {
        lat: lat != null && !Number.isNaN(Number(lat)) ? Number(lat) : null,
        lng: lng != null && !Number.isNaN(Number(lng)) ? Number(lng) : null,
      },
    });
    res.status(201).json(shift);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.clockOutShift = async (req, res) => {
  try {
    const shift = await ShiftLog.findOne({ rider: req.user._id, endedAt: null }).sort({ startedAt: -1 });
    if (!shift) {
      return res.status(404).json({ message: "No active clocked-in shift found" });
    }
    const now = new Date();
    const { lat, lng } = req.body || {};
    shift.endedAt = now;
    shift.durationMinutes = Math.max(1, Math.round((now - shift.startedAt) / 60000));
    shift.clockOutGeo = {
      lat: lat != null && !Number.isNaN(Number(lat)) ? Number(lat) : null,
      lng: lng != null && !Number.isNaN(Number(lng)) ? Number(lng) : null,
    };
    await shift.save();
    res.json(shift);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// UPDATE LOGGED-IN USER GPS LOCATION
exports.updateMyLocation = async (req, res) => {
  try {
    const lat = Number(req.body.lat);
    const lng = Number(req.body.lng);

    if (
      Number.isNaN(lat) ||
      Number.isNaN(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      return res.status(400).json({ message: "Valid GPS latitude and longitude are required" });
    }

    const updated = await User.findByIdAndUpdate(
      req.user._id,
      {
        currentLocation: { lat, lng, updatedAt: new Date() },
        lastActiveAt: new Date(),
      },
      { new: true }
    ).select("_id name currentLocation lastActiveAt");

    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// UPDATE LOGGED-IN USER OWN PROFILE & PASSWORD
exports.updateMyProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (req.body.name?.trim()) user.name = req.body.name.trim();
    if (req.body.phone !== undefined) user.phone = req.body.phone.toString().trim();
    if (VALID_VEHICLES.includes(req.body.vehicleType)) {
      user.vehicleType = req.body.vehicleType;
    }
    if (req.body.vehicleNumber !== undefined) {
      user.vehicleNumber = req.body.vehicleNumber.toString().trim();
    }
    if (req.body.serviceZone !== undefined) {
      user.serviceZone = req.body.serviceZone.toString().trim();
    }
    if (req.body.licenseNumber !== undefined) {
      user.licenseNumber = req.body.licenseNumber.toString().trim();
    }
    if (req.body.licenseExpiry !== undefined) {
      user.licenseExpiry = req.body.licenseExpiry ? new Date(req.body.licenseExpiry) : null;
    }
    if (req.body.emergencyContact !== undefined) {
      user.emergencyContact = req.body.emergencyContact.toString().trim();
    }
    if (req.body.commissionPerDelivery !== undefined) {
      user.commissionPerDelivery = Math.max(0, Number(req.body.commissionPerDelivery) || 30);
    }
    if (req.body.urgentBonus !== undefined) {
      user.urgentBonus = Math.max(0, Number(req.body.urgentBonus) || 15);
    }
    if (req.body.licenseNumber !== undefined) {
      user.licenseNumber = req.body.licenseNumber.toString().trim();
    }
    if (req.body.licenseExpiry !== undefined) {
      user.licenseExpiry = req.body.licenseExpiry ? new Date(req.body.licenseExpiry) : null;
    }
    if (req.body.emergencyContact !== undefined) {
      user.emergencyContact = req.body.emergencyContact.toString().trim();
    }
    if (typeof req.body.kycVerified === "boolean") {
      user.kycVerified = req.body.kycVerified;
    }

    if (req.body.newPassword && req.body.newPassword.trim()) {
      if (!req.body.currentPassword) {
        return res
          .status(400)
          .json({ message: "Current password is required to set a new password" });
      }
      const matches = await user.matchPassword(req.body.currentPassword);
      if (!matches) {
        return res.status(400).json({ message: "Current password is incorrect" });
      }
      user.password = req.body.newPassword.trim();
    }

    const updated = await user.save();
    res.json({ message: "Profile updated", user: sanitizeUser(updated) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ADMIN RIDER PERFORMANCE SCORECARD
exports.getRiderPerformance = async (req, res) => {
  try {
    const riders = await User.find({ role: "delivery" })
      .select("-password")
      .sort({ name: 1 });
    const orders = await Order.find({ assignedDeliveryBoy: { $ne: null } }).select(
      "assignedDeliveryBoy orderStatus totalAmount deliveredAt promisedBy customerRating"
    );
    const records = await DeliveryRecord.find({ paymentMethod: "COD", settled: false }).select(
      "deliveryBoy amount"
    );

    const scorecard = riders.map((rider) => {
      const rid = rider._id.toString();
      const myOrders = orders.filter((o) => o.assignedDeliveryBoy?.toString() === rid);
      const delivered = myOrders.filter((o) => o.orderStatus === "Delivered");
      const failed = myOrders.filter((o) => o.orderStatus === "Failed Attempt");
      const active = myOrders.filter((o) =>
        ["Assigned", "Out for Delivery"].includes(o.orderStatus)
      );

      let onTimeCount = 0;
      let slaEvaluated = 0;
      let ratingSum = 0;
      let ratingCount = 0;

      for (const o of delivered) {
        if (o.promisedBy && o.deliveredAt) {
          slaEvaluated++;
          if (new Date(o.deliveredAt) <= new Date(o.promisedBy)) onTimeCount++;
        }
        if (o.customerRating?.score) {
          ratingSum += o.customerRating.score;
          ratingCount++;
        }
      }

      const unsettledCod = records
        .filter((r) => r.deliveryBoy?.toString() === rid)
        .reduce((s, r) => s + (r.amount || 0), 0);

      return {
        _id: rider._id,
        name: rider.name,
        email: rider.email,
        phone: rider.phone || "",
        vehicleType: rider.vehicleType || "Bike",
        vehicleNumber: rider.vehicleNumber || "",
        serviceZone: rider.serviceZone || "",
        isAvailable: rider.isAvailable !== false,
        currentLocation: rider.currentLocation || null,
        totalAssigned: myOrders.length,
        activeCount: active.length,
        deliveredCount: delivered.length,
        failedCount: failed.length,
        onTimeRate: slaEvaluated > 0 ? Math.round((onTimeCount / slaEvaluated) * 100) : 100,
        avgRating: ratingCount > 0 ? Number((ratingSum / ratingCount).toFixed(2)) : null,
        ratingCount,
        unsettledCod,
      };
    });

    res.json(scorecard);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// DELETE USER
exports.deleteUser = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    if (req.user && req.user._id.toString() === req.params.id) {
      return res
        .status(400)
        .json({ message: "You cannot delete your own active admin account" });
    }

    const deleted = await User.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ message: "User deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// UPDATE RIDER DUTY / BREAK STATUS ("On Duty" | "On Break" | "Off Duty")
exports.updateDutyStatus = async (req, res) => {
  try {
    const allowed = ["On Duty", "On Break", "Off Duty"];
    const { dutyStatus, breakNote } = req.body || {};
    if (!allowed.includes(dutyStatus)) {
      return res.status(400).json({ message: "Invalid duty status" });
    }
    const isAvailable = dutyStatus === "On Duty";
    const updated = await User.findByIdAndUpdate(
      req.user._id,
      {
        dutyStatus,
        isAvailable,
        breakNote: dutyStatus === "On Break" ? (breakNote || "").toString().trim() : "",
        lastActiveAt: new Date(),
      },
      { new: true }
    ).select("-password");

    if (!updated) return res.status(404).json({ message: "User not found" });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
