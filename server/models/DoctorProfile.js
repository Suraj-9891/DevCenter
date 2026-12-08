const mongoose = require("mongoose");

const doctorProfileSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
    },
    registrationNo: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    clinicName: {
      type: String,
      trim: true,
      default: "",
    },
    specialty: {
      type: String,
      trim: true,
      default: "General Medicine",
    },
    phone: {
      type: String,
      trim: true,
      default: "",
    },
    isVerified: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("DoctorProfile", doctorProfileSchema);
