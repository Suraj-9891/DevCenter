const express = require("express");
const {
  getContracts,
  createContract,
  updateContract,
  deleteContract,
} = require("../controllers/contractController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/", protect, admin, getContracts);
router.post("/", protect, admin, createContract);
router.put("/:id", protect, admin, updateContract);
router.delete("/:id", protect, admin, deleteContract);

module.exports = router;
