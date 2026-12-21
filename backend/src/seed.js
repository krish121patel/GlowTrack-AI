require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const { ensureSeed, PRODUCTS } = require("./utils/seedData");

// Manual seed for local dev. In production the API auto-seeds on first
// request (see server-app.js), so this is optional there.
async function seed() {
  await connectDB();
  await ensureSeed();
  console.log("Seed ready:", PRODUCTS.length, "products. Demo login: demo@glowtrack.in / demo1234 | Admin: admin@glowtrack.in / admin1234");
  await mongoose.disconnect();
}
seed().catch((e) => { console.error(e); process.exit(1); });
