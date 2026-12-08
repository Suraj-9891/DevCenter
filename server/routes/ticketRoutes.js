const express = require("express");
const {
  createPublicTicket,
  getPublicTicketsForOrder,
  getAllTickets,
  updateTicket,
} = require("../controllers/ticketController");
const { protect, admin } = require("../middlewares/authMiddleware");
const { createRateLimiter } = require("../middlewares/rateLimiter");

const limiter = createRateLimiter({ windowMs: 60 * 1000, max: 25 });
const router = express.Router();

router.post("/public/:orderId", limiter, createPublicTicket);
router.get("/public/:orderId", getPublicTicketsForOrder);
router.get("/", protect, admin, getAllTickets);
router.put("/:id", protect, admin, updateTicket);

module.exports = router;
