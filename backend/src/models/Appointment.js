const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  doctorName: { type: String, required: true },
  clinic: String,
  city: String,
  date: { type: Date, required: true },
  time: String,
  reason: String,
  status: { type: String, enum: ["booked", "cancelled", "completed"], default: "booked" },
}, { timestamps: true });
module.exports = mongoose.model("Appointment", schema);
