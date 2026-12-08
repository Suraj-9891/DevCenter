const express = require("express");
const {
  getTransfers,
  createTransfer,
  updateTransferStatus,
  deleteTransfer,
} = require("../controllers/transferController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/", protect, admin, getTransfers);
router.post("/", protect, admin, createTransfer);
router.put("/:id/status", protect, admin, updateTransferStatus);
router.delete("/:id", protect, admin, deleteTransfer);

module.exports = router;
