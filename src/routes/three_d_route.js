const router = require("express").Router();
const c = require("../controllers/three_d_controller");
const S = require("../validation/schemas");
const { validate, validateId } = require("../middleware/validate");

router.get("/results", validate(S.listQuery, "query"), c.list);
router.get("/results/:id", validateId, c.detail);

// POST, but read-only (search)
router.post("/search/by-year", validate(S.threeDByYear), c.byYear);
router.post("/search/by-date", validate(S.threeDByDate), c.byDate);

module.exports = router;
