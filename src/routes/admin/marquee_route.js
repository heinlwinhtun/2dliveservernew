const router = require("express").Router();
const c = require("../../controllers/marquee_controller");
const S = require("../../validation/schemas");
const { validate, validateId } = require("../../middleware/validate");

router.get("/", c.listAll);
router.post("/", validate(S.marqueeCreate), c.create);
router.patch("/:id", validateId, validate(S.marqueeUpdate), c.update);
router.delete("/:id", validateId, c.remove);

module.exports = router;