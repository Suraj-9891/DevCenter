const express = require("express");
const {
  getSuppliers,
  createSupplier,
  deleteSupplier,
  getPurchaseOrders,
  createPurchaseOrder,
  receivePurchaseOrder,
  logSupplierAudit,
} = require("../controllers/supplierController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/pos", protect, admin, getPurchaseOrders);
router.post("/pos", protect, admin, createPurchaseOrder);
router.put("/pos/:id/receive", protect, admin, receivePurchaseOrder);
router.get("/", protect, admin, getSuppliers);
router.post("/", protect, admin, createSupplier);
router.post("/:id/audit", protect, admin, logSupplierAudit);
router.delete("/:id", protect, admin, deleteSupplier);

module.exports = router;
