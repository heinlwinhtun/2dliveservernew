const router = require("express").Router();
const c = require("../../controllers/holiday_controller");
const S = require("../../validation/schemas");
const { validate, validateId } = require("../../middleware/validate");

router.post("/", validate(S.holidayCreate), c.create);
router.post("/import", validate(S.holidayImport), c.importAll);
router.patch("/:id", validateId, validate(S.holidayUpdate), c.update);
router.delete("/:id", validateId, c.drop);

module.exports = router;
