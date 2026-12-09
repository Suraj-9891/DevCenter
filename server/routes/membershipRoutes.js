const express = require("express");
const {
  getMemberships,
  createMembership,
  toggleMembershipStatus,
  deleteMembership,
} = require("../controllers/membershipController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();
router.get("/", protect, admin, getMemberships);
router.post("/", protect, admin, createMembership);
router.put("/:id/toggle", protect, admin, toggleMembershipStatus);
router.delete("/:id", protect, admin, deleteMembership);

module.exports = router;
