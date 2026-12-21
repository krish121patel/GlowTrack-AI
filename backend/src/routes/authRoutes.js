const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const router = express.Router();

function makeToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
}

// POST /api/auth/register
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, age, gender, city, budget } = req.body;
    if (await User.findOne({ email }))
      return res.status(400).json({ message: "Email already registered" });
    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hashed, age, gender, city, budget });
    res.status(201).json({ token: makeToken(user), user: { id: user._id, name, email, role: user.role, plan: user.plan || "Free", planBilling: user.planBilling, planExpiresAt: user.planExpiresAt } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.password)))
      return res.status(400).json({ message: "Invalid email or password" });
    res.json({ token: makeToken(user), user: { id: user._id, name: user.name, email, role: user.role, plan: user.plan || "Free", planBilling: user.planBilling, planExpiresAt: user.planExpiresAt } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
