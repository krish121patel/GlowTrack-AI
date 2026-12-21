const express = require("express");
const auth = require("../middleware/auth");
const IngredientCheck = require("../models/IngredientCheck");
const DietLog = require("../models/DietLog");
const Appointment = require("../models/Appointment");
const Product = require("../models/Product");
const User = require("../models/User");
const SkinReport = require("../models/SkinReport");
const Payment = require("../models/Payment");
const Routine = require("../models/Routine");
const { checkIngredients, ruleChat, geminiText } = require("../utils/ai");

const router = express.Router();

const DERMATOLOGISTS = [
  { name: "Dr. Meera Shah", clinic: "GlowCare Skin Clinic", city: "Ahmedabad", fee: 700, rating: 4.8, slots: ["10:00 AM", "12:30 PM", "5:00 PM"] },
  { name: "Dr. Rohan Patel", clinic: "DermaPlus", city: "Gandhinagar", fee: 600, rating: 4.7, slots: ["11:00 AM", "4:00 PM", "7:00 PM"] },
  { name: "Dr. Kavita Desai", clinic: "SkinNova Centre", city: "Ahmedabad", fee: 900, rating: 4.9, slots: ["9:30 AM", "1:00 PM", "6:30 PM"] },
  { name: "Dr. Arjun Mehta", clinic: "ClearSkin Studio", city: "Gandhinagar", fee: 500, rating: 4.6, slots: ["10:30 AM", "3:30 PM"] },
];

// POST /api/ingredients/check (protected)
router.post("/ingredients/check", auth, async (req, res) => {
  const { productName = "Product", ingredientsText = "" } = req.body;
  const result = checkIngredients(ingredientsText);
  const saved = await IngredientCheck.create({ user: req.user.id, productName, ingredientsText, ...result });
  res.status(201).json({ ...saved.toObject(), conflicts: result.conflicts });
});
router.get("/ingredients/history", auth, async (req, res) => {
  res.json(await IngredientCheck.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(20));
});

// Diet / lifestyle — per-day upsert so re-saving today updates, not duplicates
const DIET_FIELDS = ["waterGlasses","sleepHours","oilyFood","sugar","dairy","junkFood","alcoholSmoking","newPimple","stress","mood","exerciseMins","screenHours","impactScore","note"];
router.post("/diet", auth, async (req, res) => {
  try {
    const body = {};
    DIET_FIELDS.forEach(k => { if (req.body[k] !== undefined) body[k] = req.body[k]; });
    const day = /^\d{4}-\d{2}-\d{2}$/.test(req.body.day || "") ? req.body.day : new Date().toISOString().slice(0, 10);
    const log = await DietLog.findOneAndUpdate(
      { user: req.user.id, day },
      { $set: { ...body, date: new Date() }, $setOnInsert: { user: req.user.id, day } },
      { new: true, upsert: true }
    );
    res.status(201).json(log);
  } catch (e) { res.status(500).json({ message: e.message }); }
});
router.get("/diet", auth, async (req, res) => {
  res.json(await DietLog.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(60));
});

// Products (public, real India catalog; filters + price sort)
router.get("/products", async (req, res) => {
  const { maxPrice, category, skinType, concern, sort } = req.query;
  const q = {};
  if (maxPrice) q.price = { $lte: Number(maxPrice) };
  if (category) q.category = category;
  if (skinType) q.skinTypes = skinType;
  if (concern) q.concerns = concern;
  res.json(await Product.find(q).sort({ price: sort === "desc" ? -1 : 1 }));
});

