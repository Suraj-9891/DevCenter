const express = require("express");
const {
  getTrainingRecords,
  createTrainingRecord,
  deleteTrainingRecord,
} = require("../controllers/trainingController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/", protect, admin, getTrainingRecords);
router.post("/", protect, admin, createTrainingRecord);
router.delete("/:id", protect, admin, deleteTrainingRecord);

module.exports = router;
