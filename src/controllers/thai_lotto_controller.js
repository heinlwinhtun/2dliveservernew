const ThaiLotto = require("../models/thai_lotto_model");
const wrap = require("../utils/async_handler");
const { skipCount, limitCount } = require("../utils/pagination");
const { success, throwError } = require("../utils/response");
const { checkTicket } = require("../services/thai_lotto_check");

const notFound = (m = "draw not found") => throwError({ message: m, status: 404 });
const cache = (res, seconds) => res.set("Cache-Control", `public, max-age=${seconds}`);

/* ---------------- public ---------------- */

// compact list (no 2nd-5th prize arrays) so the list screen stays light
exports.list = wrap(async (req, res) => {
  const data = await ThaiLotto.find()
    .select("date prize.first_prize prize.near_first_prize prize.first_3_digits prize.last_3_digits prize.last_2_digits")
    .sort({ date: -1 })
    .skip(skipCount(req.query))
    .limit(limitCount(req.query))
    .lean();
  cache(res, 60);
  success(res, { message: "Result", data });
});

exports.latest = wrap(async (req, res) => {
  const data = await ThaiLotto.findOne().sort({ date: -1 }).lean();
  if (!data) notFound("no draw yet");
  cache(res, 60);
  success(res, { message: "Result", data });
});

exports.byDate = wrap(async (req, res) => {
  const data = await ThaiLotto.findOne({ date: req.params.date }).lean();
  if (!data) notFound();
  cache(res, 300);
  success(res, { message: "Result", data });
});

exports.detail = wrap(async (req, res) => {
  const data = await ThaiLotto.findById(req.params.id).lean();
  if (!data) notFound();
  success(res, { message: "Single data", data });
});

// POST, but read-only: "did my ticket win?"   body: { number: "402701", date?: "2026-10-01" }
exports.check = wrap(async (req, res) => {
  const { number, date } = req.body;
  const draw = date
    ? await ThaiLotto.findOne({ date }).lean()
    : await ThaiLotto.findOne().sort({ date: -1 }).lean();
  if (!draw) notFound(date ? "no draw on that date" : "no draw yet");
  success(res, { message: "Result", data: { date: draw.date, number, ...checkTicket(number, draw.prize) } });
});

/* ---------------- admin ---------------- */

exports.create = wrap(async (req, res) => {
  if (await ThaiLotto.exists({ date: req.body.date })) {
    throwError({ message: "a draw for this date already exists (use update)", status: 409 });
  }
  const data = await ThaiLotto.create(req.body);
  success(res, { message: "New draw created", data });
});

exports.update = wrap(async (req, res) => {
  const data = await ThaiLotto.findByIdAndUpdate(
    req.params.id,
    { $set: { date: req.body.date, prize: req.body.prize } },
    { new: true, runValidators: true }
  );
  if (!data) notFound();
  success(res, { message: "Draw updated", data });
});

exports.drop = wrap(async (req, res) => {
  const data = await ThaiLotto.findByIdAndDelete(req.params.id);
  if (!data) notFound();
  success(res, { message: "Successfully deleted", data });
});
