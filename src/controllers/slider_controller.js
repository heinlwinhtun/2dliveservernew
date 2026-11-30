const Slider = require("../models/slider_model");
const Card = require("../models/card_model");
const wrap = require("../utils/async_handler");
const { skipCount, limitCount } = require("../utils/pagination");
const { success, throwError } = require("../utils/response");
const { deleteWebPath } = require("../utils/upload_files");

const notFound = () => throwError({ message: "request id not found", status: 404 });

// delete the image file only when nothing else uses it any more
const purgeUnused = async (path) => {
  if (!path) return;
  const used = (await Slider.exists({ cover: path })) || (await Card.exists({ $or: [{ cover: path }, { cards: path }] }));
  if (!used) await deleteWebPath(path);
};

/* ---------- public ---------- */
exports.list = wrap(async (req, res) => {
  const data = await Slider.find().sort({ createdAt: -1 }).skip(skipCount(req.query)).limit(limitCount(req.query));
  success(res, { message: "Result", data });
});

exports.detail = wrap(async (req, res) => {
  const data = await Slider.findById(req.params.id);
  if (!data) notFound();
  success(res, { message: "Single data", data });
});

/* ---------- admin ---------- */
exports.create = wrap(async (req, res) => {
  const data = await Slider.create(req.body);
  success(res, { message: "New data created", data });
});

exports.update = wrap(async (req, res) => {
  const old = await Slider.findByIdAndUpdate(req.params.id, { $set: req.body }, { runValidators: true });
  if (!old) notFound();
  if (req.body.cover && req.body.cover !== old.cover) await purgeUnused(old.cover);
  success(res, { message: "Data updated", data: await Slider.findById(req.params.id) });
});

exports.drop = wrap(async (req, res) => {
  const data = await Slider.findByIdAndDelete(req.params.id);
  if (!data) notFound();
  await purgeUnused(data.cover);
  success(res, { message: "Successfully deleted", data });
});
