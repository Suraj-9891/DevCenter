const express = require("express");
const {
  getSubscriptions,
  createSubscription,
  toggleSubscription,
  deleteSubscription,
  triggerSubscriptionNow,
  runDueSubscriptions,
} = require("../controllers/subscriptionController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.post("/run-due", protect, admin, runDueSubscriptions);
router.post("/:id/run", protect, admin, triggerSubscriptionNow);
router.put("/:id/toggle", protect, admin, toggleSubscription);
router.get("/", protect, admin, getSubscriptions);
router.post("/", protect, admin, createSubscription);
router.delete("/:id", protect, admin, deleteSubscription);

module.exports = router;
