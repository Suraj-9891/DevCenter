const express = require("express");
const {
  getInteractions,
  createInteraction,
  updateInteraction,
  screenOrderMedicines,
  deleteInteraction,
} = require("../controllers/interactionController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/", protect, admin, getInteractions);
router.post("/", protect, admin, createInteraction);
router.post("/check", protect, admin, screenOrderMedicines);
router.put("/:id", protect, admin, updateInteraction);
router.delete("/:id", protect, admin, deleteInteraction);

module.exports = router;
