const express = require("express");
const { getPowerLogs, createPowerLog, restorePowerLog } = require("../controllers/powerController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();
router.get("/", protect, admin, getPowerLogs);
router.post("/", protect, admin, createPowerLog);
router.put("/:id/restore", protect, admin, restorePowerLog);

module.exports = router;
