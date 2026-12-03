const router = require("express").Router();
const c = require("../controllers/thai_lotto_controller");
const S = require("../validation/thai_lotto_schemas");
const { validate, validateId } = require("../middleware/validate");

router.get("/draws", validate(S.listQuery, "query"), c.list);
router.get("/draws/latest", c.latest);
router.get("/draws/by-date/:date", validate(S.dateParam, "params"), c.byDate);
router.get("/draws/:id", validateId, c.detail);

// POST, but read-only (ticket check). Body is validated; nothing is written.
router.post("/check", validate(S.check), c.check);

module.exports = router;
