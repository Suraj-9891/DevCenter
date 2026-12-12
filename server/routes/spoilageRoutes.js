const express = require("express");
const {
  getSpoilageClaims,
  createSpoilageClaim,
  updateSpoilageClaim,
  deleteSpoilageClaim,
} = require("../controllers/spoilageController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/", protect, admin, getSpoilageClaims);
router.post("/", protect, admin, createSpoilageClaim);
router.put("/:id", protect, admin, updateSpoilageClaim);
router.delete("/:id", protect, admin, deleteSpoilageClaim);

module.exports = router;
