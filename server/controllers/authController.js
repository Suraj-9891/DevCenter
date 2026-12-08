const jwt = require("jsonwebtoken");
const User = require("../models/User");
const generateToken = require("../utils/generateToken");
const { recordAudit } = require("../middlewares/rateLimiter");

// Register User (Admin / Delivery Boy)
exports.registerUser = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    const normalizedEmail = email?.trim().toLowerCase();

    if (!name?.trim() || !normalizedEmail || !password) {
      return res.status(400).json({ message: "Name, email, and password are required" });
    }

    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return res.status(400).json({ message: "User already exists" });
    }

    // Prevent unauthenticated privilege escalation to admin unless no admin exists yet
    let assignedRole = "delivery";
    if (role === "admin") {
      const adminExists = await User.exists({ role: "admin" });
      if (!adminExists) {
        assignedRole = "admin";
      } else if (req.headers.authorization?.startsWith("Bearer")) {
        try {
          const decoded = jwt.verify(
            req.headers.authorization.split(" ")[1],
            process.env.JWT_SECRET
          );
          const caller = await User.findById(decoded.id).select("role");
          if (caller?.role === "admin") {
            assignedRole = "admin";
          }
        } catch {
          assignedRole = "delivery";
        }
      }
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: assignedRole,
    });

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isAvailable: user.isAvailable,
      phone: user.phone || "",
      vehicleType: user.vehicleType || "Bike",
      vehicleNumber: user.vehicleNumber || "",
      serviceZone: user.serviceZone || "",
      token: generateToken(user._id, user.role),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Login User
exports.loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email?.trim().toLowerCase();

    if (!normalizedEmail || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ email: normalizedEmail });

    if (user && (await user.matchPassword(password))) {
      await recordAudit({
        action: "LOGIN_SUCCESS",
        req,
        user,
        target: user.email,
        details: `Authenticated as ${user.role}`,
      });
      return res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isAvailable: user.isAvailable !== false,
        phone: user.phone || "",
        vehicleType: user.vehicleType || "Bike",
        vehicleNumber: user.vehicleNumber || "",
        serviceZone: user.serviceZone || "",
        token: generateToken(user._id, user.role),
      });
    }

    await recordAudit({
      action: "LOGIN_FAILED",
      req,
      target: normalizedEmail,
      details: "Invalid credentials",
    });
    return res.status(401).json({ message: "Invalid email or password" });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
