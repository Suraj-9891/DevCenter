const express = require("express");
const { getCapas, createCapa, updateCapa } = require("../controllers/capaController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();
router.get("/", protect, admin, getCapas);
router.post("/", protect, admin, createCapa);
router.put("/:id", protect, admin, updateCapa);

module.exports = router;
