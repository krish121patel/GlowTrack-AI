const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true },
    age: Number,
    gender: String,
    city: String,
    skinType: String,
    budget: { type: Number, default: 1000 },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    plan: { type: String, enum: ["Free","Pro","Clinic"], default: "Free" },
    planBilling: { type: String, enum: ["monthly","yearly"], default: "monthly" },
    planExpiresAt: Date,
    reminderEnabled: { type: Boolean, default: true },
    reminderSnoozedUntil: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
