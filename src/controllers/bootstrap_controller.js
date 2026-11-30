const TwoD = require("../models/two_d_model");
const Holiday = require("../models/market_holiday_model");
const wrap = require("../utils/async_handler");
const { success } = require("../utils/response");
const stats = require("../services/two_d_stats");

const orNull = (p) => p.catch(() => null);

// One call the app makes on start-up: latest 2D result, stats, SET holidays.
// (Ads / sliders / user / app-message parts of the old /config were removed.)
exports.get = wrap(async (req, res) => {
  const [latest, holidays, miss, frequency] = await Promise.all([
    TwoD.find().sort({ createdAt: -1 }).limit(1),
    Holiday.find(),
    orNull(stats.missingNumbers({ includeRunning: true })),
    orNull(stats.frequency({ includeRunning: true })),
  ]);
  success(res, {
    message: "result",
    data: {
      latest_twod: latest[0] || null,
      sets: holidays.length ? holidays : null,
      miss,
      frequency,
      today: new Date(),
    },
  });
});
