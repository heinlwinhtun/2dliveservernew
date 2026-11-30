process.env.JWT_SECRET_KEY = "a".repeat(48);
process.env.JWT_REFRESH_SECRET_KEY = "b".repeat(48);
process.env.MONGO_URI = "mongodb://127.0.0.1:1/none";

const test = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const app = require("../src/app");
const Admin = require("../src/models/admin_model");
const ThreeD = require("../src/models/three_d_model");
const tokens = require("../src/utils/tokens");

// ---- DB stubs ----
const admin = {
  _id: "64b000000000000000000001", email: "boss@example.com", role: "admin",
  password: bcrypt.hashSync("Correct-horse-9", 4), token_version: 0,
};
Admin.findOne = () => ({ collation: async () => admin });
Admin.findById = (id) => {
  const r = id === admin._id ? { ...admin } : null;
  const p = Promise.resolve(r);
  p.select = () => Promise.resolve(r);
  return p;
};
ThreeD.create = async (b) => ({ _id: "x", ...b });
const chain = () => { const p = Promise.resolve([]); p.skip = p.limit = p.sort = () => p; return p; };
ThreeD.find = () => chain();

let server, base;
test.before(async () => { server = app.listen(0); base = `http://127.0.0.1:${server.address().port}`; });
test.after(() => server.close());

const call = async (method, path, { body, token, raw } = {}) => {
  const res = await fetch(base + path, {
    method,
    headers: { ...(body || raw ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: raw ?? (body ? JSON.stringify(body) : undefined),
  });
  return { status: res.status, json: await res.json().catch(() => null) };
};

test("health + old routes are gone", async () => {
  assert.equal((await call("GET", "/health")).status, 200);
  assert.equal((await call("GET", "/api/twod")).status, 404);
  assert.equal((await call("GET", "/api/config")).status, 404);
  assert.equal((await call("GET", "/uploads/x.png")).status, 404);
});

test("every admin write route rejects anonymous callers", async () => {
  const routes = [
    ["POST", "/api/v1/admin/2d/results"], ["PATCH", "/api/v1/admin/2d/results/64b000000000000000000001"],
    ["DELETE", "/api/v1/admin/2d/results/64b000000000000000000001"],
    ["POST", "/api/v1/admin/2d/live/quick-set"], ["POST", "/api/v1/admin/2d/live/custom-set"],
    ["POST", "/api/v1/admin/2d/live/tw"], ["POST", "/api/v1/admin/2d/live/modern-internet"],
    ["POST", "/api/v1/admin/3d/results"], ["POST", "/api/v1/admin/market-holidays"],
    ["POST", "/api/v1/admin/market-holidays/import"], ["POST", "/api/v1/admin/auth/admins"],
    ["GET", "/api/v1/admin/auth/me"], ["PATCH", "/api/v1/admin/auth/account"],
  ];
  for (const [m, p] of routes) {
    const opts = m === "GET" ? {} : { body: {} };
    assert.equal((await call(m, p, opts)).status, 401, `${m} ${p}`);
  }
});

test("public POST search validates input (no regex / operator injection)", async () => {
  assert.equal((await call("POST", "/api/v1/3d/search/by-year", { body: { year: ".*" } })).status, 422);
  assert.equal((await call("POST", "/api/v1/3d/search/by-year", { body: { year: { $ne: 1 } } })).status, 422);
  assert.equal((await call("POST", "/api/v1/2d/search/by-dates", { body: { dates: [{ $ne: "" }] } })).status, 422);
  assert.equal((await call("POST", "/api/v1/2d/search/by-month", { body: { year: 2024, month: 13 } })).status, 422);
  assert.equal((await call("POST", "/api/v1/3d/search/by-year", { body: { year: 2024 } })).status, 200);
  assert.equal((await call("GET", "/api/v1/3d/results?year=abc")).status, 422);
  // bracket syntax is NOT parsed into an object any more -> ignored, never reaches the DB as an operator
  assert.equal((await call("GET", "/api/v1/3d/results?year[$ne]=1")).status, 200);
  assert.equal((await call("GET", "/api/v1/3d/results/not-an-id")).status, 422);
});

test("body hardening: bad JSON -> 400, oversized -> 413", async () => {
  assert.equal((await call("POST", "/api/v1/admin/auth/login", { raw: "{bad" })).status, 400);
  assert.equal((await call("POST", "/api/v1/admin/auth/login", { raw: JSON.stringify({ email: "x".repeat(20000) }) })).status, 413);
});

test("login -> me -> admin write -> password change revokes old tokens", async () => {
  assert.equal((await call("POST", "/api/v1/admin/auth/login", { body: { email: "boss@example.com", password: "nope" } })).status, 401);
  assert.equal((await call("POST", "/api/v1/admin/auth/login", { body: { email: { $ne: "" }, password: { $ne: "" } } })).status, 422);

  const login = await call("POST", "/api/v1/admin/auth/login", { body: { email: "boss@example.com", password: "Correct-horse-9" } });
  assert.equal(login.status, 200);
  assert.ok(!("password" in login.json.data.auth));
  const { token, refresh_token } = login.json.data;

  assert.equal((await call("GET", "/api/v1/admin/auth/me", { token })).status, 200);
  // refresh token must not work as an access token (and vice versa)
  assert.equal((await call("GET", "/api/v1/admin/auth/me", { token: refresh_token })).status, 401);
  assert.equal((await call("POST", "/api/v1/admin/auth/refresh", { body: { refresh_token: token } })).status, 401);
  assert.equal((await call("POST", "/api/v1/admin/auth/refresh", { body: { refresh_token } })).status, 200);

  // validation runs on admin writes; unknown fields are stripped
  assert.equal((await call("POST", "/api/v1/admin/3d/results", { token, body: { date: "2024-01-16", num: "12" } })).status, 422);
  const ok = await call("POST", "/api/v1/admin/3d/results", { token, body: { date: "2024-01-16", num: "123", role: "hacker" } });
  assert.equal(ok.status, 200);
  assert.ok(!("role" in ok.json.data));
  assert.equal((await call("POST", "/api/v1/admin/2d/live/quick-set", { token, body: { nums: "1", round: "round_1" } })).status, 422);
  assert.equal((await call("POST", "/api/v1/admin/auth/admins", { token, body: { email: "a@b.co", password: "short" } })).status, 422);

  // forged / alg-none / wrong-secret tokens
  const forged = jwt.sign({ use: "access", role: "admin", tv: 0 }, "wrong", { subject: admin._id, issuer: "twod-live-api" });
  assert.equal((await call("GET", "/api/v1/admin/auth/me", { token: forged })).status, 401);

  // token issued before a password change (token_version bump) is dead
  admin.token_version = 1;
  assert.equal((await call("GET", "/api/v1/admin/auth/me", { token })).status, 401);
  assert.ok(tokens.signAccess({ _id: admin._id, role: "admin", token_version: 1 }));
  admin.token_version = 0;
});

test("login brute force is rate limited", async () => {
  let last;
  for (let i = 0; i < 12; i++) {
    last = await call("POST", "/api/v1/admin/auth/login", { body: { email: "boss@example.com", password: "wrong" + i } });
  }
  assert.equal(last.status, 429);
});
