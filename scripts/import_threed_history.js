require('dotenv').config();
const mongoose = require('mongoose');
const https = require('https');

mongoose.connect(process.env.MONGO_URI);

const threedSchema = new mongoose.Schema({
  date: String,
  num: String,
}, { timestamps: true });

const ThreedModel = mongoose.model('three_d', threedSchema);

async function fetchPage(page) {
  return new Promise((resolve, reject) => {
    https.get(`https://myanmartwod.site/api/threed?page=${page}`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(JSON.parse(data)));
      res.on('error', reject);
    }).on('error', reject);
  });
}

async function importAll() {
  let page = 1;
  let totalImported = 0;

  while (true) {
    console.log(`Fetching page ${page}...`);
    const json = await fetchPage(page);
    const data = json.data || json.results || json;

    if (!Array.isArray(data) || data.length === 0) {
      console.log('No more data');
      break;
    }

    for (const item of data) {
      try {
        await ThreedModel.updateOne(
          { date: item.date },
          { $set: { date: item.date, num: item.num } },
          { upsert: true }
        );
        totalImported++;
      } catch (e) {
        console.log('Skip:', item.date, e.message);
      }
    }

    console.log(`Page ${page} done — ${data.length} records`);
    page++;
    await new Promise(r => setTimeout(r, 500));
  }

  console.log(`✅ Total imported: ${totalImported}`);
  mongoose.disconnect();
}

importAll().catch(console.error);
