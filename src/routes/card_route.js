const router = require("express").Router();
const c = require("../controllers/card_controller");
const { validate, validateId } = require("../middleware/validate");
const S = require("../validation/schemas");

router.get("/", validate(S.listQuery, "query"), c.list);
router.get("/:id", validateId, c.detail);

module.exports = router;
