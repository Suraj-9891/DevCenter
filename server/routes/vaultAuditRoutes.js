const express = require("express");
const {
  getVaultAudits,
  createVaultAudit,
  deleteVaultAudit,
} = require("../controllers/vaultAuditController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();
router.get("/", protect, admin, getVaultAudits);
router.post("/", protect, admin, createVaultAudit);
router.delete("/:id", protect, admin, deleteVaultAudit);

module.exports = router;
