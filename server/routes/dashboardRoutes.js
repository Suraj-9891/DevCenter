const express = require("express");
const {
  getAdminStats,
  getExecutiveReports,
  getAuditLogs,
  getOperationsBriefing,
  getSystemBackup,
  getLiveRadar,
  getComplianceExports,
  getEscalations,
  getFeedbackAnalytics,
  saveFeedbackFollowup,
  getDispatchPlanner,
  getEodSnapshot,
  createEodSignoff,
  getSlaBreaches,
  compensateSlaBreach,
  getZoneSlaMatrix,
  getShiftAudit,
  getAdminInsights,
  getAdminPnlSummary,
} = require("../controllers/dashboardController");
const { protect, admin } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/admin", protect, admin, getAdminStats);
router.get("/reports", protect, admin, getExecutiveReports);
router.get("/audit", protect, admin, getAuditLogs);
router.get("/briefing", protect, admin, getOperationsBriefing);
router.get("/backup", protect, admin, getSystemBackup);
router.get("/live-radar", protect, admin, getLiveRadar);
router.get("/compliance-exports", protect, admin, getComplianceExports);
router.get("/escalations", protect, admin, getEscalations);
router.get("/feedback-analytics", protect, admin, getFeedbackAnalytics);
router.put("/feedback/:orderId/followup", protect, admin, saveFeedbackFollowup);
router.get("/dispatch-planner", protect, admin, getDispatchPlanner);
router.get("/eod", protect, admin, getEodSnapshot);
router.post("/eod", protect, admin, createEodSignoff);
router.get("/sla-breaches", protect, admin, getSlaBreaches);
router.post("/sla-breaches/:orderId/compensate", protect, admin, compensateSlaBreach);
router.get("/zone-sla", protect, admin, getZoneSlaMatrix);
router.get("/shift-audit", protect, admin, getShiftAudit);
router.get("/admin-insights", protect, admin, getAdminInsights);
router.get("/pnl-summary", protect, admin, getAdminPnlSummary);

module.exports = router;
