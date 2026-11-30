const TwoD = require("../models/two_d_model");

const extractNumbers = (round) => {
  if (!round) return null;
  let nums = "";
  if (round.set) nums += round.set.slice(-1);
  if (round.value) nums += round.value.split(".")[0].slice(-1);
  return nums.length === 2 ? nums : null;
};

// includeRunning=false skips the round that is still live (its digits can still change)
const collectNumbers = (rows, includeRunning) => {
  const out = [];
  for (const row of rows) {
    for (const name of ["round_1", "round_2"]) {
      const n = extractNumbers(row[name]);
      if (!n) continue;
      if (!includeRunning && row.is_running === true && row.current_state === name) continue;
      out.push(n);
    }
  }
  return out;
};

exports.missingNumbers = async ({ includeRunning = false } = {}) => {
  const rows = await TwoD.find().sort({ createdAt: -1 }).limit(5).lean();
  const seen = new Set(collectNumbers(rows, includeRunning).join("").split(""));
  const missing = [];
  for (let i = 0; i <= 9; i++) if (!seen.has(String(i))) missing.push(i);
  return { title: "Last 5 Days 2D Missed Numbers", result: missing };
};

exports.frequency = async ({ includeRunning = false } = {}) => {
  const rows = await TwoD.find().sort({ createdAt: -1 }).limit(15).lean();
  const result = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i, 0]));
  for (const ch of collectNumbers(rows, includeRunning).join("")) result[ch]++;
  return { title: "Last 15 Days 2D Frequency Numbers", result };
};
