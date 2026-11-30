const TwoD = require("../models/two_d_model");
const wrap = require("../utils/async_handler");
const { skipCount, limitCount } = require("../utils/pagination");
const { success, throwError } = require("../utils/response");
const { getLiveIndex } = require("../services/market_fetch");
const stats = require("../services/two_d_stats");
const SOCKET = require("../sockets/live_socket");
const { todayKey } = require("../utils/time");

const notFound = () => throwError({ message: "request id not found", status: 404 });

/* ======================= public ======================= */

exports.live = wrap(async (req, res) => {
  const data = await getLiveIndex();
  if (!data) throwError({ message: "live data unavailable", status: 503 });
  res.set("Cache-Control", "public, max-age=2");
  success(res, { message: "Live data fetched", data });
});

exports.list = wrap(async (req, res) => {
  const data = await TwoD.find()
    .sort({ createdAt: -1 })
    .skip(skipCount(req.query))
    .limit(limitCount(req.query));
  success(res, { message: "Result", data });
});

exports.detail = wrap(async (req, res) => {
  const data = await TwoD.findById(req.params.id);
  if (!data) notFound();
  success(res, { message: "Single data", data });
});

const toTime = (s) => {
  const [d, m, y] = s.split("/").map(Number);
  return new Date(y, m - 1, d).getTime();
};

// newest by actual calendar date (the date field is DD/MM/YYYY text)
exports.latest = wrap(async (req, res) => {
  const rows = await TwoD.find().select("date").lean();
  let best = null;
  for (const r of rows) if (!best || toTime(r.date) > toTime(best.date)) best = r;
  const data = best ? await TwoD.findById(best._id) : null;
  success(res, { message: "Result", data });
});

exports.byMonth = wrap(async (req, res) => {
  const { year, month } = req.body; // validated numbers
  const mm = String(month).padStart(2, "0");
  const data = await TwoD.find({ date: new RegExp(`^\\d{2}/${mm}/${year}$`) }).sort({ createdAt: -1 });
  success(res, { message: "Result", data });
});

exports.byDates = wrap(async (req, res) => {
  const data = await TwoD.find({ date: { $in: req.body.dates } });
  success(res, { message: "Result", data });
});

exports.frequency = wrap(async (req, res) =>
  success(res, { message: "frequency data", data: await stats.frequency() }));

exports.missingNumbers = wrap(async (req, res) =>
  success(res, { message: "miss numbers", data: await stats.missingNumbers() }));

/* ======================= admin ======================= */

exports.create = wrap(async (req, res) => {
  const data = await TwoD.create(req.body);
  success(res, { message: "New data created", data });
});

exports.update = wrap(async (req, res) => {
  const data = await TwoD.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true, runValidators: true });
  if (!data) notFound();
  success(res, { message: "Data updated", data });
});

exports.drop = wrap(async (req, res) => {
  const data = await TwoD.findByIdAndDelete(req.params.id);
  if (!data) notFound();
  success(res, { message: "Successfully deleted", data });
});

// --- live controls: always act on TODAY's record, then push to every client ---
const findToday = async () => {
  const row = await TwoD.findOne({ date: todayKey() });
  if (!row) throwError({ message: "request date not found", status: 404 });
  return row;
};

const saveAndPush = async (id, patch, message) => {
  await TwoD.findByIdAndUpdate(id, patch);
  const updated = await TwoD.findById(id).lean();
  SOCKET.emitLive(updated);
  return { message, data: updated };
};

// Replaces the last digit of "set" and the last integer digit of "value"
exports.quickSet = wrap(async (req, res) => {
  const { nums, round } = req.body;
  const row = await findToday();
  const cur = row[round] || {};
  const [s, v] = nums.split("");
  const [setInt, setDec = "00"] = (cur.set || "0000.00").split(".");
  const [valInt, valDec = "00"] = (cur.value || "00000.00").split(".");
  const patch = {
    is_running: false,
    [round]: { set: `${setInt}.${setDec[0] || "0"}${s}`, value: `${valInt.slice(0, 4)}${v}.${valDec}` },
  };
  success(res, await saveAndPush(row._id, patch, "Successfully updated"));
});

exports.customSet = wrap(async (req, res) => {
  const { set, value, round } = req.body;
  const row = await findToday();
  success(res, await saveAndPush(row._id, { is_running: false, [round]: { set, value } }, "Successfully updated"));
});

exports.setTw = wrap(async (req, res) => {
  const row = await findToday();
  success(res, await saveAndPush(row._id, { tw_1: req.body.value }, "TW Successfully updated"));
});

exports.setModernInternet = wrap(async (req, res) => {
  const { modern, internet, type } = req.body;
  const row = await findToday();
  success(res, await saveAndPush(row._id, { [type]: { modern, internet } }, "Successfully updated"));
});
