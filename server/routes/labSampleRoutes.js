const express = require("express");
const {
  getLabSamples,
  createLabSample,
  updateLabSampleStatus,
  deleteLabSample,
} = require("../controllers/labSampleController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/", protect, getLabSamples);
router.post("/", protect, admin, createLabSample);
router.put("/:id/status", protect, updateLabSampleStatus);
router.delete("/:id", protect, admin, deleteLabSample);

module.exports = router;
