const express = require("express");
const {
  getMyVehicles,
  getVehicles,
  createVehicle,
  updateVehicle,
  logVehicleService,
  deleteVehicle,
  getFuelLogs,
  createFuelLog,
  deleteFuelLog,
} = require("../controllers/vehicleController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/my", protect, getMyVehicles);
router.get("/fuel-logs", protect, getFuelLogs);
router.post("/fuel-logs", protect, createFuelLog);
router.delete("/fuel-logs/:id", protect, admin, deleteFuelLog);
router.get("/", protect, admin, getVehicles);
router.post("/", protect, admin, createVehicle);
router.put("/:id", protect, admin, updateVehicle);
router.post("/:id/service", protect, admin, logVehicleService);
router.delete("/:id", protect, admin, deleteVehicle);

module.exports = router;
