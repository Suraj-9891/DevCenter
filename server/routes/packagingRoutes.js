const express = require("express");
const {
  getPackagingProfiles,
  createPackagingProfile,
  updatePackagingProfile,
  deletePackagingProfile,
} = require("../controllers/packagingController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/", protect, admin, getPackagingProfiles);
router.post("/", protect, admin, createPackagingProfile);
router.put("/:id", protect, admin, updatePackagingProfile);
router.delete("/:id", protect, admin, deletePackagingProfile);

module.exports = router;
