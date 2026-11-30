// const fs = require("fs");
// const crypto = require("crypto");
// const multer = require("multer");
// const { HttpError } = require("../utils/response");
// const { CARD_DIR, deleteAbsolute } = require("../utils/upload_files");

// const MAX_BYTES = 5 * 1024 * 1024; // 5 MB per image
// const EXT_BY_MIME = {
//   "image/jpeg": ".jpg",
//   "image/png": ".png",
//   "image/webp": ".webp",
//   "image/gif": ".gif",
// }; // no SVG on purpose: SVG can carry scripts

// const storage = multer.diskStorage({
//   destination: (req, file, cb) => {
//     fs.mkdirSync(CARD_DIR, { recursive: true });
//     cb(null, CARD_DIR);
//   },
//   // name is random + extension comes from the allow-list, never from the client's filename
//   // filename: (req, file, cb) => cb(null, crypto.randomUUID() + EXT_BY_MIME[file.mimetype]),
//   filename: (req, file, cb) => cb(null, crypto.randomUUID() + ".upload"),
// });

// const parse = multer({
//   storage,
//   limits: { fileSize: MAX_BYTES, files: 21, fields: 10, fieldSize: 10 * 1024, parts: 40 },
//   // fileFilter: (req, file, cb) =>
//   //   EXT_BY_MIME[file.mimetype]
//   //     ? cb(null, true)
//   //     : cb(new HttpError("only jpeg, png, webp and gif images are allowed", 422)),
//   fileFilter: (req, file, cb) =>
//   EXT_BY_MIME[file.mimetype] || file.mimetype === "application/octet-stream"
//     ? cb(null, true)
//     : cb(new HttpError(`only jpeg, png, webp and gif images are allowed (got ${file.mimetype})`, 422)),
// }).fields([
//   { name: "cover", maxCount: 1 },
//   { name: "cards", maxCount: 20 },
// ]);

// // The Content-Type header is client-controlled, so check the real file signature.
// const sniffExt = (b) => {
//   if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return ".jpg";
//   if (b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return ".png";
//   if (b.length >= 6 && ["GIF87a", "GIF89a"].includes(b.subarray(0, 6).toString("latin1"))) return ".gif";
//   if (b.length >= 12 && b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP") return ".webp";
//   return null;
// };

// const readHead = async (file) => {
//   const fh = await fs.promises.open(file, "r");
//   try {
//     const buf = Buffer.alloc(12);
//     const { bytesRead } = await fh.read(buf, 0, 12, 0);
//     return buf.subarray(0, bytesRead);
//   } finally {
//     await fh.close();
//   }
// };

// const mapError = (err) => {
//   if (err instanceof HttpError) return err;
//   if (err && err.name === "MulterError") {
//     if (err.code === "LIMIT_FILE_SIZE") return new HttpError("image too large (max 5MB)", 413);
//     if (err.code === "LIMIT_UNEXPECTED_FILE") return new HttpError("unexpected file field (use cover / cards, max 20 cards)", 422);
//     return new HttpError("invalid upload: " + err.message, 422);
//   }
//   return err;
// };

// // Use AFTER requireAdmin. Puts web paths into req.body:
// //   req.body.cover = "/uploads/cards/<uuid>.jpg"   req.body.cards = ["/uploads/cards/..."]
// // Files of a request that ends with an error status are deleted again.
// exports.cardImages = (req, res, next) => {
//   parse(req, res, async (err) => {
//     if (err) return next(mapError(err));
//     const files = Object.values(req.files || {}).flat();
//     try {
//       for (const f of files) {
//         const real = sniffExt(await readHead(f.path));
//         if (real !== require("path").extname(f.filename)) {
//           throw new HttpError("file content is not a valid image", 422);
//         }
//       }
//     } catch (e) {
//       await Promise.all(files.map((f) => deleteAbsolute(f.path)));
//       return next(e);
//     }

//     if (files.length) {
//       res.on("finish", () => {
//         if (res.statusCode >= 400) files.forEach((f) => deleteAbsolute(f.path));
//       });
//     }
//     const web = (f) => `/uploads/cards/${f.filename}`;
//     const body = { ...req.body };
//     if (req.files && req.files.cover) body.cover = web(req.files.cover[0]);
//     if (req.files && req.files.cards) body.cards = req.files.cards.map(web);
//     req.body = body;
//     next();
//   });
// };


const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const { HttpError } = require("../utils/response");
const { CARD_DIR, deleteAbsolute } = require("../utils/upload_files");

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB per image
const EXT_BY_MIME = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
}; // no SVG on purpose: SVG can carry scripts

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    fs.mkdirSync(CARD_DIR, { recursive: true });
    cb(null, CARD_DIR);
  },
  // random temp name; the final name + extension are decided from the real file content below
  filename: (req, file, cb) => cb(null, crypto.randomUUID() + ".upload"),
});

const parse = multer({
  storage,
  limits: { fileSize: MAX_BYTES, files: 21, fields: 10, fieldSize: 10 * 1024, parts: 40 },
  fileFilter: (req, file, cb) =>
    EXT_BY_MIME[file.mimetype] || file.mimetype === "application/octet-stream"
      ? cb(null, true)
      : cb(new HttpError(`only jpeg, png, webp and gif images are allowed (got ${file.mimetype})`, 422)),
}).fields([
  { name: "cover", maxCount: 1 },
  { name: "cards", maxCount: 20 },
]);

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

const mapError = (err) => {
  if (err instanceof HttpError) return err;
  if (err && err.name === "MulterError") {
    if (err.code === "LIMIT_FILE_SIZE") return new HttpError("image too large (max 5MB)", 413);
    if (err.code === "LIMIT_UNEXPECTED_FILE") return new HttpError("unexpected file field (use cover / cards, max 20 cards)", 422);
    return new HttpError("invalid upload: " + err.message, 422);
  }
  return err;
};

// Use AFTER requireAdmin. Puts web paths into req.body:
//   req.body.cover = "/uploads/cards/<uuid>.jpg"   req.body.cards = ["/uploads/cards/..."]
// Files of a request that ends with an error status are deleted again.
exports.cardImages = (req, res, next) => {
  parse(req, res, async (err) => {
    if (err) return next(mapError(err));
    const files = Object.values(req.files || {}).flat();
    try {
      for (const f of files) {
        const ext = sniffExt(await readHead(f.path));
        if (!ext) throw new HttpError("file is not a jpeg, png, webp or gif image (HEIC is not supported)", 422);
        const finalName = crypto.randomUUID() + ext;
        const finalPath = path.join(CARD_DIR, finalName);
        await fs.promises.rename(f.path, finalPath);
        f.filename = finalName;
        f.path = finalPath;
      }
    } catch (e) {
      await Promise.all(files.map((f) => deleteAbsolute(f.path)));
      return next(e);
    }

    if (files.length) {
      res.on("finish", () => {
        if (res.statusCode >= 400) files.forEach((f) => deleteAbsolute(f.path));
      });
    }
    const web = (f) => `/uploads/cards/${f.filename}`;
    const body = { ...req.body };
    if (req.files && req.files.cover) body.cover = web(req.files.cover[0]);
    if (req.files && req.files.cards) body.cards = req.files.cards.map(web);
    req.body = body;
    next();
  });
};