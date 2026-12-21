const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  date: { type: Date, default: Date.now },
  day: { type: String, index: true }, // YYYY-MM-DD local day, per-day upsert key
  waterGlasses: { type: Number, default: 0 },
  sleepHours: Number,
  oilyFood: { type: Boolean, default: false },
  sugar: { type: Boolean, default: false },
  dairy: { type: Boolean, default: false },
  junkFood: { type: Boolean, default: false },
  alcoholSmoking: { type: Boolean, default: false },
  newPimple: { type: Boolean, default: false },
  stress: { type: Number, min: 1, max: 5 },
  mood: { type: String, enum: ["great","good","okay","low","stressed"], default: "good" },
  exerciseMins: { type: Number, default: 0 },
  screenHours: { type: Number, default: 0 },
  impactScore: Number,
  note: String,
}, { timestamps: true });
schema.index({ user: 1, day: 1 }, { unique: true, sparse: true });
module.exports = mongoose.model("DietLog", schema);
