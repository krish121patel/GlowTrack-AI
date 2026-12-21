const express = require("express");
const multer = require("multer");
const auth = require("../middleware/auth");
const SkinReport = require("../models/SkinReport");
const Routine = require("../models/Routine");
const Product = require("../models/Product");
const { analyzeSkin } = require("../utils/ai");

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

// POST /api/skin/analyze (protected, multipart field "image" optional)
router.post("/analyze", auth, upload.single("image"), async (req, res) => {
  try {
    const base64 = req.file ? req.file.buffer.toString("base64") : null;
    const result = await analyzeSkin(base64, req.file?.mimetype);
    const report = await SkinReport.create({ user: req.user.id, ...result });
    res.status(201).json(report);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// GET /api/skin/reports (protected) - progress history
router.get("/reports", auth, async (req, res) => {
  res.json(await SkinReport.find({ user: req.user.id }).sort({ createdAt: 1 }));
});

// GET /api/skin/latest (protected)
router.get("/latest", auth, async (req, res) => {
  res.json(await SkinReport.findOne({ user: req.user.id }).sort({ createdAt: -1 }));
});

// POST /api/skin/routine (protected) { budget, skinType, concern }
// Picks real India products by skin type + concern, cheapest good match first
// so the routine fits the budget as closely as possible.
router.post("/routine", auth, async (req, res) => {
  try {
    const { budget = 1000, skinType = "Combination", concern = "" } = req.body;
    const products = await Product.find().sort({ price: 1 });
    const score = (p) =>
      (p.skinTypes?.includes(skinType) ? 4 : 0) +
      (concern && p.concerns?.includes(concern) ? 3 : 0) +
      (p.skinTypes?.length <= 2 ? 1 : 0);
    const pick = (cat, maxPrice = Infinity) => {
      const inCat = products.filter((p) => p.category === cat);
      const affordable = inCat.filter((p) => p.price <= maxPrice);
      const pool = affordable.length ? affordable : inCat;
      return [...pool].sort((a, b) => score(b) - score(a) || a.price - b.price)[0];
    };
    // Essentials first with a per-item cap derived from budget, serum last.
    const cap = Math.max(300, Math.round(budget / 3));
    const cleanser = pick("cleanser", cap);
    const moisturiser = pick("moisturiser", cap);
    const sunscreen = pick("sunscreen", cap);
    const spent = [cleanser, moisturiser, sunscreen].reduce((s, p) => s + (p?.price || 0), 0);
    const serumCat = concern === "acne" ? "treatment" : "serum";
    const serumPick = pick(serumCat, Math.max(0, budget - spent) || cap);
    // Respect tight budgets: skip the serum if it cannot fit at all.
    const serum = serumPick && spent + serumPick.price <= budget ? serumPick : null;
    const step = (label, p, note = "") => ({
      step: label,
      product: p ? `${p.brand} ${p.name}${p.size ? " " + p.size : ""} (₹${p.price} MRP)` : label,
      note, brand: p?.brand, size: p?.size, price: p?.price || 0, buyUrl: p?.buyUrl, why: p?.why,
    });
    const morning = [step("Cleanser", cleanser), step("Moisturiser", moisturiser), step("Sunscreen SPF 50", sunscreen, "Reapply every 3 hours")];
    const night = [step("Cleanser", cleanser),
      ...(serum ? [step(concern === "acne" ? "Treatment" : "Serum", serum, "3-4 drops")] : []),
      step("Moisturiser", moisturiser)];
    const unique = new Map();
    [cleanser, moisturiser, sunscreen, serum].forEach((p) => { if (p) unique.set(String(p._id), p.price); });
    const totalCost = [...unique.values()].reduce((s, x) => s + x, 0);
    const routine = await Routine.create({ user: req.user.id, morning, night, totalCost });
    res.status(201).json({ ...routine.toObject(), budget, concern, withinBudget: totalCost <= budget });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get("/routine", auth, async (req, res) => {
  res.json(await Routine.findOne({ user: req.user.id }).sort({ createdAt: -1 }));
});

// POST /api/skin/routine/complete (protected) - streak
router.post("/routine/complete", auth, async (req, res) => {
  const routine = await Routine.findOne({ user: req.user.id }).sort({ createdAt: -1 });
  if (!routine) return res.status(404).json({ message: "No routine yet" });
  const today = new Date().toDateString();
  if (routine.lastCompleted?.toDateString() !== today) {
    routine.streak += 1;
    routine.lastCompleted = new Date();
    await routine.save();
  }
  res.json(routine);
});

module.exports = router;
