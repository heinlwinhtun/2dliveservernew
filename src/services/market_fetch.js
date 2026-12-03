// const axios = require("axios");
// const cheerio = require("cheerio");

// const SOURCE_URL = "https://www.set.or.th/en/market/index/set/overview";
// const CACHE_MS = 3000;

// let cache = { at: 0, value: null };
// let inflight = null;

// const clean = (s) => (s || "").trim().replace(/,/g, "");
// const isNum = (s) => /^\d+(\.\d+)?$/.test(s);

// async function scrape() {
//   const { data: html } = await axios.get(SOURCE_URL, { timeout: 5000, maxContentLength: 2_000_000 });
//   const $ = cheerio.load(html);
//   const set = clean($(".quote-info-left-values div").text());
//   const value = clean($(".quote-market-cost span").first().text());
//   // never return half-parsed / garbage data
//   return isNum(set) && isNum(value) ? { set, value } : null;
// }

// // Returns { set, value } or null when the source is unavailable.
// // Cached for 3s and shared between concurrent callers so public traffic
// // can never hammer the upstream site. On failure we return null - we never
// // invent numbers (the old code returned hard-coded fake values).
// exports.getLiveIndex = async () => {
//   if (Date.now() - cache.at < CACHE_MS) return cache.value;
//   if (!inflight) {
//     inflight = scrape()
//       .catch((err) => {
//         console.error("[market_fetch] scrape failed:", err.message);
//         return null;
//       })
//       .then((value) => {
//         cache = { at: Date.now(), value };
//         return value;
//       })
//       .finally(() => { inflight = null; });
//   }
//   return inflight;
// };



const axios = require("axios");
const cheerio = require("cheerio");

const SOURCE_URL = "https://www.set.or.th/en/market/index/set/overview";
const CACHE_MS = 3000;

let cache = { at: 0, value: null };
let inflight = null;

const clean = (s) => (s || "").trim().replace(/,/g, "");
const isNum = (s) => /^\d+(\.\d+)?$/.test(s);

async function scrape() {
  const { data: html } = await axios.get(SOURCE_URL, {
    timeout: 8000,
    maxContentLength: 10_000_000,
    maxBodyLength: 10_000_000,
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      "Accept":
        "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
      "Accept-Language": "en-US,en;q=0.9",
      "Cache-Control": "no-cache",
    },
  });

  const $ = cheerio.load(html);
  const set = clean($(".quote-info-left-values div").text());
  const value = clean($(".quote-market-cost span").first().text());

  if (!isNum(set) || !isNum(value)) {
    return null;
  }
  return { set, value };
}

exports.getLiveIndex = async () => {
  if (Date.now() - cache.at < CACHE_MS && cache.value !== null) {
    return cache.value;
  }
  if (!inflight) {
    inflight = scrape()
      .catch((err) => {
        console.error("[market_fetch] scrape failed:", err.message);
        return null;
      })
      .then((value) => {
        if (value !== null) {
          cache = { at: Date.now(), value };
        }
        return value;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
};