const router = require("express").Router();
const c = require("../../controllers/card_controller");
const S = require("../../validation/schemas");
const { validate, validateId } = require("../../middleware/validate");
const { cardImages } = require("../../middleware/image_upload");

// Auth + rate limit + audit come from admin/index.js (runs BEFORE any upload is accepted).
router.post("/new", cardImages, validate(S.cardCreate), c.create);
router.patch("/update/:id", validateId, cardImages, validate(S.cardUpdate), c.update);
router.delete("/delete/:id", validateId, c.drop);
router.patch("/create-card/:id", validateId, cardImages, validate(S.cardAdd), c.createCard);
router.patch("/delete-card/:id", validateId, validate(S.cardRemove), c.deleteCard);

module.exports = router;
