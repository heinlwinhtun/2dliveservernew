const router = require("express").Router();
const c = require("../controllers/holiday_controller");
const { validateId } = require("../middleware/validate");

router.get("/", c.list);
router.get("/:id", validateId, c.detail);

module.exports = router;
