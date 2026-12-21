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

// POST /api/skin/routine (protected) { budget, skinType }
router.post("/routine", auth, async (req, res) => {
  try {
    const { budget = 1000, skinType = "Combination" } = req.body;
    const products = await Product.find().sort({ price: 1 });
    const pick = (cat) =>
      products.find((p) => p.category === cat && p.skinTypes.includes(skinType)) ||
      products.find((p) => p.category === cat);
    const step = (label, cat, note = "") => {
      const p = pick(cat);
      return { step: label, product: p ? `${p.brand} ${p.name} (Rs.${p.price})` : label, note, price: p?.price || 0 };
    };
    const morning = [step("Cleanser", "cleanser"), step("Moisturiser", "moisturiser"), step("Sunscreen SPF 50", "sunscreen", "Reapply every 3 hours")];
    const night = [step("Cleanser", "cleanser"), step("Serum", "serum", "3-4 drops"), step("Moisturiser", "moisturiser")];
    const totalCost = [...morning, ...night].reduce((s, x) => s + (x.price || 0), 0);
    const routine = await Routine.create({
      user: req.user.id,
      morning: morning.map(({ price, ...rest }) => rest),
      night: night.map(({ price, ...rest }) => rest),
      totalCost,
    });
    res.status(201).json({ ...routine.toObject(), budget, withinBudget: totalCost <= budget });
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
