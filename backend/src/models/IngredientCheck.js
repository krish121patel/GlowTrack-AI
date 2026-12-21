const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  productName: String,
  ingredientsText: String,
  safetyScore: Number,
  verdict: String,
  flagged: [{ ingredient: String, reason: String }],
  good: [String],
}, { timestamps: true });
module.exports = mongoose.model("IngredientCheck", schema);
