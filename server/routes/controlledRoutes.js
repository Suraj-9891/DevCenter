const express = require("express");
const {
  getControlledLogs,
  createControlledLog,
  deleteControlledLog,
} = require("../controllers/controlledController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/", protect, admin, getControlledLogs);
router.post("/", protect, admin, createControlledLog);
router.delete("/:id", protect, admin, deleteControlledLog);

module.exports = router;
