const mongoose = require("mongoose");
const paymentSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  plan: { type: String, enum: ["Free","Pro","Clinic"], required: true },
  billing: { type: String, enum: ["monthly","yearly"], default: "monthly" },
  amount: { type: Number, required: true }, // rupees
  currency: { type: String, default: "INR" },
  method: String,
  mode: { type: String, enum: ["razorpay","demo"], default: "demo" },
  status: { type: String, enum: ["created","paid","failed"], default: "created" },
  razorpayOrderId: String,
  razorpayPaymentId: String,
}, { timestamps: true });
module.exports = mongoose.model("Payment", paymentSchema);
