const express = require("express");
const {
  createIncident,
  getMyIncidents,
  getAllIncidents,
  updateIncident,
} = require("../controllers/incidentController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/my", protect, getMyIncidents);
router.post("/", protect, createIncident);
router.get("/", protect, admin, getAllIncidents);
router.put("/:id", protect, admin, updateIncident);

module.exports = router;
