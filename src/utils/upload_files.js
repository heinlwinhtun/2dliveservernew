const fs = require("fs");
const path = require("path");

// Same folder the old server used (src/uploads), so images already stored
// as "/uploads/files/..." keep working.
const UPLOADS_ROOT = path.join(__dirname, "..", "uploads");
const CARD_DIR = path.join(UPLOADS_ROOT, "cards");
const SLIDER_DIR = path.join(UPLOADS_ROOT, "sliders");

// Only files WE created (random uuid name inside /uploads/cards or /uploads/sliders)
// can be deleted. The strict pattern also makes path traversal impossible.
const OWN_FILE = /^\/uploads\/(?:cards|sliders)\/[0-9a-f-]{36}\.(?:jpg|png|webp|gif)$/;

const deleteWebPath = async (webPath) => {
  if (!OWN_FILE.test(webPath)) return;
  const abs = path.join(UPLOADS_ROOT, webPath.slice("/uploads/".length));
  await fs.promises.unlink(abs).catch(() => {});
};

const deleteAbsolute = (abs) => fs.promises.unlink(abs).catch(() => {});

module.exports = { UPLOADS_ROOT, CARD_DIR, SLIDER_DIR, deleteWebPath, deleteAbsolute };
