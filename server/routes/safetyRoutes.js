const express = require("express");
const {
  getSafetyNotes,
  upsertSafetyNote,
  deleteSafetyNote,
} = require("../controllers/customerSafetyController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/", protect, admin, getSafetyNotes);
router.post("/", protect, admin, upsertSafetyNote);
router.delete("/:id", protect, admin, deleteSafetyNote);

module.exports = router;
