const mongoose = require("mongoose");

const routineSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    morning: [{ step: String, product: String, note: String }],
    night: [{ step: String, product: String, note: String }],
    totalCost: Number,
    streak: { type: Number, default: 0 },
    lastCompleted: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model("Routine", routineSchema);
