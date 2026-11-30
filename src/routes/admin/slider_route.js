const router = require("express").Router();
const c = require("../../controllers/slider_controller");
const S = require("../../validation/schemas");
const { validate, validateId } = require("../../middleware/validate");
const { sliderImage } = require("../../middleware/image_upload");

// Auth + rate limit + audit come from admin/index.js (runs BEFORE any upload is accepted).
router.post("/new", sliderImage, validate(S.sliderCreate), c.create);
router.patch("/update/:id", validateId, sliderImage, validate(S.sliderUpdate), c.update);
router.delete("/delete/:id", validateId, c.drop);

module.exports = router;
