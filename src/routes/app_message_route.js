const router = require("express").Router();
const c = require("../controllers/app_message_controller");
const { validateId } = require("../middleware/validate");
const { appMessageImage } = require("../middleware/image_upload");

// Public routes (mounted under /api/v1/app-messages)
router.get("/active", c.active);
router.get("/", c.list);
router.get("/:id", validateId, c.detail);

// Admin routes (mounted under /api/v1/admin/app-messages with requireAdmin + audit)
router.post("/new", appMessageImage, c.create);
router.patch("/update/:id", validateId, appMessageImage, c.update);
router.delete("/delete/:id", validateId, c.drop);

module.exports = router;