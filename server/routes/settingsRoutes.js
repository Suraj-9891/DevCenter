const express = require("express");
const { getSettings, getPublicSchedule, updateSettings } = require("../controllers/settingsController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/public-schedule", getPublicSchedule);
router.get("/", protect, getSettings);
router.put("/", protect, admin, updateSettings);

module.exports = router;
