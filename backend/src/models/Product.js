const mongoose = require("mongoose");
const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  brand: String,
  category: { type: String, enum: ["cleanser", "moisturiser", "sunscreen", "serum", "toner", "treatment"], required: true },
  price: { type: Number, required: true },
  skinTypes: [String],
  ingredients: [String],
  rating: { type: Number, default: 4.2 },
}, { timestamps: true });
module.exports = mongoose.model("Product", productSchema);
