const mongoose = require("mongoose");
const { Schema } = mongoose;

const adminSchema = new Schema(
  {
    email: { type: String, required: true, unique: true },
    role: { type: String, default: "admin" },
    password: { type: String, required: true },
    // bump this to revoke every token already issued to this admin
    token_version: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("auth", adminSchema);
