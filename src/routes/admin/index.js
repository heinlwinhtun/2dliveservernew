const router = require("express").Router();
const { requireAdmin } = require("../../middleware/auth");
const { adminLimiter } = require("../../middleware/rate_limit");
const audit = require("../../middleware/audit");

router.use(adminLimiter);

// /auth has its own public (login/refresh) + protected parts
router.use("/auth", require("./auth_route"));

// EVERYTHING mounted below is admin-only. A new route added under these
// routers cannot accidentally be left public.
router.use(requireAdmin(["admin"]), audit);
router.use("/2d", require("./two_d_route"));
router.use("/3d", require("./three_d_route"));
router.use("/market-holidays", require("./holiday_route"));
router.use("/card-sets", require("./card_route"));
router.use("/banners", require("./slider_route"));
router.use("/app-messages", require("../app_message_route"));
router.use("/marquees", require("./marquee_route"));
router.use("/thai-lotto", require("./thai_lotto_admin_route"));
router.use("/notifications", require("./push_notification_admin_route"));

module.exports = router;
