const express = require("express");
const { getRentals, createRental, extendRental, returnRental } = require("../controllers/rentalController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();
router.get("/", protect, admin, getRentals);
router.post("/", protect, admin, createRental);
router.put("/:id/extend", protect, admin, extendRental);
router.put("/:id/return", protect, admin, returnRental);

module.exports = router;
