const express = require("express");
const {
  createOrder,
  createPublicOrderRequest,
  approveOrderRequest,
  bulkCreateOrders,
  autoAssignOrders,
  bulkAssignOrders,
  getBundleSuggestions,
  getCustomerDirectory,
  updateOrder,
  cancelOrder,
  rescheduleOrder,
  rescheduleOrderPublic,
  addOrderNote,
  requestOrderCallback,
  resendOrderOtp,
  trackOrderPublic,
  trackOrdersByPhone,
  rateDeliveredOrder,
  proposeSubstitution,
  respondSubstitutionPublic,
  verifyOrderRx,
  sealOrderPackage,
  getRxVaultOrders,
  assignOrder,
  getAllOrders,
  getMyOrders,
  updateOrderUrgency,
  getPatientMonthlyStatement,
} = require("../controllers/orderController");

const { protect, admin } = require("../middlewares/authMiddleware");
const { createRateLimiter } = require("../middlewares/rateLimiter");

const publicWriteLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 30 });
const router = express.Router();

// Public Order Request, Tracking, Reschedule & Callback
router.post("/public-request", publicWriteLimiter, createPublicOrderRequest);
router.post("/track-by-phone", publicWriteLimiter, trackOrdersByPhone);
router.get("/track/:orderId", trackOrderPublic);
router.post("/track/:orderId/rating", publicWriteLimiter, rateDeliveredOrder);
router.post("/track/:orderId/reschedule", publicWriteLimiter, rescheduleOrderPublic);
router.post("/track/:orderId/callback", publicWriteLimiter, requestOrderCallback);
router.post("/track/:orderId/substitution", publicWriteLimiter, respondSubstitutionPublic);

// Delivery Boy & Shared Order Collaboration
router.get("/my", protect, getMyOrders);
router.put("/:orderId/reschedule", protect, rescheduleOrder);
router.post("/:orderId/notes", protect, addOrderNote);

// Admin Routes (keep specific routes before :orderId)
router.get("/rx-vault", protect, admin, getRxVaultOrders);
router.get("/patient-statement", protect, admin, getPatientMonthlyStatement);
router.get("/customers", protect, admin, getCustomerDirectory);
router.get("/bundle-suggestions", protect, admin, getBundleSuggestions);
router.post("/bulk", protect, admin, bulkCreateOrders);
router.post("/auto-assign", protect, admin, autoAssignOrders);
router.put("/bulk-assign", protect, admin, bulkAssignOrders);
router.put("/assign", protect, admin, assignOrder);
router.post("/", protect, admin, createOrder);
router.get("/", protect, admin, getAllOrders);
router.put("/:orderId/approve", protect, admin, approveOrderRequest);
router.put("/:orderId/substitution", protect, admin, proposeSubstitution);
router.put("/:orderId/rx-verify", protect, admin, verifyOrderRx);
router.put("/:orderId/seal", protect, admin, sealOrderPackage);
router.put("/:orderId/urgency", protect, admin, updateOrderUrgency);
router.post("/:orderId/resend-otp", protect, admin, resendOrderOtp);
router.put("/:orderId/cancel", protect, admin, cancelOrder);
router.put("/:orderId", protect, admin, updateOrder);

module.exports = router;
