const router = require("express").Router();
const { rateLimit } = require("express-rate-limit");
const c = require("../../controllers/push_notification_controller");
const S = require("../../validation/push_notification_schemas");
const { validate } = require("../../middleware/validate");
const { notificationImage } = require("../../middleware/notification_upload");

// A push reaches every subscribed phone, so keep this much tighter than other admin routes.
const sendLimiter = rateLimit({
  windowMs: 60_000,
  limit: Number(process.env.PUSH_RATE_LIMIT) || 10, // per minute
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: (req, res) => res.status(429).json({ status: false, message: "too many notifications, slow down", data: null }),
});

// Auth + admin rate limit + audit come from admin/index.js (runs BEFORE any upload is accepted).
router.post("/send", sendLimiter, notificationImage, validate(S.send), c.send);

module.exports = router;
