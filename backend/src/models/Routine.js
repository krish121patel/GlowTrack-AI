const mongoose = require("mongoose");

const stepSchema = new mongoose.Schema(
  { step: String, product: String, note: String, brand: String, size: String, price: Number, buyUrl: String, why: String },
  { _id: false }
);
const routineSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    morning: [stepSchema],
    night: [stepSchema],
    totalCost: Number,
    streak: { type: Number, default: 0 },
    lastCompleted: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model("Routine", routineSchema);
