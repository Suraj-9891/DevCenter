const express = require("express");
const {
  getDeliveryBoys,
  getAllUsers,
  createUser,
  updateUser,
  updateMyAvailability,
  updateDutyStatus,
  getShiftLogs,
  submitShiftChecklist,
  clockInShift,
  clockOutShift,
  updateMyLocation,
  updateMyProfile,
  getRiderPerformance,
  deleteUser,
} = require("../controllers/userController");

const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

// Rider / User self-service updates & shift attendance
router.put("/availability", protect, updateMyAvailability);
router.put("/duty-status", protect, updateDutyStatus);
router.get("/shifts", protect, getShiftLogs);
router.post("/shift-checklist", protect, submitShiftChecklist);
router.post("/shifts/clock-in", protect, clockInShift);
router.post("/shifts/clock-out", protect, clockOutShift);
router.put("/location", protect, updateMyLocation);
router.put("/profile", protect, updateMyProfile);

// Admin delivery-boy list & scorecard
router.get("/delivery-boys", protect, admin, getDeliveryBoys);
router.get("/performance", protect, admin, getRiderPerformance);

// Admin User Management
router.get("/", protect, admin, getAllUsers);
router.post("/", protect, admin, createUser);
router.put("/:id", protect, admin, updateUser);
router.delete("/:id", protect, admin, deleteUser);

module.exports = router;
