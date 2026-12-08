const express = require("express");
const {
  getDoctors,
  createDoctor,
  toggleDoctorVerified,
  deleteDoctor,
} = require("../controllers/doctorController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/", protect, admin, getDoctors);
router.post("/", protect, admin, createDoctor);
router.put("/:id/verify", protect, admin, toggleDoctorVerified);
router.delete("/:id", protect, admin, deleteDoctor);

module.exports = router;
