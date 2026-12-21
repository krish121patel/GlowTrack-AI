const express = require("express");
const auth = require("../middleware/auth");
const IngredientCheck = require("../models/IngredientCheck");
const DietLog = require("../models/DietLog");
const Appointment = require("../models/Appointment");
const Product = require("../models/Product");
const User = require("../models/User");
const SkinReport = require("../models/SkinReport");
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

// Diet / lifestyle
router.post("/diet", auth, async (req, res) => {
  res.status(201).json(await DietLog.create({ user: req.user.id, ...req.body }));
});
router.get("/diet", auth, async (req, res) => {
  res.json(await DietLog.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(30));
});

// Products (public, budget filter)
router.get("/products", async (req, res) => {
  const { maxPrice, category, skinType } = req.query;
  const q = {};
  if (maxPrice) q.price = { $lte: Number(maxPrice) };
  if (category) q.category = category;
  if (skinType) q.skinTypes = skinType;
  res.json(await Product.find(q).sort({ price: 1 }));
});

// Weather / UV advice (mock data, clearly labelled; swap with OpenWeather API later)
router.get("/weather", (req, res) => {
  const city = req.query.city || "Ahmedabad";
  const uv = 7;
  res.json({
    city, tempC: 34, humidity: 42, uvIndex: uv, source: "mock",
    advice: uv >= 6
      ? "High UV today: SPF 50, reapply every 3 hours, avoid direct sun 12-4 PM, carry water."
      : "Moderate UV: SPF 30+ is enough, reapply if outdoors long.",
  });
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

// Admin dashboard stats
router.get("/admin/stats", auth, async (req, res) => {
  if (req.user.role !== "admin") return res.status(403).json({ message: "Admin only" });
  const [users, reports, appointments, products] = await Promise.all([
    User.countDocuments(), SkinReport.countDocuments(),
    Appointment.countDocuments(), Product.countDocuments(),
  ]);
  const recentUsers = await User.find().select("name email city createdAt").sort({ createdAt: -1 }).limit(10);
  res.json({ users, reports, appointments, products, recentUsers });
});

module.exports = router;
