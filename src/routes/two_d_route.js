const router = require("express").Router();
const c = require("../controllers/two_d_controller");
const S = require("../validation/schemas");
const { validate, validateId } = require("../middleware/validate");
const { liveLimiter } = require("../middleware/rate_limit");

router.get("/live", liveLimiter, c.live);
router.get("/latest", c.latest);
router.get("/results", validate(S.listQuery, "query"), c.list);
router.get("/results/:id", validateId, c.detail);
router.get("/stats/frequency", c.frequency);
router.get("/stats/missing", c.missingNumbers);

// POST, but read-only (search). Body is validated; nothing is written.
router.post("/search/by-month", validate(S.twoDByMonth), c.byMonth);
router.post("/search/by-dates", validate(S.twoDByDates), c.byDates);

module.exports = router;
