const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { config } = require("./config/env");
const { notFound, errorHandler } = require("./middleware/errors");
const { UPLOADS_ROOT } = require("./utils/upload_files");

const app = express();

app.disable("x-powered-by");
app.set("trust proxy", config.trustProxy); // needed for correct client IPs / rate limits behind nginx
app.set("query parser", "simple"); // ?a[$ne]=1 stays a flat string, never becomes an object

app.use(helmet());

const origins = config.corsOrigins;
app.use(
  cors({
    origin: origins.length ? origins : "*",
    methods: ["GET", "POST", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
    maxAge: 600,
  })
);
app.use(
  "/uploads",
  (req, res, next) => { res.set("Cross-Origin-Resource-Policy", "cross-origin"); next(); },
  express.static(UPLOADS_ROOT, { index: false, dotfiles: "deny", maxAge: "7d" })
);

app.use(express.json({ limit: "10kb" })); // JSON only; file uploads no longer exist

app.get("/health", (req, res) => res.json({ status: "ok" }));
app.use("/api", require("./routes"));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
