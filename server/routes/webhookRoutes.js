const express = require("express");
const {
  getWebhooks,
  createWebhook,
  testWebhook,
  deleteWebhook,
} = require("../controllers/webhookController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/", protect, admin, getWebhooks);
router.post("/", protect, admin, createWebhook);
router.post("/:id/test", protect, admin, testWebhook);
router.delete("/:id", protect, admin, deleteWebhook);

module.exports = router;
