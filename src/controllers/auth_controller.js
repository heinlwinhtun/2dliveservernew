const bcrypt = require("bcryptjs");
const Admin = require("../models/admin_model");
const tokens = require("../utils/tokens");
const { config } = require("../config/env");
const wrap = require("../utils/async_handler");
const { success, throwError } = require("../utils/response");

// Compared against when the email does not exist, so response time does not
// reveal which emails are real admins.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", config.bcryptRounds);

const publicAdmin = (a) => ({
  _id: a._id, email: a.email, role: a.role, createdAt: a.createdAt, updatedAt: a.updatedAt,
});
const issue = (admin) => ({ token: tokens.signAccess(admin), refresh_token: tokens.signRefresh(admin) });
const byEmail = (email) => Admin.findOne({ email }).collation({ locale: "en", strength: 2 }); // case-insensitive

exports.login = wrap(async (req, res) => {
  const { email, password } = req.body;
  const admin = await byEmail(email);
  const ok = await bcrypt.compare(password, admin ? admin.password : DUMMY_HASH);
  if (!admin || !ok) throwError({ message: "invalid credentials", status: 401 });
  success(res, { message: "Login success", data: { auth: publicAdmin(admin), ...issue(admin) } });
});

exports.refresh = wrap(async (req, res) => {
  const payload = tokens.verifyRefresh(req.body.refresh_token);
  const admin = await Admin.findById(payload.sub);
  if (!admin || (admin.token_version || 0) !== payload.tv) {
    throwError({ message: "invalid_refresh_token", status: 401 });
  }
  success(res, { message: "generated new token", data: tokens.signAccess(admin) });
});

exports.me = wrap(async (req, res) =>
  success(res, { message: "profile data", data: publicAdmin(req.admin) }));

// Changing the password revokes every token issued before (token_version++),
// then returns fresh tokens so the current session keeps working.
exports.changePassword = wrap(async (req, res) => {
  const { old_password, new_password } = req.body;
  const admin = await Admin.findById(req.admin._id);
  if (!admin || !(await bcrypt.compare(old_password, admin.password))) {
    throwError({ message: "Invalid old password", status: 401 });
  }
  const updated = await Admin.findByIdAndUpdate(
    admin._id,
    { $set: { password: await bcrypt.hash(new_password, config.bcryptRounds) }, $inc: { token_version: 1 } },
    { new: true }
  );
  success(res, { message: "new data updated", data: { auth: publicAdmin(updated), ...issue(updated) } });
});

exports.createAdmin = wrap(async (req, res) => {
  const { email, password } = req.body;
  if (await byEmail(email)) throwError({ message: "Admin already exists", status: 409 });
  const admin = await Admin.create({
    email, role: "admin", password: await bcrypt.hash(password, config.bcryptRounds),
  });
  success(res, { message: "Admin created successfully", data: publicAdmin(admin) });
});
