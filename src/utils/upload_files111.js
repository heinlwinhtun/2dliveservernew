const fs = require("fs");
const path = require("path");

// Same folder the old server used (src/uploads), so images already stored
// as "/uploads/files/..." keep working.
const UPLOADS_ROOT = path.join(__dirname, "..", "uploads");
const CARD_DIR = path.join(UPLOADS_ROOT, "cards");

// Only files WE created (random uuid name inside /uploads/cards) can be deleted.
// The strict pattern also makes path traversal impossible.
const OWN_FILE = /^\/uploads\/cards\/[0-9a-f-]{36}\.(?:jpg|png|webp|gif)$/;

const deleteWebPath = async (webPath) => {
  if (!OWN_FILE.test(webPath)) return;
  const abs = path.join(UPLOADS_ROOT, webPath.slice("/uploads/".length));
  await fs.promises.unlink(abs).catch(() => {});
};

const deleteAbsolute = (abs) => fs.promises.unlink(abs).catch(() => {});

module.exports = { UPLOADS_ROOT, CARD_DIR, deleteWebPath, deleteAbsolute };
