const express = require("express");
const {
  createPublicReferral,
  getReferrals,
  creditReferralReward,
} = require("../controllers/referralController");
const { protect, admin } = require("../middlewares/authMiddleware");
const { createRateLimiter } = require("../middlewares/rateLimiter");

const referralLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 20 });
const router = express.Router();

router.post("/public", referralLimiter, createPublicReferral);
router.get("/", protect, admin, getReferrals);
router.post("/:id/credit", protect, admin, creditReferralReward);

module.exports = router;
