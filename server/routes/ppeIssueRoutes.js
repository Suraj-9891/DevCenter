const express = require("express");
const {
  getPpeIssues,
  createPpeIssue,
  updatePpeIssue,
  deletePpeIssue,
} = require("../controllers/ppeIssueController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/", protect, admin, getPpeIssues);
router.post("/", protect, admin, createPpeIssue);
router.put("/:id", protect, admin, updatePpeIssue);
router.delete("/:id", protect, admin, deletePpeIssue);

module.exports = router;
