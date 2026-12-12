const express = require("express");
const {
  getHygieneAudits,
  createHygieneAudit,
  deleteHygieneAudit,
} = require("../controllers/hygieneAuditController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/", protect, admin, getHygieneAudits);
router.post("/", protect, admin, createHygieneAudit);
router.delete("/:id", protect, admin, deleteHygieneAudit);

module.exports = router;
