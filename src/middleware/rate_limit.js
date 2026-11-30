const { rateLimit } = require("express-rate-limit");

const make = (windowMs, limit, message, extra = {}) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: (req, res) => res.status(429).json({ status: false, message, data: null }),
    ...extra,
  });

// public read endpoints
exports.publicLimiter = make(60_000, 120, "too many requests, slow down");
// /2d/live hits an upstream website, keep it tighter
exports.liveLimiter = make(60_000, 60, "too many requests, slow down");
// every authenticated admin call
exports.adminLimiter = make(60_000, 90, "too many requests, slow down");
// brute-force protection: only FAILED logins count
exports.loginLimiter = make(15 * 60_000, 10, "too many login attempts, try again later", {
  skipSuccessfulRequests: true,
});
exports.refreshLimiter = make(15 * 60_000, 30, "too many requests, try again later");
