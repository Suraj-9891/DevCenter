const express = require("express");
const {
  createLeaveRequest,
  getMyLeaves,
  getAllLeaves,
  reviewLeave,
} = require("../controllers/leaveController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.post("/", protect, createLeaveRequest);
router.get("/my", protect, getMyLeaves);
router.get("/", protect, admin, getAllLeaves);
router.put("/:id", protect, admin, reviewLeave);

module.exports = router;
