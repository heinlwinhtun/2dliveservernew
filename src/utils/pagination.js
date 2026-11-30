const MAX_LIMIT = 200;

const limitCount = (query) => {
  const def = Number(process.env.LIMIT_COUNT) || 100;
  const n = Math.floor(Number(query.limit) || def);
  return n > 0 && n <= MAX_LIMIT ? n : def;
};

const skipCount = (query) => {
  const page = Math.floor(Number(query.page) || 0);
  return page > 0 ? (page - 1) * limitCount(query) : 0;
};

module.exports = { limitCount, skipCount };
