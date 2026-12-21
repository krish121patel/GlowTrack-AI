const bcrypt = require("bcryptjs");
const Product = require("../models/Product");
const User = require("../models/User");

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

const DEMO_USERS = [
  { name: "Demo User", email: "demo@glowtrack.in", password: "demo1234", city: "Ahmedabad", skinType: "Combination", budget: 1000, role: "user" },
  { name: "Admin", email: "admin@glowtrack.in", password: "admin1234", role: "admin" },
];

// Idempotent: safe to run on every cold start. Only inserts what is missing,
// never overwrites existing users/products.
let seedPromise = null;
async function ensureSeed() {
  if (!seedPromise) {
    seedPromise = (async () => {
      if ((await Product.estimatedDocumentCount()) === 0) {
        await Product.insertMany(PRODUCTS);
        console.log("Seeded", PRODUCTS.length, "products");
      }
      for (const u of DEMO_USERS) {
        const exists = await User.exists({ email: u.email });
        if (!exists) {
          await User.create({ ...u, password: await bcrypt.hash(u.password, 10) });
          console.log("Seeded user", u.email);
        }
      }
    })().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

module.exports = { PRODUCTS, DEMO_USERS, ensureSeed };
