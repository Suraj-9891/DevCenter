const express = require("express");
const { getRules, createRule, toggleRule, deleteRule } = require("../controllers/ruleController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/", protect, admin, getRules);
router.post("/", protect, admin, createRule);
router.put("/:id/toggle", protect, admin, toggleRule);
router.delete("/:id", protect, admin, deleteRule);

module.exports = router;
