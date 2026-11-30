const router = require("express").Router();
const c = require("../controllers/slider_controller");
const S = require("../validation/schemas");
const { validate, validateId } = require("../middleware/validate");

router.get("/", validate(S.listQuery, "query"), c.list);
router.get("/:id", validateId, c.detail);

module.exports = router;
