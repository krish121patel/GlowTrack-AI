require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const connectDB = require("./config/db");
const Product = require("./models/Product");
const User = require("./models/User");

const PRODUCTS = [
  { name: "Gentle Gel Cleanser", brand: "SimpleCare", category: "cleanser", price: 199, skinTypes: ["Oily", "Combination", "Normal"], ingredients: ["glycerin", "panthenol"], rating: 4.4 },
  { name: "Cream Cleanser", brand: "SimpleCare", category: "cleanser", price: 249, skinTypes: ["Dry", "Sensitive"], ingredients: ["ceramide", "glycerin"], rating: 4.5 },
  { name: "Oil-Free Gel Moisturiser", brand: "HydraLab", category: "moisturiser", price: 299, skinTypes: ["Oily", "Combination"], ingredients: ["hyaluronic acid", "niacinamide"], rating: 4.3 },
  { name: "Ceramide Moisturiser", brand: "HydraLab", category: "moisturiser", price: 349, skinTypes: ["Dry", "Normal", "Sensitive", "Combination"], ingredients: ["ceramide", "squalane"], rating: 4.6 },
  { name: "SPF 50 PA+++ Sunscreen", brand: "SunShield", category: "sunscreen", price: 299, skinTypes: ["Oily", "Dry", "Combination", "Normal", "Sensitive"], ingredients: ["zinc oxide"], rating: 4.5 },
  { name: "Niacinamide 10% Serum", brand: "GlowLab", category: "serum", price: 399, skinTypes: ["Oily", "Combination"], ingredients: ["niacinamide", "zinc"], rating: 4.4 },
  { name: "Vitamin C Serum", brand: "GlowLab", category: "serum", price: 449, skinTypes: ["Dry", "Normal", "Combination"], ingredients: ["vitamin c", "hyaluronic acid"], rating: 4.3 },
  { name: "Salicylic Acid 2% Treatment", brand: "ClearLab", category: "treatment", price: 349, skinTypes: ["Oily", "Combination"], ingredients: ["salicylic acid"], rating: 4.2 },
];

async function seed() {
  await connectDB();
  await Product.deleteMany({});
  await Product.insertMany(PRODUCTS);
  const demo = { name: "Demo User", email: "demo@glowtrack.in", password: await bcrypt.hash("demo1234", 10), city: "Ahmedabad", skinType: "Combination", budget: 1000 };
  await User.findOneAndUpdate({ email: demo.email }, demo, { upsert: true });
  const admin = { name: "Admin", email: "admin@glowtrack.in", password: await bcrypt.hash("admin1234", 10), role: "admin" };
  await User.findOneAndUpdate({ email: admin.email }, admin, { upsert: true });
  console.log("Seeded", PRODUCTS.length, "products. Demo login: demo@glowtrack.in / demo1234 | Admin: admin@glowtrack.in / admin1234");
  await mongoose.disconnect();
}
seed().catch((e) => { console.error(e); process.exit(1); });
