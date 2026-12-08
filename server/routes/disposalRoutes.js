const express = require("express");
const {
  getDisposals,
  createDisposal,
  updateDisposalStatus,
  deleteDisposal,
} = require("../controllers/disposalController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/", protect, admin, getDisposals);
router.post("/", protect, admin, createDisposal);
router.put("/:id/status", protect, admin, updateDisposalStatus);
router.delete("/:id", protect, admin, deleteDisposal);

module.exports = router;
