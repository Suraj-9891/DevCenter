const express = require("express");
const router = express.Router();
const { createOrder } = require("../controllers/paymentController");
const { protect } = require("../middlewares/authMiddleware");

// POST /api/payment/create-order
router.post("/create-order", protect, createOrder);

module.exports = router;
