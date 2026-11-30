const router = require("express").Router();
const c = require("../controllers/marquee_controller");

router.get("/", c.listActive);

module.exports = router;