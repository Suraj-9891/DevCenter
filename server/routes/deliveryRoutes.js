const express = require("express");
const {
  verifyCode,
  completeDelivery,
  markDeliveryFailed,
  getMyDeliveryRecords,
  getMyEarningsSummary,
  getAllSettlements,
  settleRecord,
  settleAllForRider,
  createExpenseClaim,
  getExpenseClaims,
  reviewExpenseClaim,
  getRiderLeaderboard,
  getVaultEntries,
  createVaultEntry,
  notifyArrival,
  getMyBagTempLogs,
  logBagTemp,
  getCodDeposits,
  createCodDeposit,
  verifyCodDeposit,
  rtoHandover,
  getFloatRequests,
  createFloatRequest,
  resolveFloatRequest,
  logContactAttempt,
  pickupScanOrder,
  getMyPerformance,
  getMyCredentials,
  getMyRentals,
  pickupMyRental,
  getRiderBriefing,
  pickupScanBatch,
  getMyAdjustments,
  reportDeliveryDelay,
} = require("../controllers/deliveryController");

const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

// Delivery Boy Flow
router.post("/verify", protect, verifyCode);
router.post("/complete", protect, completeDelivery);
router.post("/fail", protect, markDeliveryFailed);
router.get("/records", protect, getMyDeliveryRecords);
router.get("/earnings-summary", protect, getMyEarningsSummary);
router.post("/notify-arrival", protect, notifyArrival);
router.get("/bag-temp", protect, getMyBagTempLogs);
router.post("/bag-temp", protect, logBagTemp);
router.get("/cod-deposits", protect, getCodDeposits);
router.post("/cod-deposits", protect, createCodDeposit);
router.put("/cod-deposits/:id/verify", protect, admin, verifyCodDeposit);
router.post("/rto-handover", protect, rtoHandover);
router.get("/float-requests", protect, getFloatRequests);
router.post("/float-requests", protect, createFloatRequest);
router.put("/float-requests/:id/resolve", protect, admin, resolveFloatRequest);

// Batch 14 Rider Execution & Field Insights
router.post("/contact-attempt", protect, logContactAttempt);
router.post("/pickup-scan", protect, pickupScanOrder);
router.post("/pickup-scan-batch", protect, pickupScanBatch);
router.post("/report-delay", protect, reportDeliveryDelay);
router.get("/my-adjustments", protect, getMyAdjustments);
router.get("/my-performance", protect, getMyPerformance);
router.get("/my-credentials", protect, getMyCredentials);
router.get("/my-rentals", protect, getMyRentals);
router.put("/my-rentals/:id/pickup", protect, pickupMyRental);
router.get("/briefing", protect, getRiderBriefing);

// Rider Expenses & Claims
router.post("/expenses", protect, createExpenseClaim);
router.get("/expenses", protect, getExpenseClaims);
router.put("/expenses/:id", protect, admin, reviewExpenseClaim);

// Rider Leaderboard & Vault Drawer
router.get("/leaderboard", protect, getRiderLeaderboard);
router.get("/vault", protect, admin, getVaultEntries);
router.post("/vault", protect, admin, createVaultEntry);

// Admin COD Settlement & Reconciliation
router.get("/settlements", protect, admin, getAllSettlements);
router.put("/settle/:id", protect, admin, settleRecord);
router.put("/settle-all/:deliveryBoyId", protect, admin, settleAllForRider);

module.exports = router;
