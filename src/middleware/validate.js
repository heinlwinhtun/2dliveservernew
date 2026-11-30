const { HttpError } = require("../utils/response");

// Validates + sanitizes req[source]. Unknown fields are stripped, so a client
// can never write fields we did not explicitly allow (mass-assignment).
exports.validate = (schema, source = "body") => (req, res, next) => {
  const { value, error } = schema.validate(req[source], {
    abortEarly: true,
    stripUnknown: true,
    convert: true,
  });
  if (error) {
    return next(new HttpError(error.details[0].message.replace(/"/g, ""), 422));
  }
  req[source] = value;
  next();
};

// mongoose.isValidObjectId() also accepts any 12-char string; be strict.
exports.validateId = (req, res, next) =>
  /^[a-f\d]{24}$/i.test(req.params.id)
    ? next()
    : next(new HttpError("invalid request id", 422));
