const express = require("express");
const crypto = require("crypto");
const auth = require("../middleware/auth");
const User = require("../models/User");
const Payment = require("../models/Payment");
const router = express.Router();
const PLANS = { Free: 0, Pro: 199, Clinic: 999 };
function planAmount(plan, billing){ const base=PLANS[plan]; if(base===undefined) return null; return billing==="yearly" ? Math.round(base*0.75)*12 : base; }
async function activate(userId, plan, billing){
  const days = billing==="yearly" ? 365 : 30;
  const user = await User.findByIdAndUpdate(userId, { plan, planBilling: billing, planExpiresAt: plan==="Free"?null:new Date(Date.now()+days*864e5) }, { new: true });
  return { id:user._id, name:user.name, email:user.email, role:user.role, plan:user.plan, planBilling:user.planBilling, planExpiresAt:user.planExpiresAt };
}
router.use(auth);
router.get("/me", async (req,res)=>{
  const user = await User.findById(req.user.id).select("name email city role plan planBilling planExpiresAt reminderEnabled reminderSnoozedUntil");
  if(!user) return res.status(404).json({message:"User not found"});
  const payments = await Payment.find({user:req.user.id}).sort({createdAt:-1}).limit(10);
  res.json({ user:{id:user._id,name:user.name,email:user.email,role:user.role,plan:user.plan||"Free",planBilling:user.planBilling,planExpiresAt:user.planExpiresAt,city:user.city,reminderEnabled:user.reminderEnabled!==false,reminderSnoozedUntil:user.reminderSnoozedUntil||null}, payments, razorpayConfigured: !!(process.env.RAZORPAY_KEY_ID&&process.env.RAZORPAY_KEY_SECRET) });
});
router.post("/create-order", async (req,res)=>{
  try{
    const { plan, billing="monthly" } = req.body||{};
    const amount = planAmount(plan,billing);
    if(amount===null||amount<=0) return res.status(400).json({message:"Choose a paid plan (Pro or Clinic)"});
    const keyId=process.env.RAZORPAY_KEY_ID, keySecret=process.env.RAZORPAY_KEY_SECRET;
    if(keyId&&keySecret){
      const r = await fetch("https://api.razorpay.com/v1/orders",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Basic "+Buffer.from(keyId+":"+keySecret).toString("base64")},body:JSON.stringify({amount:amount*100,currency:"INR",receipt:"glow_"+Date.now(),notes:{plan,billing,user:String(req.user.id)}})});
      const order = await r.json().catch(()=>({}));
      if(!r.ok) return res.status(502).json({message:order?.error?.description||"Razorpay order failed"});
      await Payment.create({user:req.user.id,plan,billing,amount,mode:"razorpay",status:"created",razorpayOrderId:order.id});
      return res.json({mode:"razorpay",keyId,order:{id:order.id,amount:order.amount,currency:order.currency},plan,billing,amount});
    }
    const orderId="order_demo_"+crypto.randomBytes(8).toString("hex");
    await Payment.create({user:req.user.id,plan,billing,amount,mode:"demo",status:"created",razorpayOrderId:orderId});
    res.json({mode:"demo",order:{id:orderId,amount:amount*100,currency:"INR"},plan,billing,amount});
  }catch(e){res.status(500).json({message:e.message})}
});
router.post("/verify", async (req,res)=>{
  try{
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body||{};
    const secret=process.env.RAZORPAY_KEY_SECRET;
    if(!secret) return res.status(400).json({message:"Razorpay keys not configured"});
    const expected=crypto.createHmac("sha256",secret).update(razorpay_order_id+"|"+razorpay_payment_id).digest("hex");
    const a=Buffer.from(expected),b=Buffer.from(String(razorpay_signature||""));
    if(a.length!==b.length||!crypto.timingSafeEqual(a,b)) return res.status(400).json({message:"Payment signature verification failed"});
    const payment=await Payment.findOne({razorpayOrderId:razorpay_order_id,user:req.user.id});
    if(!payment) return res.status(404).json({message:"Payment order not found"});
    payment.status="paid"; payment.razorpayPaymentId=razorpay_payment_id; await payment.save();
    const user=await activate(req.user.id,payment.plan,payment.billing);
    res.json({ok:true,user,paymentId:razorpay_payment_id,plan:payment.plan});
  }catch(e){res.status(500).json({message:e.message})}
});
router.post("/demo-activate", async (req,res)=>{
  try{
    if(process.env.RAZORPAY_KEY_ID&&process.env.RAZORPAY_KEY_SECRET) return res.status(400).json({message:"Razorpay is configured — use the Razorpay checkout"});
    const { plan, billing="monthly", method="UPI", orderId } = req.body||{};
    const amount=planAmount(plan,billing);
    if(amount===null) return res.status(400).json({message:"Unknown plan"});
    const paymentId="pay_demo_"+crypto.randomBytes(8).toString("hex");
    let payment = orderId ? await Payment.findOne({razorpayOrderId:orderId,user:req.user.id}) : null;
    if(payment){payment.status="paid";payment.method=method;payment.razorpayPaymentId=paymentId;await payment.save();}
    else payment=await Payment.create({user:req.user.id,plan,billing,amount,method,mode:"demo",status:"paid",razorpayOrderId:orderId||("order_demo_"+crypto.randomBytes(8).toString("hex")),razorpayPaymentId:paymentId});
    const user=await activate(req.user.id,plan,billing);
    res.json({ok:true,user,paymentId,plan,amount,mode:"demo"});
  }catch(e){res.status(500).json({message:e.message})}
});
module.exports=router;
