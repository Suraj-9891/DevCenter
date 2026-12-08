const express = require("express");
const {
  getCoolingPrep,
  createCoolingUnit,
  updateCoolingStage,
} = require("../controllers/coolingPrepController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();
router.get("/", protect, admin, getCoolingPrep);
router.post("/", protect, admin, createCoolingUnit);
router.put("/:id/stage", protect, admin, updateCoolingStage);

module.exports = router;
