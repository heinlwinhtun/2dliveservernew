const AppMessage = require("../models/app_message_model");
const wrap = require("../utils/async_handler");
const { success, throwError } = require("../utils/response");
const { deleteWebPath } = require("../utils/upload_files");

const notFound = () => throwError({ message: "request id not found", status: 404 });

const toBool = (val, fallback) => {
  if (typeof val === "boolean") return val;
  if (typeof val === "string") {
    const lower = val.trim().toLowerCase();
    if (lower === "true" || lower === "1") return true;
    if (lower === "false" || lower === "0") return false;
  }
  return fallback;
};

const normalizePayload = (body = {}, existing = null) => {
  const payload = { ...body };

  if ("show_image" in payload) {
    payload.show_image = toBool(payload.show_image, existing ? existing.show_image : false);
  }
  if ("show_status" in payload) {
    payload.show_status = toBool(payload.show_status, existing ? existing.show_status : false);
  }
  if ("title" in payload && payload.title === "") payload.title = null;
  if ("content" in payload && payload.content === "") payload.content = null;
  if ("action_url" in payload && payload.action_url === "") payload.action_url = null;
  if ("action_text" in payload && (!payload.action_text || !String(payload.action_text).trim())) {
    payload.action_text = "Continue";
  }

  return payload;
};

/* ---------- public ---------- */
// App startup / home screen: returns active message or null if hidden
exports.active = wrap(async (req, res) => {
  const data = await AppMessage.findOne({ show_status: true }).sort({ updatedAt: -1 });
  success(res, { message: "Active app message", data: data || null });
});

exports.list = wrap(async (req, res) => {
  const data = await AppMessage.find().sort({ updatedAt: -1 });
  success(res, { message: "Result", data });
});

exports.detail = wrap(async (req, res) => {
  const data = await AppMessage.findById(req.params.id);
  if (!data) notFound();
  success(res, { message: "Single data", data });
});

/* ---------- admin ---------- */
exports.create = wrap(async (req, res) => {
  const payload = normalizePayload(req.body);
  const data = await AppMessage.create(payload);
  success(res, { message: "New app message created", data });
});

exports.update = wrap(async (req, res) => {
  const current = await AppMessage.findById(req.params.id);
  if (!current) notFound();

  const payload = normalizePayload(req.body, current);
  const updated = await AppMessage.findByIdAndUpdate(
    req.params.id,
    { $set: payload },
    { new: true, runValidators: true }
  );

  if (payload.cover && current.cover && payload.cover !== current.cover) {
    await deleteWebPath(current.cover).catch(() => {});
  }

  success(res, { message: "App message updated", data: updated });
});

exports.drop = wrap(async (req, res) => {
  const deleted = await AppMessage.findByIdAndDelete(req.params.id);
  if (!deleted) notFound();

  if (deleted.cover) {
    await deleteWebPath(deleted.cover).catch(() => {});
  }

  success(res, { message: "Successfully deleted", data: deleted });
});