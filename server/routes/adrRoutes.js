const express = require("express");
const { getAdrReports, createAdrReport, updateAdrReport } = require("../controllers/adrController");
const { protect, admin } = require("../middlewares/authMiddleware");
const { createRateLimiter } = require("../middlewares/rateLimiter");

const publicLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 20 });
const router = express.Router();

router.post("/public", publicLimiter, createAdrReport);
router.get("/", protect, admin, getAdrReports);
router.post("/", protect, admin, createAdrReport);
router.put("/:id", protect, admin, updateAdrReport);

module.exports = router;
