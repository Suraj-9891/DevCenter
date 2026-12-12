const express = require("express");
const {
  getMyAssets,
  getAssets,
  createAsset,
  transferAsset,
  deleteAsset,
  returnAssetByRider,
} = require("../controllers/assetController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/my", protect, getMyAssets);
router.get("/", protect, admin, getAssets);
router.post("/", protect, admin, createAsset);
router.put("/:id/transfer", protect, admin, transferAsset);
router.put("/:id/rider-return", protect, returnAssetByRider);
router.delete("/:id", protect, admin, deleteAsset);

module.exports = router;
