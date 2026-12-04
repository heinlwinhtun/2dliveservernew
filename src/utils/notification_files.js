const path = require("path");
const fs = require("fs");

const NOTIFICATION_DIR = path.join(__dirname, "..", "uploads", "notifications");
const removeFile = (abs) => fs.promises.unlink(abs).catch(() => {});

module.exports = { NOTIFICATION_DIR, removeFile };
