const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const rateLimit = require("./middleware/rateLimit");
const { notFound, errorHandler } = require("./middleware/errorHandler");

dotenv.config({ quiet: true });

const dns = require("dns");
try {
  dns.setServers(["1.1.1.1", "8.8.8.8"]);
} catch {
  // Ignore DNS setServers error if not supported in environment
}

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET is missing in .env");
  process.exit(1);
}

/**
 * Remove keys that start with "$" or contain "." from client input, so a body like
 * { "email": { "$ne": null } } can't turn into a MongoDB operator (NoSQL injection).
 * Server-side queries that legitimately use operators are unaffected.
 */
function stripMongoOperators(value) {
  if (Array.isArray(value)) return value.map(stripMongoOperators);
  if (value && typeof value === "object") {
    for (const key of Object.keys(value)) {
      if (key.startsWith("$") || key.includes(".")) delete value[key];
      else value[key] = stripMongoOperators(value[key]);
    }
  }
  return value;
}

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1); // correct client IPs behind Render/Vercel proxies

// FRONTEND_URL may hold several comma-separated origins.
const allowedOrigins = [
  ...(process.env.FRONTEND_URL || "").split(",").map((o) => o.trim()),
  "http://localhost:5173",
  "http://localhost:4173",
  "http://localhost:3000",
].filter(Boolean);

// Entries may use "*" as a wildcard within one hostname label, e.g.
// https://hostel-*-kalash-tyagi-s-projects.vercel.app to cover every Vercel preview deployment.
const originMatchers = allowedOrigins.map((o) =>
  o.includes("*")
    ? new RegExp("^" + o.replace(/[.+?^${}()|[\]\\/]/g, "\\$&").replace(/\*/g, "[a-z0-9-]*") + "$", "i")
    : o.replace(/\/+$/, "")
);
const isAllowedOrigin = (origin) =>
  originMatchers.some((m) => (typeof m === "string" ? m === origin : m.test(origin)));

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow same-origin / server-to-server requests (no Origin header) and known frontends.
      callback(null, !origin || isAllowedOrigin(origin));
    },
    credentials: true,
  })
);

// Basic security headers (no extra dependency needed for an API that serves JSON only)
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  next();
});

app.use(express.json({ limit: "100kb" }));
app.use((req, res, next) => {
  if (req.body) stripMongoOperators(req.body);
  next();
});

// Database health check endpoint
app.get("/api/health", (req, res) => {
  const isConnected = mongoose.connection.readyState === 1;
  res.status(isConnected ? 200 : 503).json({
    status: isConnected ? "UP" : "DOWN",
    database: mongoose.connection.name || "uninest",
    connectionState: isConnected ? "Connected" : "Disconnected",
    timestamp: new Date().toISOString(),
  });
});

// Routes
app.use("/api/auth", rateLimit({ windowMs: 60_000, max: 30, message: "Too many login attempts. Please wait a minute." }), require("./routes/auth"));
app.use("/api/student", require("./routes/student"));
app.use("/api/preference", require("./routes/preference"));
app.use("/api/complaint", require("./routes/complaint"));
app.use("/api/feedback", require("./routes/feedback"));
app.use("/api/menu", require("./routes/menu"));
app.use("/api/notification", require("./routes/notification"));
app.use("/api/warden/notifications", require("./routes/notification"));
app.use("/api/warden", require("./routes/warden"));
app.use("/api/email", require("./routes/email"));
app.use("/api/matching", require("./routes/matching"));
app.use("/api/visitor-pass", require("./routes/visitorPass"));

app.get("/", (req, res) => res.send("UniNest API is running smoothly"));

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 8080;

// Only accept requests once the database is reachable.
connectDB().then(() => {
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});
