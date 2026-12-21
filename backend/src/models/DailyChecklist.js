const mongoose = require("mongoose");

const dailyChecklistSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    date: { type: String, required: true }, // YYYY-MM-DD in the user's local timezone
    checked: [{ type: String }],
    waterGlasses: { type: Number, default: 0, min: 0, max: 12 },
    completed: { type: Boolean, default: false },
    seq: { type: Number, default: 0 }, // client edit sequence; stale writes are ignored
  },
  { timestamps: true }
);
dailyChecklistSchema.index({ user: 1, date: 1 }, { unique: true });

module.exports = mongoose.model("DailyChecklist", dailyChecklistSchema);