// Weather / UV — live from Open-Meteo (free, no key). Frontend normally
// fetches Open-Meteo directly with device geolocation; this endpoint is the
// city fallback and keeps the same response shape.
function uvAdvice(uv) {
  if (uv >= 8) return "Very high UV: SPF 50, reapply every 2 hours, avoid direct sun 11 AM-4 PM, hat + water.";
  if (uv >= 6) return "High UV today: SPF 50, reapply every 3 hours, avoid direct sun 12-4 PM, carry water.";
  if (uv >= 3) return "Moderate UV: SPF 30+ is enough, reapply if outdoors long.";
  return "Low UV right now: SPF 30 in the morning still protects against pigmentation.";
}
router.get("/weather", async (req, res) => {
  const city = String(req.query.city || "Ahmedabad").slice(0, 60);
  try {
    let lat = parseFloat(req.query.lat), lon = parseFloat(req.query.lon), place = city;
    if (!isFinite(lat) || !isFinite(lon)) {
      const g = await (await fetch("https://geocoding-api.open-meteo.com/v1/search?count=1&country=IN&name=" + encodeURIComponent(city))).json();
      const hit = g.results && g.results[0];
      if (!hit) return res.status(404).json({ message: "City not found" });
      lat = hit.latitude; lon = hit.longitude; place = hit.name;
    }
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code&hourly=uv_index&forecast_days=1&timezone=auto`;
    const d = await (await fetch(url)).json();
    const hour = new Date(d.current.time).getHours();
    const uvNow = d.hourly?.uv_index?.[hour] ?? 0;
    const uvMax = Math.max(...(d.hourly?.uv_index || [0]));
    res.json({
      city: place, tempC: Math.round(d.current.temperature_2m), humidity: d.current.relative_humidity_2m,
      uvIndex: Math.round(uvNow * 10) / 10, uvMax: Math.round(uvMax * 10) / 10,
      weatherCode: d.current.weather_code, source: "live", updatedAt: d.current.time,
      advice: uvAdvice(Math.max(uvNow, uvMax >= 6 ? uvMax : uvNow)),
    });
  } catch (e) { res.status(502).json({ message: "Live weather unavailable right now" }); }
});

// Dermatologists + booking
router.get("/dermatologists", (req, res) => res.json(DERMATOLOGISTS));
router.post("/appointments", auth, async (req, res) => {
  res.status(201).json(await Appointment.create({ user: req.user.id, ...req.body }));
});
router.get("/appointments", auth, async (req, res) => {
  res.json(await Appointment.find({ user: req.user.id }).sort({ date: 1 }));
});
router.patch("/appointments/:id/cancel", auth, async (req, res) => {
  const appt = await Appointment.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id }, { status: "cancelled" }, { new: true }
  );
  res.json(appt);
});

// Chatbot Gujarati/English (Gemini if key present, else rule-based)
router.post("/chat", auth, async (req, res) => {
  const { message = "", lang = "en" } = req.body;
  try {
    const ai = await geminiText(
      `You are GlowTrack AI skincare assistant. Reply in ${lang === "gu" ? "Gujarati (Roman script)" : "simple English"}, max 4 lines, cosmetic guidance only, no medical diagnosis. User: ${message}`
    );
    if (ai) return res.json({ reply: ai.trim(), source: "gemini" });
  } catch (e) { console.error(e.message); }
  res.json({ reply: ruleChat(message, lang), source: "rules" });
});

// Admin dashboard: all customers, real-time (polled by frontend)
async function adminCustomers(req, res) {
  if (req.user.role !== "admin") return res.status(403).json({ message: "Admin only" });
  try {
    const [allUsers, reports, payments, routines, appointments, products] = await Promise.all([
      User.find().select("name email city role plan planBilling planExpiresAt createdAt").sort({ createdAt: -1 }).lean(),
      SkinReport.find().select("user skinScore skinType createdAt").sort({ createdAt: -1 }).lean(),
      Payment.find().select("user plan billing amount method mode status razorpayPaymentId createdAt").sort({ createdAt: -1 }).lean(),
      Routine.find().select("user streak lastCompleted").lean(),
      Appointment.countDocuments(), Product.countDocuments(),
    ]);
    const customersOnly = allUsers.filter(u => u.role !== "admin");
    const byUser = (arr) => arr.reduce((m, x) => { const k = String(x.user); (m[k] = m[k] || []).push(x); return m; }, {});
    const reportsBy = byUser(reports), paymentsBy = byUser(payments);
    const streakBy = {}; routines.forEach(r => { streakBy[String(r.user)] = r.streak || 0; });
    // start of today in Asia/Kolkata
    const now = new Date(); const ist = new Date(now.getTime() + 5.5 * 3600e3);
    const todayStart = new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate()) - 5.5 * 3600e3);
    const paid = payments.filter(p => p.status === "paid");
    const customers = customersOnly.map(u => {
      const rs = reportsBy[String(u._id)] || [], ps = paymentsBy[String(u._id)] || [];
      const paidPs = ps.filter(p => p.status === "paid");
      const latest = rs[0] || null, lastPay = paidPs[0] || null;
      return {
        id: u._id, name: u.name, email: u.email, city: u.city || "-",
        plan: u.plan || "Free", planBilling: u.planBilling || "monthly", planExpiresAt: u.planExpiresAt || null,
        joinedAt: u.createdAt, reportsCount: rs.length,
        latestScore: latest ? latest.skinScore : null, latestSkinType: latest ? (latest.skinType || "-") : null,
        lastAnalysisAt: latest ? latest.createdAt : null,
        streak: streakBy[String(u._id)] || 0,
        totalPaid: paidPs.reduce((sum, p) => sum + (p.amount || 0), 0),
        lastPayment: lastPay ? { amount: lastPay.amount, plan: lastPay.plan, method: lastPay.method || "-", mode: lastPay.mode, at: lastPay.createdAt, paymentId: lastPay.razorpayPaymentId || null } : null,
      };
    });
    const summary = {
      totalCustomers: customers.length,
      proCount: customers.filter(c => c.plan === "Pro").length,
      clinicCount: customers.filter(c => c.plan === "Clinic").length,
      freeCount: customers.filter(c => c.plan === "Free").length,
      revenue: paid.reduce((sum, p) => sum + (p.amount || 0), 0),
      analysesToday: reports.filter(r => new Date(r.createdAt) >= todayStart).length,
      analysesTotal: reports.length,
      appointments, products,
    };
    res.json({
      generatedAt: new Date().toISOString(), summary, customers,
      // backwards-compatible fields
      users: summary.totalCustomers, reports: summary.analysesTotal, appointments, products,
      recentUsers: customers.slice(0, 10).map(c => ({ _id: c.id, name: c.name, email: c.email, city: c.city, createdAt: c.joinedAt })),
    });
  } catch (e) { res.status(500).json({ message: e.message }); }
}
router.get("/admin/stats", auth, adminCustomers);
router.get("/admin/customers", auth, adminCustomers);

module.exports = router;
