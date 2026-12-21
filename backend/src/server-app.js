const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || true }));
app.use(express.json({ limit: "10mb" }));

app.get("/", (req, res) => res.json({ message: "GlowTrack AI backend running" }));
app.get("/api/health", (req, res) => res.json({ ok: true, ai: process.env.GEMINI_API_KEY ? "gemini" : "sample-fallback" }));
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/skin", require("./routes/skinRoutes"));
app.use("/api", require("./routes/miscRoutes"));

module.exports = app;
