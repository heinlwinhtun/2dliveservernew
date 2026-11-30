const Joi = require("joi");

// ---- reusable pieces ----
const DATE_2D = /^(0[1-9]|[12]\d|3[01])\/(0[1-9]|1[0-2])\/\d{4}$/; // DD/MM/YYYY
const DATE_ISO = /^\d{4}-\d{2}-\d{2}[\dT:.+\-Z]*$/; // 2024-01-16 or 2024-01-16T00:00:00+07:00
const INDEX_NUM = /^\d{1,6}\.\d{1,2}$/; // 1405.09 / 33688.08

const date2d = Joi.string().pattern(DATE_2D);
const dateIso = Joi.string().max(40).pattern(DATE_ISO);
const indexNum = Joi.string().pattern(INDEX_NUM);
const digits = Joi.string().pattern(/^\d{1,5}$/);
const roundName = Joi.string().valid("round_1", "round_2");
const year = Joi.number().integer().min(2000).max(2100);

// ---- public query / search ----
exports.listQuery = Joi.object({
  page: Joi.number().integer().min(1).max(100000),
  limit: Joi.number().integer().min(1).max(200),
  year: Joi.string().pattern(/^\d{4}$/),
});
exports.twoDByMonth = Joi.object({
  year: year.required(),
  month: Joi.number().integer().min(1).max(12).required(),
});
exports.twoDByDates = Joi.object({
  dates: Joi.array().items(date2d).max(62).required(),
});
exports.threeDByYear = Joi.object({ year: year.required() });
exports.threeDByDate = Joi.object({ date: dateIso.required() });

// ---- admin: 2D records ----
const roundObj = Joi.object({ set: indexNum.allow(null), value: indexNum.allow(null) }).allow(null);
const miObj = Joi.object({ modern: digits.allow(null), internet: digits.allow(null) }).allow(null);

const twoDFields = (required) => {
  const r = (s) => (required ? s.required() : s);
  return {
    update_desc: Joi.string().max(100).allow(null, ""),
    date: r(date2d),
    tw_1: Joi.string().max(20).allow(null, ""),
    tw_2: Joi.string().max(20).allow(null, ""),
    current_state: r(roundName),
    is_running: r(Joi.boolean()),
    round_1: roundObj,
    round_2: roundObj,
    of_9_30: miObj,
    of_2_00: miObj,
  };
};
exports.twoDCreate = Joi.object(twoDFields(true));
exports.twoDUpdate = Joi.object(twoDFields(false)).min(1);

// ---- admin: 2D live controls ----
exports.liveQuickSet = Joi.object({
  nums: Joi.string().pattern(/^\d{2}$/).required(),
  round: roundName.required(),
});
exports.liveCustomSet = Joi.object({
  set: indexNum.required(),
  value: indexNum.required(),
  round: roundName.required(),
});
exports.liveTw = Joi.object({ value: Joi.string().trim().min(1).max(20).required() });
exports.liveModernInternet = Joi.object({
  modern: digits.required(),
  internet: digits.required(),
  type: Joi.string().valid("of_9_30", "of_2_00").required(),
});

// ---- admin: 3D ----
exports.threeDCreate = Joi.object({
  date: dateIso.required(),
  num: Joi.string().pattern(/^\d{3}$/).required(),
});
exports.threeDUpdate = Joi.object({
  date: dateIso,
  num: Joi.string().pattern(/^\d{3}$/),
}).min(1);

// ---- admin: holidays ----
const holidayItem = Joi.object({
  date: dateIso.required(),
  description: Joi.string().max(200).allow(null, ""),
});
exports.holidayCreate = holidayItem;
exports.holidayUpdate = Joi.object({
  date: dateIso,
  description: Joi.string().max(200).allow(null, ""),
}).min(1);
exports.holidayImport = Joi.array().items(holidayItem).min(1).max(500).required();

// ---- admin: auth ----
const password = Joi.string()
  .min(10).max(72) // bcrypt only uses the first 72 bytes
  .pattern(/[A-Za-z]/).pattern(/\d/)
  .messages({ "string.pattern.base": "password must contain letters and numbers" });

exports.login = Joi.object({
  email: Joi.string().trim().max(254).required(),
  password: Joi.string().max(128).required(),
});
exports.refresh = Joi.object({ refresh_token: Joi.string().max(2048).required() });
exports.createAdmin = Joi.object({
  email: Joi.string().trim().lowercase().email({ tlds: { allow: false } }).max(254).required(),
  password: password.required(),
});
exports.changePassword = Joi.object({
  old_password: Joi.string().max(128).required(),
  new_password: password.required(),
});
// ---- admin: card sets ----
const uploadPath = Joi.string().max(300).pattern(/^\/uploads\/(?:[\w-]+\/)*[\w-]+\.(?:jpe?g|png|webp|gif)$/i);
const cardTitle = Joi.string().trim().max(100).allow(null, "");
const adType = Joi.string().valid("none", "interstitial", "rewarded");

exports.cardCreate = Joi.object({
  title: cardTitle,
  ad_type: adType,
  cover: uploadPath.required(),
  cards: Joi.array().items(uploadPath).single().max(200),
});
exports.cardUpdate = Joi.object({ title: cardTitle, ad_type: adType, cover: uploadPath }).min(1);
exports.cardAdd = Joi.object({
  cards: Joi.array().items(uploadPath).single().min(1).max(20).required(),
});
exports.cardRemove = Joi.object({
  to_delete_cards: Joi.array().items(Joi.string().max(300)).single().min(1).max(100).required(),
});

// ---- admin: sliders (banners) ----
const linkUrl = Joi.string().trim().uri({ scheme: ["http", "https"] }).max(500).allow(null, "");
exports.sliderCreate = Joi.object({ cover: uploadPath.required(), url: linkUrl });
exports.sliderUpdate = Joi.object({ cover: uploadPath, url: linkUrl }).min(1);


const urlOrEmpty = Joi.string()
  .trim()
  .max(500)
  .uri({ scheme: ["http", "https"] })
  .allow(null, "");

exports.marqueeCreate = Joi.object({
  text: Joi.string().trim().min(1).max(500).required(),
  actionUrl: urlOrEmpty,
  active: Joi.boolean().default(true),
});

exports.marqueeUpdate = Joi.object({
  text: Joi.string().trim().min(1).max(500),
  actionUrl: urlOrEmpty,
  active: Joi.boolean(),
}).min(1);