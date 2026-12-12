const express = require("express");
const {
  getQuotas,
  createQuota,
  consumeQuota,
  updateQuota,
  deleteQuota,
} = require("../controllers/quotaController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/", protect, admin, getQuotas);
router.post("/", protect, admin, createQuota);
router.patch("/:id/consume", protect, admin, consumeQuota);
router.put("/:id", protect, admin, updateQuota);
router.delete("/:id", protect, admin, deleteQuota);

module.exports = router;
