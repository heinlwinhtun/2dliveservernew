// Create the first admin on a fresh database:
//   ADMIN_EMAIL=me@example.com node scripts/seed_admin.js      (password is asked, hidden)
require("dotenv").config();
const readline = require("readline");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const Admin = require("../src/models/admin_model");

const ask = (q) =>
  new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    const write = rl._writeToOutput;
    rl._writeToOutput = (s) => (s.includes(q) ? write.call(rl, s) : write.call(rl, "*"));
    rl.question(q, (a) => { rl.close(); process.stdout.write("\n"); resolve(a); });
  });

(async () => {
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  if (!email) throw new Error("set ADMIN_EMAIL");
  const password = process.env.ADMIN_PASSWORD || (await ask("Password (min 10, letters + numbers): "));
  if (password.length < 10 || password.length > 72 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    throw new Error("password must be 10-72 chars and contain letters and numbers");
  }
  await mongoose.connect(process.env.MONGO_URI);
  if (await Admin.findOne({ email })) throw new Error("admin already exists");
  await Admin.create({ email, role: "admin", password: await bcrypt.hash(password, 12) });
  console.log("Admin created:", email);
  await mongoose.disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });
