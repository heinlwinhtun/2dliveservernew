require("dotenv").config();
const mongoose = require("mongoose");

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/twod_2d";
const SOURCE_API = "https://myanmartwod.site/api/twod";

const roundSchema = {
  set: { type: String, default: null },
  value: { type: String, default: null },
};
const sessionSchema = {
  modern: { type: String, default: null },
  internet: { type: String, default: null },
};

const twodSchema = new mongoose.Schema(
  {
    update_desc: { type: String, default: null },
    date: { type: String, required: true, unique: true },
    tw_1: { type: String },
    tw_2: { type: String },
    current_state: { type: String, enum: ["round_1", "round_2"], required: true },
    is_running: { type: Boolean, required: true },
    round_1: { type: roundSchema, default: null },
    round_2: { type: roundSchema, default: null },
    of_9_30: { type: sessionSchema, default: null },
    of_2_00: { type: sessionSchema, default: null },
  },
  { timestamps: true }
);

const TwoD = mongoose.models.two_d || mongoose.model("two_d", twodSchema);

async function fetchAllPages() {
  const allData = [];
  let page = 1;
  let hasMore = true;

  while (hasMore) {
    try {
      const res = await fetch(`${SOURCE_API}?page=${page}`);
      const json = await res.json();

      if (!json.status || !json.data || json.data.length === 0) {
        hasMore = false;
        break;
      }

      allData.push(...json.data);

      if (json.data.length < 20) {
        hasMore = false;
      } else {
        page++;
        await new Promise((r) => setTimeout(r, 300));
      }
    } catch (err) {
      console.error(`Page ${page} fetch error:`, err.message);
      hasMore = false;
    }
  }

  return allData;
}

async function main() {
  await mongoose.connect(MONGO_URI);

  const rawData = await fetchAllPages();
  console.log(`Fetched ${rawData.length} records`);

  if (rawData.length === 0) {
    await mongoose.disconnect();
    process.exit(0);
  }

  let inserted = 0;
  let skipped = 0;
  let errors = 0;

  for (const item of rawData) {
    try {
      const result = await TwoD.findOneAndUpdate(
        { date: item.date },
        {
          $setOnInsert: {
            update_desc: item.update_desc || null,
            date: item.date,
            tw_1: item.tw_1 || undefined,
            tw_2: item.tw_2 || undefined,
            current_state: item.current_state,
            is_running: false,
            round_1: item.round_1 ? { set: item.round_1.set, value: item.round_1.value } : null,
            round_2: item.round_2 ? { set: item.round_2.set, value: item.round_2.value } : null,
            of_9_30: item.of_9_30 ? { modern: item.of_9_30.modern, internet: item.of_9_30.internet } : null,
            of_2_00: item.of_2_00 ? { modern: item.of_2_00.modern, internet: item.of_2_00.internet } : null,
          },
        },
        { upsert: true, new: false }
      );

      result === null ? inserted++ : skipped++;
    } catch (err) {
      if (err.code === 11000) {
        skipped++;
      } else {
        errors++;
        console.error(`Error on ${item.date}:`, err.message);
      }
    }
  }

  console.log(`Inserted: ${inserted}, Skipped: ${skipped}, Errors: ${errors}`);

  await mongoose.disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});