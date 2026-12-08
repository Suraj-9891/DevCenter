const express = require("express");
const {
  getZones,
  checkZoneByZip,
  createZone,
  updateZone,
  deleteZone,
  bulkImportZones,
} = require("../controllers/zoneController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/check/:zipCode", protect, checkZoneByZip);
router.post("/bulk-import", protect, admin, bulkImportZones);
router.get("/", protect, admin, getZones);
router.post("/", protect, admin, createZone);
router.put("/:id", protect, admin, updateZone);
router.delete("/:id", protect, admin, deleteZone);

module.exports = router;
