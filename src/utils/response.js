class HttpError extends Error {
  constructor(message, status = 500) {
    super(message);
    this.status = status;
    this.expose = true; // safe to show message to the client
  }
}

const success = (res, { message = "success", status = 200, data = null } = {}) =>
  res.status(status).json({ status: true, message, data });

const throwError = ({ message = "server error", status = 500 } = {}) => {
  throw new HttpError(message, status);
};

module.exports = { HttpError, success, throwError };
