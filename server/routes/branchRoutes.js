const express = require("express");
const { getBranches, createBranch, deleteBranch } = require("../controllers/branchController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/", protect, getBranches);
router.post("/", protect, admin, createBranch);
router.delete("/:id", protect, admin, deleteBranch);

module.exports = router;
