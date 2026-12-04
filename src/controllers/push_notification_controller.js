const fcm = require("../utils/push_fcm"); // keep as a module reference (easy to stub in tests)
const wrap = require("../utils/async_handler");
const { success, throwError } = require("../utils/response");

const allowedTopics = () =>
  (process.env.NOTIFICATION_TOPICS || "").split(",").map((s) => s.trim()).filter(Boolean);

// "/uploads/..." -> "https://your-domain/uploads/..." (devices need a public URL)
const toPublicUrl = (value) => {
  if (!value) return undefined;
  if (!value.startsWith("/uploads")) return value;
  const base = (process.env.PUBLIC_BASE_URL || "").replace(/\/+$/, "");
  if (!base) throwError({ message: "PUBLIC_BASE_URL is not configured on the server", status: 500 });
  return base + value;
};

exports.send = wrap(async (req, res) => {
  const { title, body, topic, image_url } = req.body;

  const allowed = allowedTopics();
  if (allowed.length && !allowed.includes(topic)) {
    throwError({ message: `topic not allowed (allowed: ${allowed.join(", ")})`, status: 422 });
  }

  const messageId = await fcm.sendToTopic({ topic, title, body, imageUrl: toPublicUrl(image_url) });
  console.log(JSON.stringify({ t: new Date().toISOString(), push: true, admin: String(req.admin._id), topic, messageId }));
  success(res, { message: "Notification sent", data: { message_id: messageId } });
});
