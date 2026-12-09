const express = require("express");
const {
  getInventory,
  getPublicInventory,
  createInventoryItem,
  updateInventoryItem,
  deleteInventoryItem,
  restockInventoryItem,
  getRestockHistory,
  getExpiringInventory,
  toggleQuarantineItem,
  scanLookupItem,
} = require("../controllers/inventoryController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/public", getPublicInventory);
router.get("/scan-lookup", protect, scanLookupItem);
router.get("/expiring", protect, admin, getExpiringInventory);
router.get("/restock-history", protect, admin, getRestockHistory);
router.put("/:id/quarantine", protect, admin, toggleQuarantineItem);
router.post("/:id/restock", protect, admin, restockInventoryItem);
router.get("/", protect, admin, getInventory);
router.post("/", protect, admin, createInventoryItem);
router.put("/:id", protect, admin, updateInventoryItem);
router.delete("/:id", protect, admin, deleteInventoryItem);

module.exports = router;
