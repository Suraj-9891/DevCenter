const express = require("express");
const { getMyAssets, getAssets, createAsset, transferAsset, deleteAsset } = require("../controllers/assetController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/my", protect, getMyAssets);
router.get("/", protect, admin, getAssets);
router.post("/", protect, admin, createAsset);
router.put("/:id/transfer", protect, admin, transferAsset);
router.delete("/:id", protect, admin, deleteAsset);

module.exports = router;
