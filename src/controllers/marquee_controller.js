const Marquee = require("../models/marquee_model");
const wrap = require("../utils/async_handler");
const { success, throwError } = require("../utils/response");

const notFound = () =>
  throwError({ message: "Marquee not found", status: 404 });

// Public / User: active ဖြစ်နေသော marquee များကိုသာ ယူရန်
exports.listActive = wrap(async (req, res) => {
  const data = await Marquee.find({ active: true }).sort({ createdAt: -1 });
  success(res, { message: "active marquees", data });
});

// Admin: အားလုံး ယူရန်
exports.listAll = wrap(async (req, res) => {
  const data = await Marquee.find().sort({ createdAt: -1 });
  success(res, { message: "all marquees", data });
});

// Admin: အသစ်ထည့်ရန်
exports.create = wrap(async (req, res) => {
  const payload = {
    ...req.body,
    actionUrl: req.body.actionUrl?.trim() ? req.body.actionUrl.trim() : null,
  };
  const data = await Marquee.create(payload);
  success(res, { message: "marquee created", data });
});

// Admin: ပြင်ရန် (On/Off toggle အပါအဝင်)
exports.update = wrap(async (req, res) => {
  const payload = { ...req.body };
  if ("actionUrl" in payload) {
    payload.actionUrl = payload.actionUrl?.trim()
      ? payload.actionUrl.trim()
      : null;
  }
  const data = await Marquee.findByIdAndUpdate(
    req.params.id,
    { $set: payload },
    { new: true, runValidators: true }
  );
  if (!data) notFound();
  success(res, { message: "marquee updated", data });
});

// Admin: ဖျက်ရန်
exports.remove = wrap(async (req, res) => {
  const data = await Marquee.findByIdAndDelete(req.params.id);
  if (!data) notFound();
  success(res, { message: "marquee deleted", data });
});