const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ["admin", "delivery"],
      default: "delivery",
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    dutyStatus: {
      type: String,
      enum: ["On Duty", "On Break", "Off Duty"],
      default: "On Duty",
    },
    breakNote: {
      type: String,
      trim: true,
      default: "",
    },
    lastActiveAt: {
      type: Date,
      default: Date.now,
    },
    phone: {
      type: String,
      trim: true,
      default: "",
    },
    vehicleType: {
      type: String,
      enum: ["Bike", "Scooter", "Van", "EV", "Other"],
      default: "Bike",
    },
    vehicleNumber: {
      type: String,
      trim: true,
      default: "",
    },
    serviceZone: {
      type: String,
      trim: true,
      default: "",
    },
    branchCode: {
      type: String,
      trim: true,
      uppercase: true,
      default: "MAIN",
    },
    commissionPerDelivery: {
      type: Number,
      default: 30,
      min: 0,
    },
    urgentBonus: {
      type: Number,
      default: 15,
      min: 0,
    },
    licenseNumber: {
      type: String,
      trim: true,
      default: "",
    },
    licenseExpiry: {
      type: Date,
      default: null,
    },
    insuranceExpiry: {
      type: Date,
      default: null,
    },
    backgroundVerified: {
      type: Boolean,
      default: false,
    },
    safetyScore: {
      type: Number,
      default: 100,
      min: 0,
      max: 100,
    },
    emergencyContact: {
      type: String,
      trim: true,
      default: "",
    },
    kycVerified: {
      type: Boolean,
      default: false,
    },
    currentLocation: {
      lat: { type: Number },
      lng: { type: Number },
      updatedAt: { type: Date },
    },
  },
  { timestamps: true }
);

// Password hash before save (Mongoose 9 async hook without next callback)
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Password compare
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model("User", userSchema);
