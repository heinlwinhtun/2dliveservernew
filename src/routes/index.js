const api = require("express").Router();
const v1 = require("express").Router();
const { publicLimiter } = require("../middleware/rate_limit");

// ---- public (read) ----
v1.use("/bootstrap", publicLimiter, require("./bootstrap_route"));
v1.use("/2d", publicLimiter, require("./two_d_route"));
v1.use("/3d", publicLimiter, require("./three_d_route"));
v1.use("/market-holidays", publicLimiter, require("./holiday_route"));
v1.use("/card-sets", publicLimiter, require("./card_route"));
v1.use("/banners", publicLimiter, require("./slider_route"));
v1.use("/app-messages", publicLimiter, require("./app_message_route"));
v1.use("/marquees", publicLimiter, require("./marquee_route"));
v1.use("/thai-lotto", publicLimiter, require("./thai_lotto_public_route"));

// ---- admin (auth required, except login/refresh) ----
v1.use("/admin", require("./admin"));

api.use("/v1", v1);
module.exports = api;
