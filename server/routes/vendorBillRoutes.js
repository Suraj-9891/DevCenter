const express = require("express");
const {
  getVendorBills,
  createVendorBill,
  payVendorBill,
  deleteVendorBill,
} = require("../controllers/vendorBillController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();
router.get("/", protect, admin, getVendorBills);
router.post("/", protect, admin, createVendorBill);
router.put("/:id/pay", protect, admin, payVendorBill);
router.delete("/:id", protect, admin, deleteVendorBill);

module.exports = router;
