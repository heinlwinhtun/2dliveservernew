const mongoose = require("mongoose");
const { Schema } = mongoose;

const appMessageSchema = new Schema(
  {
    title: { type: String, required: false, default: null, maxlength: 200 },
    cover: { type: String, required: false, default: null, maxlength: 300 },
    content: { type: String, required: false, default: null, maxlength: 2000 },
    show_image: { type: Boolean, required: false, default: false },
    show_status: { type: Boolean, required: false, default: false },
    action_url: { type: String, required: false, default: null, maxlength: 500 },
    action_text: { type: String, required: false, default: "Continue", maxlength: 100 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("app_message", appMessageSchema);