const express = require("express");
const {
  getB2BAccounts,
  createB2BAccount,
  recordB2BPayment,
  addContractRate,
  removeContractRate,
  deleteB2BAccount,
} = require("../controllers/b2bController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/", protect, admin, getB2BAccounts);
router.post("/", protect, admin, createB2BAccount);
router.post("/:id/payment", protect, admin, recordB2BPayment);
router.post("/:id/rates", protect, admin, addContractRate);
router.delete("/:id/rates/:sku", protect, admin, removeContractRate);
router.delete("/:id", protect, admin, deleteB2BAccount);

module.exports = router;
