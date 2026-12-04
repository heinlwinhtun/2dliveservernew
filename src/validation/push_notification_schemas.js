const Joi = require("joi");

// an image we stored ourselves, or any https URL (FCM downloads it, not our server)
const uploadedImage = Joi.string().max(300).pattern(/^\/uploads\/(?:[\w-]+\/)*[\w-]+\.(?:jpe?g|png|webp|gif)$/i);
const httpsImage = Joi.string().trim().uri({ scheme: ["https"] }).max(500);

exports.send = Joi.object({
  title: Joi.string().trim().min(1).max(100).required(),
  body: Joi.string().trim().min(1).max(500).required(),
  // FCM topic name rules; the exact allow-list (if any) comes from NOTIFICATION_TOPICS in .env
  topic: Joi.string().pattern(/^[a-zA-Z0-9\-_.~%]{1,100}$/).required()
    .messages({ "string.pattern.base": "topic may only contain letters, digits and - _ . ~ %" }),
  image_url: Joi.alternatives()
    .try(uploadedImage, httpsImage)
    .allow("", null)
    .messages({ "alternatives.match": "image_url must be an uploaded image or an https URL" }),
});
