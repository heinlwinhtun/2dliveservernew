const mongoose = require("mongoose");
const { Schema } = mongoose;

const threeDSchema = new Schema(
  {
    date: { type: String, required: true },
    num: { type: String, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("three_d", threeDSchema);
