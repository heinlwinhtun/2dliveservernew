const jwt = require("jsonwebtoken");
const { config } = require("../config/env");
const { HttpError } = require("./response");

const ISSUER = "twod-live-api";
const ALG = "HS256";

const sign = (admin, use, secret, expiresIn) =>
  jwt.sign({ role: admin.role, tv: admin.token_version || 0, use }, secret, {
    subject: String(admin._id),
    issuer: ISSUER,
    algorithm: ALG,
    expiresIn,
  });

const verify = (token, secret, use, expiredMsg, invalidMsg) => {
  try {
    const payload = jwt.verify(token, secret, { algorithms: [ALG], issuer: ISSUER });
    if (payload.use !== use || !payload.sub) throw new Error("wrong token type");
    return payload;
  } catch (err) {
    throw new HttpError(err.name === "TokenExpiredError" ? expiredMsg : invalidMsg, 401);
  }
};

exports.signAccess = (admin) =>
  sign(admin, "access", process.env.JWT_SECRET_KEY, config.accessTtl);
exports.signRefresh = (admin) =>
  sign(admin, "refresh", process.env.JWT_REFRESH_SECRET_KEY, config.refreshTtl);
exports.verifyAccess = (t) =>
  verify(t, process.env.JWT_SECRET_KEY, "access", "token_expired", "invalid_token");
exports.verifyRefresh = (t) =>
  verify(t, process.env.JWT_REFRESH_SECRET_KEY, "refresh", "refresh_token_expired", "invalid_refresh_token");
