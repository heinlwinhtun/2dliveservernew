const router = require("express").Router();
const c = require("../../controllers/thai_lotto_controller");
const S = require("../../validation/thai_lotto_schemas");
const { validate, validateId } = require("../../middleware/validate");

// Auth + rate limit + audit come from admin/index.js.
router.post("/draws/new", validate(S.create), c.create);
router.patch("/draws/update/:id", validateId, validate(S.update), c.update);
router.delete("/draws/delete/:id", validateId, c.drop);

module.exports = router;
