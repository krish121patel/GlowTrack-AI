const mongoose = require("mongoose");
const productSchema = new mongoose.Schema({
  slug: { type: String, unique: true, index: true },
  name: { type: String, required: true },
  brand: String,
  category: { type: String, enum: ["cleanser", "moisturiser", "sunscreen", "serum", "toner", "treatment"], required: true },
  size: String,
  price: { type: Number, required: true }, // MRP in ₹ (India)
  skinTypes: [String],
  concerns: [String],
  ingredients: [String], // key ingredients
  why: String,
  buyUrl: String,
  catalogVersion: { type: Number, default: 0 },
}, { timestamps: true });
module.exports = mongoose.model("Product", productSchema);
