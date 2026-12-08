const AuditLog = require("../models/AuditLog");

// Lightweight in-memory sliding-window rate limiter (zero external dependencies)
const buckets = new Map();

function createRateLimiter({ windowMs = 60 * 1000, max = 30, message = "Too many requests, please try again shortly." } = {}) {
  return (req, res, next) => {
    const key = `${req.ip || "unknown"}:${req.baseUrl || ""}${req.path || ""}`;
    const now = Date.now();
    const record = buckets.get(key) || { count: 0, resetAt: now + windowMs };

    if (now > record.resetAt) {
      record.count = 1;
      record.resetAt = now + windowMs;
    } else {
      record.count += 1;
    }

    buckets.set(key, record);

    const remaining = Math.max(0, max - record.count);
    res.setHeader("X-RateLimit-Limit", String(max));
    res.setHeader("X-RateLimit-Remaining", String(remaining));

    if (record.count > max) {
      return res.status(429).json({ message });
    }

    if (buckets.size > 5000) {
      for (const [k, v] of buckets.entries()) {
        if (now > v.resetAt) buckets.delete(k);
      }
    }

    return next();
  };
}

function securityHeaders(req, res, next) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-XSS-Protection", "1; mode=block");
  next();
}

async function recordAudit({ action, req, user = null, target = "", details = "" }) {
  try {
    await AuditLog.create({
      action,
      actorId: user?._id || req?.user?._id || null,
      actorName: user?.name || req?.user?.name || "Public / Anonymous",
      actorRole: user?.role || req?.user?.role || "public",
      target: target?.toString() || "",
      details: details?.toString() || "",
      ip: req?.ip || req?.headers?.["x-forwarded-for"] || "",
    });
  } catch {
    // Audit logging must never interrupt core business workflows
  }
}

module.exports = {
  createRateLimiter,
  securityHeaders,
  recordAudit,
};
