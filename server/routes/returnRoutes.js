const express = require("express");
const {
  createPublicReturn,
  getAllReturns,
  updateReturnRequest,
  getMyPickups,
  markReturnPickedUp,
} = require("../controllers/returnController");
const { protect, admin } = require("../middlewares/authMiddleware");
const { createRateLimiter } = require("../middlewares/rateLimiter");

const limiter = createRateLimiter({ windowMs: 60 * 1000, max: 25 });
const router = express.Router();

router.post("/public/:orderId", limiter, createPublicReturn);
router.get("/my", protect, getMyPickups);
router.put("/:id/pickup", protect, markReturnPickedUp);
router.get("/", protect, admin, getAllReturns);
router.put("/:id", protect, admin, updateReturnRequest);

module.exports = router;
