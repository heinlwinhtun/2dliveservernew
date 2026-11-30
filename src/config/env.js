require("dotenv").config();

const MIN_SECRET_LEN = 32;

const config = {
  get port() { return Number(process.env.PORT) || 6002; },
  get accessTtl() { return process.env.ACCESS_TOKEN_TTL || "1h"; },
  get refreshTtl() { return process.env.REFRESH_TOKEN_TTL || "30d"; },
  get bcryptRounds() { return 12; },
  get trustProxy() { return Number(process.env.TRUST_PROXY) || 0; },
  get corsOrigins() {
    return (process.env.CORS_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  },
};

// Call once at startup (master + each worker). Exits on unsafe config.
function load() {
  const e = process.env;
  const errors = [];

  for (const k of ["MONGO_URI", "JWT_SECRET_KEY", "JWT_REFRESH_SECRET_KEY"]) {
    if (!e[k]) errors.push(`${k} is missing`);
  }
  if (e.JWT_SECRET_KEY && e.JWT_SECRET_KEY === e.JWT_REFRESH_SECRET_KEY) {
    errors.push("JWT_SECRET_KEY and JWT_REFRESH_SECRET_KEY must be different");
  }
  for (const k of ["JWT_SECRET_KEY", "JWT_REFRESH_SECRET_KEY"]) {
    if (e[k] && e[k].length < MIN_SECRET_LEN) {
      const msg = `${k} is too short (${e[k].length} chars, need >= ${MIN_SECRET_LEN})`;
      if (e.ALLOW_WEAK_SECRETS === "true") console.warn(`[security] WARNING: ${msg}`);
      else errors.push(msg);
    }
  }
  if (!config.corsOrigins.length) {
    console.warn("[security] CORS_ORIGINS is empty: any website may call this API from a browser");
  }

  if (errors.length) {
    console.error("\n[config] Refusing to start:\n - " + errors.join("\n - "));
    console.error(
      "\nGenerate a secret with:\n  node -e \"console.log(require('crypto').randomBytes(48).toString('hex'))\"\n"
    );
    process.exit(1);
  }
}

module.exports = { config, load };
