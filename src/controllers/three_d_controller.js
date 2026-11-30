const ThreeD = require("../models/three_d_model");
const wrap = require("../utils/async_handler");
const { skipCount, limitCount } = require("../utils/pagination");
const { success, throwError } = require("../utils/response");

const notFound = (m = "request id not found") => throwError({ message: m, status: 404 });

exports.list = wrap(async (req, res) => {
  const { year } = req.query; // validated: 4 digits or undefined
  const data = year
    ? await ThreeD.find({ date: new RegExp(`^${year}`) })
    : await ThreeD.find().skip(skipCount(req.query)).limit(limitCount(req.query)).sort({ date: -1 });
  success(res, { message: "Result", data });
});

exports.detail = wrap(async (req, res) => {
  const data = await ThreeD.findById(req.params.id);
  if (!data) notFound();
  success(res, { message: "Single data", data });
});

exports.byDate = wrap(async (req, res) => {
  const data = await ThreeD.findOne({ date: req.body.date });
  if (!data) notFound("request date not found");
  success(res, { message: "Result", data });
});

exports.byYear = wrap(async (req, res) => {
  const data = await ThreeD.find({ date: new RegExp(`^${req.body.year}`) });
  success(res, { message: "Result", data });
});

/* ---- admin ---- */
exports.create = wrap(async (req, res) => {
  const data = await ThreeD.create(req.body);
  success(res, { message: "New data created", data });
});

exports.update = wrap(async (req, res) => {
  const data = await ThreeD.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true, runValidators: true });
  if (!data) notFound();
  success(res, { message: "Data updated", data });
});

exports.drop = wrap(async (req, res) => {
  const data = await ThreeD.findByIdAndDelete(req.params.id);
  if (!data) notFound();
  success(res, { message: "Successfully deleted", data });
});
