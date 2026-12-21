const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  date: { type: Date, default: Date.now },
  waterGlasses: { type: Number, default: 0 },
  sleepHours: Number,
  oilyFood: { type: Boolean, default: false },
  sugar: { type: Boolean, default: false },
  stress: { type: Number, min: 1, max: 5 },
  note: String,
}, { timestamps: true });
module.exports = mongoose.model("DietLog", schema);
