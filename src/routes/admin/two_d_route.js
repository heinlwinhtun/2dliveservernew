const router = require("express").Router();
const c = require("../../controllers/two_d_controller");
const S = require("../../validation/schemas");
const { validate, validateId } = require("../../middleware/validate");

// Auth + rate limit + audit are applied once in admin/index.js.
router.post("/results", validate(S.twoDCreate), c.create);
router.patch("/results/:id", validateId, validate(S.twoDUpdate), c.update);
router.delete("/results/:id", validateId, c.drop);

router.post("/live/quick-set", validate(S.liveQuickSet), c.quickSet);
router.post("/live/custom-set", validate(S.liveCustomSet), c.customSet);
router.post("/live/tw", validate(S.liveTw), c.setTw);
router.post("/live/modern-internet", validate(S.liveModernInternet), c.setModernInternet);

module.exports = router;
