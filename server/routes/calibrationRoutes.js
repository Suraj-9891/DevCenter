const express = require("express");
const {
  getCalibrations,
  createCalibration,
  deleteCalibration,
} = require("../controllers/calibrationController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/", protect, admin, getCalibrations);
router.post("/", protect, admin, createCalibration);
router.delete("/:id", protect, admin, deleteCalibration);

module.exports = router;
