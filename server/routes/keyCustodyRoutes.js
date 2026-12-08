const express = require("express");
const {
  getKeyCustodyLogs,
  createKeyCustody,
  returnKeyCustody,
  deleteKeyCustody,
} = require("../controllers/keyCustodyController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/", protect, admin, getKeyCustodyLogs);
router.post("/", protect, admin, createKeyCustody);
router.put("/:id/return", protect, admin, returnKeyCustody);
router.delete("/:id", protect, admin, deleteKeyCustody);

module.exports = router;
