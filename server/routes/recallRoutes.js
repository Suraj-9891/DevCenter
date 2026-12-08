const express = require("express");
const {
  getRecalls,
  createRecall,
  updateRecallStatus,
  deleteRecall,
} = require("../controllers/recallController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/", protect, admin, getRecalls);
router.post("/", protect, admin, createRecall);
router.put("/:id/status", protect, admin, updateRecallStatus);
router.delete("/:id", protect, admin, deleteRecall);

module.exports = router;
