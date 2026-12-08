const express = require("express");
const {
  getAllWallets,
  getWalletByContact,
  adjustWallet,
} = require("../controllers/walletController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/", protect, admin, getAllWallets);
router.get("/by-contact/:contact", protect, admin, getWalletByContact);
router.post("/adjust", protect, admin, adjustWallet);

module.exports = router;
