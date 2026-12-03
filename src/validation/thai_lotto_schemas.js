const Joi = require("joi");

const digits = (n) =>
  Joi.string()
    .pattern(new RegExp(`^\\d{${n}}$`))
    .messages({
      "string.base": '{{#label}} must be a string (keep leading zeros, e.g. "034909")',
      "string.pattern.base": `{{#label}} must be exactly ${n} digits`,
    });

// exactly n numbers, each with `len` digits
const numbers = (len, n) =>
  Joi.array().items(digits(len)).length(n).required()
    .messages({ "array.length": `{{#label}} must contain exactly ${n} numbers` });

const realDate = (value, helpers) => {
  const d = new Date(`${value}T00:00:00Z`);
  const ok = !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value && value >= "2000-01-01" && value <= "2100-12-31";
  return ok ? value : helpers.error("any.invalid");
};
const drawDate = Joi.string()
  .pattern(/^\d{4}-\d{2}-\d{2}$/)
  .custom(realDate)
  .messages({
    "string.pattern.base": "{{#label}} must look like YYYY-MM-DD",
    "any.invalid": "{{#label}} is not a real date",
  });

// Thai government lottery: 1 + 2 + 2 + 2 + 1 + 5 + 10 + 50 + 100 numbers per draw
const draw = Joi.object({
  date: drawDate.required(),
  prize: Joi.object({
    first_prize: digits(6).required(),
    near_first_prize: numbers(6, 2),
    first_3_digits: numbers(3, 2),
    last_3_digits: numbers(3, 2),
    last_2_digits: digits(2).required(),
    second_prize: numbers(6, 5),
    third_prize: numbers(6, 10),
    fourth_prize: numbers(6, 50),
    fifth_prize: numbers(6, 100),
  }).required(),
});

exports.create = draw;
exports.update = draw; // full replace on purpose: a half-edited prize list is worse than none
exports.dateParam = Joi.object({ date: drawDate.required() });
exports.check = Joi.object({ number: digits(6).required(), date: drawDate });
exports.listQuery = Joi.object({
  page: Joi.number().integer().min(1).max(100000),
  limit: Joi.number().integer().min(1).max(100),
});
