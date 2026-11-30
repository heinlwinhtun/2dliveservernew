const Holiday = require("../models/market_holiday_model");
const wrap = require("../utils/async_handler");
const { success, throwError } = require("../utils/response");

const notFound = () => throwError({ message: "request id not found", status: 404 });

exports.list = wrap(async (req, res) =>
  success(res, { message: "result", data: await Holiday.find() }));

exports.detail = wrap(async (req, res) => {
  const data = await Holiday.findById(req.params.id);
  if (!data) notFound();
  success(res, { message: "single data", data });
});

/* ---- admin ---- */
exports.create = wrap(async (req, res) =>
  success(res, { message: "new data created", data: await Holiday.create(req.body) }));

exports.update = wrap(async (req, res) => {
  const data = await Holiday.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true, runValidators: true });
  if (!data) notFound();
  success(res, { message: "data updated", data });
});

exports.drop = wrap(async (req, res) => {
  const data = await Holiday.findByIdAndDelete(req.params.id);
  if (!data) notFound();
  success(res, { message: "successfully deleted", data });
});

// Replace the whole list. Body is already validated, and we insert the new
// rows BEFORE deleting the old ones, so a failure can never leave you with none.
exports.importAll = wrap(async (req, res) => {
  const inserted = await Holiday.insertMany(req.body);
  await Holiday.deleteMany({ _id: { $nin: inserted.map((d) => d._id) } });
  success(res, { message: "success", data: "import success" });
});
