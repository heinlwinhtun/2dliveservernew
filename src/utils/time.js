// All schedule logic is pinned to explicit time zones, so it no longer
// depends on the server's OS time zone.
const TZ_MM = "Asia/Yangon"; // 2D schedule / record dates
const TZ_TH = "Asia/Bangkok"; // SET (Thai exchange) holidays

const parts = (tz, d = new Date()) => {
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: tz, hourCycle: "h23",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  });
  return Object.fromEntries(fmt.formatToParts(d).map((p) => [p.type, p.value]));
};

// "DD/MM/YYYY" - the key stored in two_d.date
const todayKey = (d = new Date()) => {
  const p = parts(TZ_MM, d);
  return `${p.day}/${p.month}/${p.year}`;
};

// "HH:MM:SS"
const clockTime = (d = new Date()) => {
  const p = parts(TZ_MM, d);
  return `${p.hour}:${p.minute}:${p.second}`;
};

const secondsOfDay = (d = new Date()) => {
  const p = parts(TZ_MM, d);
  return Number(p.hour) * 3600 + Number(p.minute) * 60 + Number(p.second);
};

// "YYYY-MM-DDT00:00:00+07:00" - the key format used by set_holiday.date
const holidayKey = (d = new Date()) => {
  const p = parts(TZ_TH, d);
  return `${p.year}-${p.month}-${p.day}T00:00:00+07:00`;
};

module.exports = { TZ_MM, TZ_TH, todayKey, clockTime, secondsOfDay, holidayKey };
