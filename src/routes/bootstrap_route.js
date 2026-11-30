const router = require("express").Router();
router.get("/", require("../controllers/bootstrap_controller").get);
module.exports = router;
