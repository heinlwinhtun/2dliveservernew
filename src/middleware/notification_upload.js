const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const { HttpError } = require("../utils/response");
const { NOTIFICATION_DIR, removeFile } = require("../utils/notification_files");

const MAX_BYTES = 2 * 1024 * 1024; // push images should be small (FCM/phones limit them anyway)
const IMAGE_MIMES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const parse = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => { fs.mkdirSync(NOTIFICATION_DIR, { recursive: true }); cb(null, NOTIFICATION_DIR); },
    filename: (req, file, cb) => cb(null, crypto.randomUUID() + ".upload"),
  }),
  limits: { fileSize: MAX_BYTES, files: 1, fields: 10, fieldSize: 10 * 1024, parts: 12 },
  fileFilter: (req, file, cb) =>
    IMAGE_MIMES.includes(file.mimetype) || file.mimetype === "application/octet-stream"
      ? cb(null, true)
      : cb(new HttpError(`only jpeg, png, webp and gif images are allowed (got ${file.mimetype})`, 422)),
}).fields([{ name: "image_url", maxCount: 1 }]);

const sniffExt = (b) => {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return ".jpg";
  if (b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return ".png";
  if (b.length >= 6 && ["GIF87a", "GIF89a"].includes(b.subarray(0, 6).toString("latin1"))) return ".gif";
  if (b.length >= 12 && b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP") return ".webp";
  return null;
};

const readHead = async (file) => {
  const fh = await fs.promises.open(file, "r");
  try {
    const buf = Buffer.alloc(12);
    const { bytesRead } = await fh.read(buf, 0, 12, 0);
    return buf.subarray(0, bytesRead);
  } finally {
    await fh.close();
  }
};

const mapError = (err) => {
  if (err instanceof HttpError) return err;
  if (err && err.name === "MulterError") {
    if (err.code === "LIMIT_FILE_SIZE") return new HttpError("image too large (max 2MB)", 413);
    if (err.code === "LIMIT_UNEXPECTED_FILE") return new HttpError("unexpected file field (allowed: image_url)", 422);
    return new HttpError("invalid upload: " + err.message, 422);
  }
  return err;
};

// Use AFTER requireAdmin. Sets req.body.image_url = "/uploads/notifications/<uuid>.<ext>"
// (same field name the old app already uses). A plain-text https URL in image_url also passes through.
exports.notificationImage = (req, res, next) => {
  parse(req, res, async (err) => {
    if (err) return next(mapError(err));
    const file = req.files && req.files.image_url && req.files.image_url[0];
    if (file) {
      try {
        const ext = sniffExt(await readHead(file.path));
        if (!ext) throw new HttpError("file is not a jpeg, png, webp or gif image (HEIC is not supported)", 422);
        const finalName = crypto.randomUUID() + ext;
        const finalPath = path.join(NOTIFICATION_DIR, finalName);
        await fs.promises.rename(file.path, finalPath);
        file.filename = finalName;
        file.path = finalPath;
      } catch (e) {
        await removeFile(file.path);
        return next(e);
      }
      res.on("finish", () => { if (res.statusCode >= 400) removeFile(file.path); });
    }
    const body = { ...req.body };
    if (file) body.image_url = `/uploads/notifications/${file.filename}`;
    req.body = body;
    next();
  });
};
