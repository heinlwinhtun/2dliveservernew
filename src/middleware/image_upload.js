const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const { HttpError } = require("../utils/response");
const { CARD_DIR, SLIDER_DIR, deleteAbsolute } = require("../utils/upload_files");
const UPLOAD_ROOT = process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads");
const APP_MESSAGE_DIR = path.join(UPLOAD_ROOT, "app-messages");

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB per image
const IMAGE_MIMES = ["image/jpeg", "image/png", "image/webp", "image/gif"]; // no SVG: it can carry scripts

// The Content-Type header is client-controlled, so check the real file signature.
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

const mapError = (err, allowed) => {
  if (err instanceof HttpError) return err;
  if (err && err.name === "MulterError") {
    if (err.code === "LIMIT_FILE_SIZE") return new HttpError("image too large (max 5MB)", 413);
    if (err.code === "LIMIT_UNEXPECTED_FILE") return new HttpError(`unexpected file field (allowed: ${allowed})`, 422);
    return new HttpError("invalid upload: " + err.message, 422);
  }
  return err;
};

const makeImageUpload = ({ dir, webDir, fields }) => {
  if (!dir) {
    throw new Error("makeImageUpload requires a valid 'dir' path");
  }

  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      try {
        fs.mkdirSync(dir, { recursive: true });
        cb(null, dir);
      } catch (err) {
        cb(err);
      }
    },
    // random temp name; final name + extension are decided from the real file content
    filename: (req, file, cb) => cb(null, crypto.randomUUID() + ".upload"),
  });

  const totalFiles = fields.reduce((n, f) => n + f.maxCount, 0);
  const parse = multer({
    storage,
    limits: { fileSize: MAX_BYTES, files: totalFiles, fields: 10, fieldSize: 10 * 1024, parts: totalFiles + 20 },
    fileFilter: (req, file, cb) =>
      IMAGE_MIMES.includes(file.mimetype) || file.mimetype === "application/octet-stream"
        ? cb(null, true)
        : cb(new HttpError(`only jpeg, png, webp and gif images are allowed (got ${file.mimetype})`, 422)),
  }).fields(fields);
  const allowed = fields.map((f) => f.name).join(" / ");

  return (req, res, next) => {
    parse(req, res, async (err) => {
      if (err) return next(mapError(err, allowed));
      const files = Object.values(req.files || {}).flat();
      try {
        for (const f of files) {
          const ext = sniffExt(await readHead(f.path));
          if (!ext) throw new HttpError("file is not a jpeg, png, webp or gif image (HEIC is not supported)", 422);
          const finalName = crypto.randomUUID() + ext;
          const finalPath = path.join(dir, finalName);
          await fs.promises.rename(f.path, finalPath);
          f.filename = finalName;
          f.path = finalPath;
        }
      } catch (e) {
        await Promise.all(files.map((f) => deleteAbsolute(f.path).catch(() => {})));
        return next(e);
      }

      if (files.length) {
        res.on("finish", () => {
          if (res.statusCode >= 400) {
            files.forEach((f) => deleteAbsolute(f.path).catch(() => {}));
          }
        });
      }

      const cleanWebDir = String(webDir || "").replace(/\/+$/, "");
      const web = (f) => `${cleanWebDir}/${f.filename}`;
      const body = { ...req.body };
      for (const field of fields) {
        const got = req.files && req.files[field.name];
        if (got) body[field.name] = field.maxCount === 1 ? web(got[0]) : got.map(web);
      }
      req.body = body;
      next();
    });
  };
};

exports.cardImages = makeImageUpload({
  dir: CARD_DIR,
  webDir: "/uploads/cards",
  fields: [{ name: "cover", maxCount: 1 }, { name: "cards", maxCount: 20 }],
});

exports.sliderImage = makeImageUpload({
  dir: SLIDER_DIR,
  webDir: "/uploads/sliders",
  fields: [{ name: "cover", maxCount: 1 }],
});
exports.appMessageImage = makeImageUpload({
  dir: APP_MESSAGE_DIR,
  webDir: "/uploads/app-messages",
  fields: [{ name: "cover", maxCount: 1 }],
});