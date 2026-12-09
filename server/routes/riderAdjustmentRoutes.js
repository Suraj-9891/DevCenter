const express = require("express");
const {
  getRiderAdjustments,
  createRiderAdjustment,
  waiveRiderAdjustment,
} = require("../controllers/riderAdjustmentController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();
router.get("/", protect, admin, getRiderAdjustments);
router.post("/", protect, admin, createRiderAdjustment);
router.put("/:id/waive", protect, admin, waiveRiderAdjustment);

module.exports = router;
