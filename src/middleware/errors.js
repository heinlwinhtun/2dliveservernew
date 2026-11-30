const { HttpError } = require("../utils/response");

exports.notFound = (req, res, next) => next(new HttpError("Route Not Found", 404));

// eslint-disable-next-line no-unused-vars
exports.errorHandler = (err, req, res, next) => {
  let status = err.status || err.statusCode || 500;
  let message = err.message;

  if (err.type === "entity.parse.failed") {
    status = 400; message = "invalid JSON body";
  } else if (err.type === "entity.too.large") {
    status = 413; message = "payload too large";
  } else if (err.name === "CastError") {
    status = 422; message = "invalid value";
  } else if (err.name === "ValidationError" && err.errors) {
    status = 422; message = Object.values(err.errors)[0].message;
  } else if (err.code === 11000) {
    status = 409; message = "duplicate data";
  } else if (!(err instanceof HttpError) && status >= 500) {
    // unexpected error: log it, never leak internals to the client
    console.error(err);
    message = "server error";
  }

  if (res.headersSent) return;
  res.status(status).json({ status: false, message, data: null });
};
