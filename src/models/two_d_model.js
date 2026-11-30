const mongoose = require("mongoose");
const { Schema } = mongoose;

const roundValue = {
  set: { type: String, default: null },
  value: { type: String, default: null },
};
const modernInternet = {
  modern: { type: String, default: null },
  internet: { type: String, default: null },
};

const twoDSchema = new Schema(
  {
    update_desc: { type: String, default: null },
    date: { type: String, required: true, unique: true }, // DD/MM/YYYY
    tw_1: { type: String },
    tw_2: { type: String },
    current_state: { type: String, enum: ["round_1", "round_2"], required: true },
    is_running: { type: Boolean, required: true },
    round_1: { type: roundValue, default: null }, // 9:30 -> 12:00:59
    round_2: { type: roundValue, default: null }, // 2:00 -> 4:30:13
    of_9_30: { type: modernInternet, default: null },
    of_2_00: { type: modernInternet, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("two_d", twoDSchema);
