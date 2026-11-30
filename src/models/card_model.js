const mongoose = require("mongoose");
const { Schema } = mongoose;

// A "card set": one cover image + a list of card images.
// Field names are unchanged, so existing documents and the user app keep working.
const cardSchema = new Schema(
  {
    title: { type: String, trim: true, maxlength: 100, default: null },
    cover: { type: String, required: true, maxlength: 300 },
    cards: { type: [String], default: [] },
    ad_type: { type: String, enum: ["none", "interstitial", "rewarded"], default: "interstitial" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("card", cardSchema);
