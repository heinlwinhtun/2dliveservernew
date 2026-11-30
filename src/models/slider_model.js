const mongoose = require("mongoose");
const { Schema } = mongoose;

// Same collection + fields as before ("slider": cover, url)
const sliderSchema = new Schema(
  {
    cover: { type: String, required: true, maxlength: 300 },
    url: { type: String, default: null, maxlength: 500 }, // link opened when the banner is tapped
  },
  { timestamps: true }
);

module.exports = mongoose.model("slider", sliderSchema);
