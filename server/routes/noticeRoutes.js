const express = require("express");
const {
  getActiveNotices,
  createNotice,
  deleteNotice,
} = require("../controllers/noticeController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/active", protect, getActiveNotices);
router.post("/", protect, admin, createNotice);
router.delete("/:id", protect, admin, deleteNotice);

module.exports = router;
