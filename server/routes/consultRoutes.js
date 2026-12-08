const express = require("express");
const { getConsults, createPublicConsult, resolveConsult } = require("../controllers/consultController");
const { protect, admin } = require("../middlewares/authMiddleware");
const { createRateLimiter } = require("../middlewares/rateLimiter");

const publicLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 20 });
const router = express.Router();

router.post("/public", publicLimiter, createPublicConsult);
router.get("/", protect, admin, getConsults);
router.put("/:id/resolve", protect, admin, resolveConsult);

module.exports = router;
