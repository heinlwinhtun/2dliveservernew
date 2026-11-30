const router = require("express").Router();
const c = require("../../controllers/three_d_controller");
const S = require("../../validation/schemas");
const { validate, validateId } = require("../../middleware/validate");

router.post("/results", validate(S.threeDCreate), c.create);
router.patch("/results/:id", validateId, validate(S.threeDUpdate), c.update);
router.delete("/results/:id", validateId, c.drop);

module.exports = router;
