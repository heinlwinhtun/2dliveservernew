const router = require("express").Router();
const c = require("../../controllers/auth_controller");
const S = require("../../validation/schemas");
const { validate } = require("../../middleware/validate");
const { requireAdmin } = require("../../middleware/auth");
const { loginLimiter, refreshLimiter } = require("../../middleware/rate_limit");
const audit = require("../../middleware/audit");

// --- public (rate limited) ---
router.post("/login", loginLimiter, validate(S.login), c.login);
router.post("/refresh", refreshLimiter, validate(S.refresh), c.refresh);

// --- everything below needs a valid admin token ---
router.use(requireAdmin(["admin"]), audit);
router.get("/me", c.me);
router.patch("/account", validate(S.changePassword), c.changePassword);
router.post("/admins", validate(S.createAdmin), c.createAdmin);

module.exports = router;
