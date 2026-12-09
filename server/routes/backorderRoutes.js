const express = require("express");
const {
  getBackorders,
  createBackorder,
  updateBackorderStage,
  deleteBackorder,
} = require("../controllers/backorderController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();
router.get("/", protect, admin, getBackorders);
router.post("/", protect, admin, createBackorder);
router.put("/:id/stage", protect, admin, updateBackorderStage);
router.delete("/:id", protect, admin, deleteBackorder);

module.exports = router;
