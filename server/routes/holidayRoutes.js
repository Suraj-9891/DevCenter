const express = require("express");
const {
  getHolidays,
  createHoliday,
  toggleHoliday,
  deleteHoliday,
} = require("../controllers/holidayController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/", protect, admin, getHolidays);
router.post("/", protect, admin, createHoliday);
router.put("/:id/toggle", protect, admin, toggleHoliday);
router.delete("/:id", protect, admin, deleteHoliday);

module.exports = router;
