const express = require("express");
const {
  getAdherencePlans,
  createAdherencePlan,
  markAdherenceReminded,
  deleteAdherencePlan,
} = require("../controllers/adherenceController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/", protect, admin, getAdherencePlans);
router.post("/", protect, admin, createAdherencePlan);
router.put("/:id/remind", protect, admin, markAdherenceReminded);
router.delete("/:id", protect, admin, deleteAdherencePlan);

module.exports = router;
