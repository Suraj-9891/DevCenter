const express = require("express");
const {
  getCredentials,
  createCredential,
  verifyCredential,
  deleteCredential,
} = require("../controllers/credentialController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();
router.get("/", protect, admin, getCredentials);
router.post("/", protect, admin, createCredential);
router.put("/:id/verify", protect, admin, verifyCredential);
router.delete("/:id", protect, admin, deleteCredential);

module.exports = router;
