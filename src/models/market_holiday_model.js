const mongoose = require("mongoose");
const { Schema } = mongoose;

// SET (Thai stock exchange) holidays - 2D does not run on these days
const holidaySchema = new Schema(
  {
    date: { type: String, required: true },
    description: { type: String, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("set_holiday", holidaySchema);
