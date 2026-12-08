const express = require("express");
const { getSops, createSop, acknowledgeSop, deleteSop } = require("../controllers/sopController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/", protect, getSops);
router.post("/", protect, admin, createSop);
router.post("/:id/acknowledge", protect, acknowledgeSop);
router.delete("/:id", protect, admin, deleteSop);

module.exports = router;
