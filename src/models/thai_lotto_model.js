const mongoose = require("mongoose");
const { Schema } = mongoose;

const prizeSchema = new Schema(
  {
    first_prize: { type: String, required: true },
    near_first_prize: { type: [String], required: true },
    first_3_digits: { type: [String], required: true },
    last_3_digits: { type: [String], required: true },
    last_2_digits: { type: String, required: true },
    second_prize: { type: [String], required: true },
    third_prize: { type: [String], required: true },
    fourth_prize: { type: [String], required: true },
    fifth_prize: { type: [String], required: true },
  },
  { _id: false }
);

// One document per draw. "date" is the draw date (YYYY-MM-DD) and is unique.
// Numbers are Strings on purpose: "034909" must keep its leading zero.
const thaiLottoSchema = new Schema(
  {
    date: { type: String, required: true, unique: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    prize: { type: prizeSchema, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("thai_lotto", thaiLottoSchema);
