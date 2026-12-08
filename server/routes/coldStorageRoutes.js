const express = require("express");
const {
  getColdStorageLogs,
  createColdStorageLog,
  deleteColdStorageLog,
} = require("../controllers/coldStorageController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/", protect, admin, getColdStorageLogs);
router.post("/", protect, admin, createColdStorageLog);
router.delete("/:id", protect, admin, deleteColdStorageLog);

module.exports = router;
