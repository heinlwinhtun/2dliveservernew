const Admin = require("../models/admin_model");
const { verifyAccess } = require("../utils/tokens");
const { HttpError } = require("../utils/response");

// One middleware = token check + DB check + role check.
// Looking the admin up on every request means a password change
// (token_version bump) or a deleted admin takes effect immediately.
exports.requireAdmin = (roles = ["admin"]) => async (req, res, next) => {
  try {
    const [scheme, token] = (req.headers.authorization || "").split(" ");
    if (!scheme || scheme.toLowerCase() !== "bearer" || !token) {
      throw new HttpError("authentication required", 401);
    }
    const payload = verifyAccess(token);
    const admin = await Admin.findById(payload.sub).select("-password");
    if (!admin || (admin.token_version || 0) !== payload.tv) {
      throw new HttpError("invalid_token", 401);
    }
    if (!roles.includes(admin.role)) {
      throw new HttpError("You don't have this permission", 403);
    }
    req.admin = admin;
    next();
  } catch (err) {
    next(err);
  }
};
