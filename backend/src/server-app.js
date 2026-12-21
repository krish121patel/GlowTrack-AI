const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const { ensureSeed } = require("./utils/seedData");

const app = express();

// Same-domain in production (Vercel serves frontend + /api together), so
// CORS mainly matters for local dev and preview deployments.
const allowedOrigins = (process.env.CLIENT_URL || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
app.use(
  cors({
    origin(origin, callback) {
      if (
        !origin ||
        allowedOrigins.includes(origin) ||
        /^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(origin) ||
        /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)
      ) {
        return callback(null, true);
      }
      callback(null, false);
    },
  })
);
app.use(express.json({ limit: "10mb" }));

app.get("/", (req, res) => res.json({ message: "GlowTrack AI backend running" }));

app.get("/api/health", async (req, res) => {
  const ai = process.env.GEMINI_API_KEY ? "gemini" : "sample-fallback";
  try {
    await connectDB();
    await ensureSeed();
    res.json({ ok: true, db: "connected", ai });
  } catch (err) {
    res.status(503).json({ ok: false, db: "not-connected", ai, message: err.message });
  }
});

// Optional manual re-seed, protected by SEED_SECRET env var.
app.post("/api/seed", async (req, res) => {
  if (!process.env.SEED_SECRET || req.headers["x-seed-secret"] !== process.env.SEED_SECRET) {
    return res.status(403).json({ message: "Forbidden" });
  }
  try {
    await connectDB();
    await ensureSeed();
    res.json({ ok: true, message: "Seed data present" });
  } catch (err) {
    res.status(503).json({ ok: false, message: err.message });
  }
});

// Every other API route needs the DB. Connect (cached) + auto-seed demo
// data on first run, so a fresh Atlas cluster works with zero manual steps.
app.use("/api", async (req, res, next) => {
  // Public mock-data endpoints stay up even if the DB is unreachable.
  if (req.method === "GET" && (req.path === "/weather" || req.path === "/dermatologists")) {
    return next();
  }
  try {
    await connectDB();
    await ensureSeed();
    next();
  } catch (err) {
    console.error("DB unavailable:", err.message);
    res.status(503).json({
      message: "Database not connected yet. Check MONGO_URI in Vercel environment variables and Atlas network access (allow 0.0.0.0/0).",
    });
  }
});

app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/payments", require("./routes/paymentRoutes"));
app.use("/api/skin", require("./routes/skinRoutes"));
app.use("/api/routine", require("./routes/routineRoutes"));
app.use("/api", require("./routes/miscRoutes"));

// JSON 404 + error handler so the frontend always gets a clean message.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || "Server error" });
});

module.exports = app;
