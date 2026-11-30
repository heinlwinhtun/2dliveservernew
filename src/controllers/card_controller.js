const Card = require("../models/card_model");
const wrap = require("../utils/async_handler");
const { skipCount, limitCount } = require("../utils/pagination");
const { success, throwError } = require("../utils/response");
const { deleteWebPath } = require("../utils/upload_files");

const MAX_CARDS_PER_SET = 200;
const notFound = () => throwError({ message: "Requested ID not found", status: 404 });

// delete image files that no card set uses any more
const purgeUnused = async (paths) => {
  for (const p of new Set(paths.filter(Boolean))) {
    const used = await Card.exists({ $or: [{ cover: p }, { cards: p }] });
    if (!used) await deleteWebPath(p);
  }
};

/* ======================= public ======================= */

exports.list = wrap(async (req, res) => {
  const data = await Card.find()
    .sort({ createdAt: -1 })
    .skip(skipCount(req.query))
    .limit(limitCount(req.query));
  success(res, { message: "Result", data });
});

exports.detail = wrap(async (req, res) => {
  const data = await Card.findById(req.params.id);
  if (!data) notFound();
  success(res, { message: "Single data", data });
});

/* ======================= admin ======================= */

exports.create = wrap(async (req, res) => {
  const data = await Card.create(req.body);
  success(res, { message: "New data created", data });
});

exports.update = wrap(async (req, res) => {
  const old = await Card.findByIdAndUpdate(req.params.id, { $set: req.body }, { runValidators: true });
  if (!old) notFound();
  if (req.body.cover && req.body.cover !== old.cover) await purgeUnused([old.cover]);
  success(res, { message: "successfully updated", data: await Card.findById(req.params.id) });
});

exports.drop = wrap(async (req, res) => {
  const data = await Card.findByIdAndDelete(req.params.id);
  if (!data) notFound();
  await purgeUnused([data.cover, ...data.cards]);
  success(res, { message: "Successfully deleted", data });
});

// add images to a set
exports.createCard = wrap(async (req, res) => {
  const set = await Card.findById(req.params.id).select("cards");
  if (!set) notFound();
  const incoming = req.body.cards;
  if (set.cards.length + incoming.length > MAX_CARDS_PER_SET) {
    throwError({ message: `a set can hold at most ${MAX_CARDS_PER_SET} cards`, status: 422 });
  }
  const data = await Card.findByIdAndUpdate(
    req.params.id,
    { $push: { cards: { $each: incoming } } },
    { new: true }
  );
  success(res, { message: "Cards added successfully", data });
});

// remove images from a set
exports.deleteCard = wrap(async (req, res) => {
  const list = req.body.to_delete_cards;
  const data = await Card.findByIdAndUpdate(
    req.params.id,
    { $pull: { cards: { $in: list } } },
    { new: true }
  );
  if (!data) notFound();
  await purgeUnused(list);
  success(res, { message: "Cards deleted successfully", data });
});
