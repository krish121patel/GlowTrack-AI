const mongoose = require("mongoose");

const skinReportSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    imageUrl: String,
    source: { type: String, enum: ["gemini", "sample"], default: "sample" },
    skinType: String,
    skinScore: Number,
    acne: Number,
    darkSpots: Number,
    oiliness: Number,
    pores: Number,
    hydration: Number,
    zones: {
      forehead: Number,
      nose: Number,
      cheeks: Number,
      chin: Number,
    },
    summary: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model("SkinReport", skinReportSchema);
