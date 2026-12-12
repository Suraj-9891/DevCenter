const express = require("express");
const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");
const cors = require("cors");
const mongoose = require("mongoose");

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const orderRoutes = require("./routes/orderRoutes");
const deliveryRoutes = require("./routes/deliveryRoutes");
const userRoutes = require("./routes/userRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const zoneRoutes = require("./routes/zoneRoutes");
const inventoryRoutes = require("./routes/inventoryRoutes");
const returnRoutes = require("./routes/returnRoutes");
const couponRoutes = require("./routes/couponRoutes");
const settingsRoutes = require("./routes/settingsRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const subscriptionRoutes = require("./routes/subscriptionRoutes");
const noticeRoutes = require("./routes/noticeRoutes");
const b2bRoutes = require("./routes/b2bRoutes");
const ticketRoutes = require("./routes/ticketRoutes");
const walletRoutes = require("./routes/walletRoutes");
const vehicleRoutes = require("./routes/vehicleRoutes");
const supplierRoutes = require("./routes/supplierRoutes");
const webhookRoutes = require("./routes/webhookRoutes");
const branchRoutes = require("./routes/branchRoutes");
const incidentRoutes = require("./routes/incidentRoutes");
const sopRoutes = require("./routes/sopRoutes");
const assetRoutes = require("./routes/assetRoutes");
const ruleRoutes = require("./routes/ruleRoutes");
const leaveRoutes = require("./routes/leaveRoutes");
const transferRoutes = require("./routes/transferRoutes");
const referralRoutes = require("./routes/referralRoutes");
const controlledRoutes = require("./routes/controlledRoutes");
const coldStorageRoutes = require("./routes/coldStorageRoutes");
const labSampleRoutes = require("./routes/labSampleRoutes");
const doctorRoutes = require("./routes/doctorRoutes");
const adherenceRoutes = require("./routes/adherenceRoutes");
const recallRoutes = require("./routes/recallRoutes");
const disposalRoutes = require("./routes/disposalRoutes");
const keyCustodyRoutes = require("./routes/keyCustodyRoutes");
const calibrationRoutes = require("./routes/calibrationRoutes");
const safetyRoutes = require("./routes/safetyRoutes");
const rentalRoutes = require("./routes/rentalRoutes");
const adrRoutes = require("./routes/adrRoutes");
const consultRoutes = require("./routes/consultRoutes");
const credentialRoutes = require("./routes/credentialRoutes");
const coolingPrepRoutes = require("./routes/coolingPrepRoutes");
const powerRoutes = require("./routes/powerRoutes");
const capaRoutes = require("./routes/capaRoutes");
const backorderRoutes = require("./routes/backorderRoutes");
const vendorBillRoutes = require("./routes/vendorBillRoutes");
const membershipRoutes = require("./routes/membershipRoutes");
const vaultAuditRoutes = require("./routes/vaultAuditRoutes");
const riderAdjustmentRoutes = require("./routes/riderAdjustmentRoutes");
const interactionRoutes = require("./routes/interactionRoutes");
const contractRoutes = require("./routes/contractRoutes");
const packagingRoutes = require("./routes/packagingRoutes");
const ppeIssueRoutes = require("./routes/ppeIssueRoutes");
const spoilageRoutes = require("./routes/spoilageRoutes");
const hygieneAuditRoutes = require("./routes/hygieneAuditRoutes");
const quotaRoutes = require("./routes/quotaRoutes");
const holidayRoutes = require("./routes/holidayRoutes");
const trainingRoutes = require("./routes/trainingRoutes");
const { subscribeEvents } = require("./utils/eventBus");
const { createRateLimiter, securityHeaders } = require("./middlewares/rateLimiter");

dotenv.config({ path: path.join(__dirname, ".env") });

const REQUIRED_ENV_VARS = ["MONGO_URI", "JWT_SECRET"];
const missingEnv = REQUIRED_ENV_VARS.filter((k) => !process.env[k]);
if (missingEnv.length > 0) {
  console.error(
    `Missing required environment variable(s): ${missingEnv.join(", ")}`
  );
  process.exit(1);
}

connectDB();

const app = express();

// Middleware
app.use(securityHeaders);
app.use(express.json({ limit: "5mb" }));

const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",")
      .map((origin) => origin.trim().replace(/\/+$/, ""))
      .filter(Boolean)
  : null;

app.use(
  cors(
    allowedOrigins
      ? {
          origin: allowedOrigins,
          credentials: true,
        }
      : undefined
  )
);

// API Health & DB Readiness Probe
app.get("/api/health", (req, res) => {
  const readyMap = { 0: "disconnected", 1: "connected", 2: "connecting", 3: "disconnecting" };
  const readyState = mongoose.connection.readyState;
  const healthy = readyState === 1;
  res.status(healthy ? 200 : 503).json({
    status: healthy ? "ok" : "degraded",
    app: "HubCenter API",
    dbState: readyMap[readyState] || "unknown",
    uptimeSec: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// Real-Time SSE Event Stream
app.get("/api/events/stream", subscribeEvents);

const authLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 40,
  message: "Too many login attempts. Please wait a minute.",
});

app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/delivery", deliveryRoutes);
app.use("/api/users", userRoutes);
app.use("/api/payment", paymentRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/zones", zoneRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/returns", returnRoutes);
app.use("/api/coupons", couponRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/subscriptions", subscriptionRoutes);
app.use("/api/notices", noticeRoutes);
app.use("/api/b2b", b2bRoutes);
app.use("/api/tickets", ticketRoutes);
app.use("/api/wallets", walletRoutes);
app.use("/api/vehicles", vehicleRoutes);
app.use("/api/suppliers", supplierRoutes);
app.use("/api/webhooks", webhookRoutes);
app.use("/api/branches", branchRoutes);
app.use("/api/incidents", incidentRoutes);
app.use("/api/sops", sopRoutes);
app.use("/api/assets", assetRoutes);
app.use("/api/rules", ruleRoutes);
app.use("/api/leaves", leaveRoutes);
app.use("/api/transfers", transferRoutes);
app.use("/api/referrals", referralRoutes);
app.use("/api/controlled", controlledRoutes);
app.use("/api/cold-storage", coldStorageRoutes);
app.use("/api/lab-samples", labSampleRoutes);
app.use("/api/doctors", doctorRoutes);
app.use("/api/adherence", adherenceRoutes);
app.use("/api/recalls", recallRoutes);
app.use("/api/disposal", disposalRoutes);
app.use("/api/key-custody", keyCustodyRoutes);
app.use("/api/calibrations", calibrationRoutes);
app.use("/api/safety-notes", safetyRoutes);
app.use("/api/rentals", rentalRoutes);
app.use("/api/adr", adrRoutes);
app.use("/api/consults", consultRoutes);
app.use("/api/credentials", credentialRoutes);
app.use("/api/cooling-prep", coolingPrepRoutes);
app.use("/api/power-log", powerRoutes);
app.use("/api/capa", capaRoutes);
app.use("/api/backorders", backorderRoutes);
app.use("/api/vendor-bills", vendorBillRoutes);
app.use("/api/memberships", membershipRoutes);
app.use("/api/vault-audits", vaultAuditRoutes);
app.use("/api/rider-adjustments", riderAdjustmentRoutes);
app.use("/api/interactions", interactionRoutes);
app.use("/api/contracts", contractRoutes);
app.use("/api/packaging-profiles", packagingRoutes);
app.use("/api/ppe-issues", ppeIssueRoutes);
app.use("/api/spoilage-claims", spoilageRoutes);
app.use("/api/hygiene-audits", hygieneAuditRoutes);
app.use("/api/quotas", quotaRoutes);
app.use("/api/holidays", holidayRoutes);
app.use("/api/training", trainingRoutes);

// Production static client serving (when built dist exists)
const clientDistPath = path.resolve(__dirname, "../client-new/dist");
const clientIndexHtml = path.join(clientDistPath, "index.html");

if (process.env.SERVE_CLIENT !== "false" && fs.existsSync(clientIndexHtml)) {
  app.use(
    express.static(clientDistPath, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith("manifest.webmanifest")) {
          res.setHeader("Content-Type", "application/manifest+json");
          res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
        } else if (
          filePath.endsWith("sw.js") ||
          filePath.endsWith("index.html") ||
          filePath.endsWith("offline.html")
        ) {
          res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
        } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        }
      },
    })
  );
  app.use((req, res, next) => {
    if (req.method === "GET" && !req.path.startsWith("/api")) {
      res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
      return res.sendFile(clientIndexHtml);
    }
    return next();
  });
} else {
  app.get("/", (req, res) => {
    res.send("HubCenter API is running...");
  });
}

// 404 handler for API routes
app.use("/api", (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.originalUrl}` });
});

// Centralized error handler
app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }
  console.error("Server error:", err);
  res.status(err.status || 500).json({
    message: err.message || "Internal server error",
  });
});

// Server Start
const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`HubCenter server running on port ${PORT}`);
});

const shutdown = (signal) => {
  console.log(`${signal} received — shutting down HubCenter server gracefully...`);
  server.close(() => {
    mongoose.connection.close(false).then(() => {
      process.exit(0);
    });
  });
  setTimeout(() => process.exit(1), 10000).unref();
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
