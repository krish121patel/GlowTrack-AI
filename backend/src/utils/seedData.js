const bcrypt = require("bcryptjs");
const Product = require("../models/Product");
const User = require("../models/User");

// Real skincare products sold in India. Prices are MRP (₹) checked Dec 2026
// on Nykaa / Apollo Pharmacy / PharmEasy / brand sites; online discounts may
// apply and MRP can vary by batch. Bump CATALOG_VERSION when this list changes
// so live databases migrate (old/fake products are removed, catalog upserted).
const CATALOG_VERSION = 2;
// [brand, name, category, size, mrp, skinTypes, concerns, keyIngredients, why]
const RAW = [
  ["Minimalist","Salicylic Acid + LHA 2% Cleanser","cleanser","100 ml",299,["Oily","Combination"],["acne","oiliness"],["Salicylic acid","LHA","Zinc"],"Clears pores and excess oil without a harsh scrub — ideal daily wash for acne-prone skin."],
  ["Minimalist","Aquaporin Booster 5% Cleanser","cleanser","100 ml",299,["Dry","Normal","Sensitive"],["dryness"],["Aquaporin booster","Glycerin"],"Gentle hydrating cleanse that does not strip dry or sensitive skin."],
  ["Cetaphil","Gentle Skin Cleanser","cleanser","125 ml",429,["Dry","Normal","Sensitive"],["dryness"],["Glycerin","Niacinamide","Panthenol"],"Dermatologist staple creamy cleanser for dry, sensitive, barrier-weak skin."],
  ["Simple","Refreshing Facial Wash","cleanser","150 ml",490,["Normal","Combination","Sensitive","Oily"],["dryness"],["Pro-vitamin B5","Vitamin E"],"Soap-free, fragrance-free everyday wash that suits almost every skin type."],
  ["Dot & Key","Barrier Repair + Hydrating Gentle Face Wash","cleanser","100 ml",249,["Dry","Sensitive","Normal"],["dryness"],["Ceramides","Rice water"],"Budget gentle wash that protects the barrier while cleansing."],
  ["Dot & Key","Cica Calming Blemish Clearing Gel Face Wash","cleanser","100 ml",249,["Oily","Combination"],["acne","oiliness"],["Salicylic acid","Cica","Green tea"],"Targets pimples and oil at a student-friendly price."],
  ["Plum","Green Tea Pore Cleansing Face Wash","cleanser","100 ml",299,["Oily","Combination"],["acne","oiliness"],["Green tea","Glycolic acid"],"Controls oil and unclogs pores for oily, acne-prone skin."],
  ["The Derma Co","2% Salicylic Acid Face Wash Gel","cleanser","100 ml",329,["Oily","Combination"],["acne","oiliness"],["Salicylic acid"],"Stronger BHA wash for blackheads, whiteheads and active acne."],
  ["Minimalist","Vitamin B5 10% Moisturizer","moisturiser","50 g",349,["Oily","Combination"],["oiliness","dryness"],["Panthenol","Glycerin","Zinc"],"Oil-free gel hydration that will not feel greasy in Indian humidity."],
  ["Minimalist","Marula Oil 5% Moisturizer","moisturiser","50 g",299,["Dry","Normal"],["dryness"],["Marula oil","Vitamin E"],"Richer nourishment for dry, flaky patches."],
  ["Dot & Key","Ceramides & Hyaluronic Barrier Repair Moisturizer","moisturiser","100 g",395,["Dry","Normal","Sensitive"],["dryness"],["Ceramides","Hyaluronic acid"],"Big 100 g tub that repairs a damaged barrier on a budget."],
  ["Dot & Key","Cica Calming Oil-Free Gel Moisturizer","moisturiser","60 ml",495,["Oily","Combination"],["acne","oiliness"],["Cica","Niacinamide"],"Calms redness and hydrates oily skin without clogging pores."],
  ["The Derma Co","Oil-Free Daily Face Moisturizer","moisturiser","100 g",349,["Oily","Combination","Normal"],["oiliness","dryness"],["Hyaluronic acid","Ceramides"],"Large, affordable daily moisturiser for normal-to-oily skin."],
  ["The Derma Co","5% Nia-Ceramide Daily Hydrating Moisturizer","moisturiser","100 g",449,["Normal","Dry","Combination"],["dryness","dark spots"],["Niacinamide","Ceramides","Squalane"],"Hydration plus tone-evening niacinamide in one step."],
  ["Cetaphil","Moisturising Lotion","moisturiser","100 ml",620,["Dry","Normal","Sensitive"],["dryness"],["Avocado oil","Niacinamide","Panthenol"],"Trusted face-and-body lotion for sensitive, dry skin."],
  ["Simple","Kind to Skin Hydrating Light Moisturiser","moisturiser","125 ml",499,["Normal","Combination","Sensitive","Dry"],["dryness"],["Pro-vitamin B5","Vitamin E"],"Light, non-greasy, fragrance-free moisture for daily use."],
  ["Neutrogena","Hydro Boost Water Gel","moisturiser","50 g",1190,["Oily","Combination","Normal","Dry"],["dryness"],["Hyaluronic acid"],"Premium water-gel that hydrates deeply with zero heaviness."],
  ["Foxtale","Oil Balancing Moisturizer","moisturiser","50 ml",445,["Oily","Combination"],["oiliness","acne"],["Niacinamide","Cica"],"Balances oil through the day while keeping skin calm."],
  ["Pond's","Vitamin C Super Light Gel Moisturizer","moisturiser","100 ml",340,["Oily","Combination","Normal"],["dark spots","oiliness"],["Vitamin C","Hyaluronic acid"],"Budget gel moisturiser with a brightening boost."],
  ["Aqualogica","Illuminate+ Hydra Melt Moisturizer","moisturiser","100 g",299,["Normal","Combination","Dry"],["dark spots","dryness"],["Alpha arbutin","Hyaluronic acid"],"Very affordable hydrating gel-cream for dull skin."],
  ["Minimalist","SPF 50 PA++++ Sunscreen","sunscreen","50 g",399,["Oily","Combination","Normal","Dry","Sensitive"],["dark spots"],["Multi-vitamins","Niacinamide"],"No-white-cast daily SPF at one of India's best prices."],
  ["Minimalist","Light Fluid SPF 50 PA++++ Sunscreen","sunscreen","50 ml",499,["Oily","Combination","Normal"],["oiliness","dark spots"],["Silymarin"],"Ultra-light fluid that sits well under makeup and on oily skin."],
  ["Dot & Key","Vitamin C + E Super Bright Sunscreen SPF 50+ PA++++","sunscreen","50 ml",445,["Normal","Combination","Dry"],["dark spots"],["Vitamin C","Vitamin E"],"Brightening sunscreen for tan and dullness-prone skin."],
  ["Dot & Key","Cica Calming Mattifying Sunscreen SPF 50+ PA++++","sunscreen","50 ml",445,["Oily","Combination"],["acne","oiliness"],["Cica","Niacinamide"],"Matte finish sunscreen made for oily, acne-prone skin."],
  ["Aqualogica","Glow+ Dewy Sunscreen SPF 50+ PA++++","sunscreen","50 g",449,["Combination","Normal","Dry"],["dark spots","dryness"],["Papaya","Vitamin C","Hyaluronic acid"],"Dewy gel sunscreen that doubles as a glow step."],
  ["The Derma Co","1% Hyaluronic Sunscreen Aqua Gel SPF 50 PA++++","sunscreen","50 g",499,["Oily","Combination","Dry","Normal"],["dryness","dark spots"],["Hyaluronic acid","Vitamin E"],"Fragrance-free aqua gel, comfortable for daily reapplication."],
  ["Re'equil","Ultra Matte Dry Touch Sunscreen SPF 50 PA++++","sunscreen","50 g",645,["Oily","Combination"],["oiliness","acne"],["Bemotrizinol","Titanium dioxide"],"True matte, water-resistant — a favourite for very oily skin."],
  ["Fixderma","Shadow SPF 50+ PA+++ Sunscreen Gel","sunscreen","75 g",725,["Oily","Combination","Normal"],["acne","oiliness"],["UV filters"],"Pharmacy-grade gel in a big 75 g tube, great value per gram."],
  ["Deconstruct","Gel Sunscreen SPF 50 PA++++","sunscreen","50 g",399,["Oily","Combination","Normal"],["oiliness"],["UV filters"],"Lightweight no-white-cast gel at a budget MRP."],
  ["Minimalist","Niacinamide 10% Face Serum","serum","30 ml",599,["Oily","Combination","Normal"],["acne","dark spots","oiliness"],["Niacinamide","Zinc","Matmarine"],"Controls oil, fades acne marks and shrinks the look of pores."],
  ["Minimalist","Vitamin C 10% Face Serum","serum","30 ml",699,["Dry","Normal","Combination"],["dark spots"],["Ethyl ascorbic acid","Acetyl glucosamine"],"Stable vitamin C for glow and pigmentation without stinging."],
  ["Minimalist","Hyaluronic Acid 2% Face Serum","serum","30 ml",599,["Dry","Normal","Combination","Sensitive"],["dryness"],["Hyaluronic acid","Vitamin B5"],"Deep hydration layer for dehydrated, tight-feeling skin."],
  ["Minimalist","Salicylic Acid 2% Face Serum","serum","30 ml",549,["Oily","Combination"],["acne","oiliness"],["Salicylic acid"],"Leave-on BHA that unclogs pores and fights blackheads."],
  ["Minimalist","Retinol 0.3% Face Serum","serum","30 ml",599,["Normal","Combination","Dry"],["dark spots","acne"],["Retinol","Q10"],"Night serum for texture, marks and early fine lines."],
  ["Minimalist","Alpha Arbutin 2% Face Serum","serum","30 ml",549,["Normal","Combination","Dry","Sensitive"],["dark spots"],["Alpha arbutin","Hyaluronic acid"],"Gentle dark-spot fader for sensitive skin."],
  ["Foxtale","15% Vitamin C Serum","serum","30 ml",645,["Normal","Combination","Dry"],["dark spots"],["L-ascorbic acid","Vitamin E"],"Potent brightening serum for stubborn tan and spots."],
  ["Foxtale","12% Niacinamide Clarifying Serum","serum","30 ml",645,["Oily","Combination"],["acne","dark spots","oiliness"],["Niacinamide","Azelaic acid"],"High-strength niacinamide for marks plus oil control."],
  ["Dot & Key","Strawberry Bright 10% Niacinamide Face Serum","serum","30 ml",599,["Oily","Combination","Normal"],["dark spots","acne"],["Niacinamide","Strawberry","Vitamin B12"],"Brightening serum that also keeps breakouts in check."],
  ["Dot & Key","10% Vitamin C + E Face Serum","serum","30 ml",695,["Normal","Combination","Dry"],["dark spots"],["Vitamin C","Vitamin E","Niacinamide"],"Glow serum for dull, uneven-toned skin."],
  ["Pilgrim","10% Vitamin C Face Serum","serum","30 ml",645,["Normal","Combination","Dry","Oily"],["dark spots"],["Vitamin C","Niacinamide"],"Popular brightening serum with niacinamide support."],
  ["Deconstruct","Clearing Serum (5% Niacinamide + 2% Alpha Arbutin)","serum","30 ml",699,["Normal","Combination","Oily","Dry"],["dark spots"],["Niacinamide","Alpha arbutin"],"Two proven spot-faders in one bottle."],
  ["Minimalist","PHA 3% Face Toner","toner","150 ml",399,["Oily","Combination","Sensitive","Normal"],["acne","oiliness"],["PHA"],"Gentle daily exfoliating toner that smooths texture."],
  ["The Derma Co","2% Salicylic BHA Hydrating Toner","toner","150 ml",499,["Oily","Combination"],["acne","oiliness"],["Salicylic acid"],"BHA toner for clogged pores and excess shine."],
  ["Foxtale","Exfoliating Facial Toner","toner","150 ml",395,["Combination","Oily","Normal"],["dark spots","oiliness"],["AHA","PHA"],"Budget exfoliating toner for glow and smoothness."],
  ["Minimalist","Granactive Retinoid 2% Face Cream","treatment","30 ml",699,["Normal","Dry","Combination"],["dark spots","acne"],["Granactive retinoid"],"Gentler retinoid cream for night-time renewal."],
  ["The Derma Co","2% Kojic Acid Face Cream","treatment","30 g",549,["Normal","Combination","Dry","Oily"],["dark spots"],["Kojic acid","Niacinamide"],"Targeted cream for pigmentation and dark patches."],
  ["Dot & Key","Cica + 2% Salicylic Skin Clearing Face Serum","treatment","20 ml",399,["Oily","Combination"],["acne"],["Salicylic acid","Cica","Zinc"],"Spot-clearing treatment for active pimples."],
  ["Deconstruct","Pore Control Serum (2% Salicylic Acid + 3% Niacinamide)","treatment","30 ml",799,["Oily","Combination"],["acne","oiliness"],["Salicylic acid","Niacinamide"],"Strong pore-and-acne treatment for oily skin."],
];
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const PRODUCTS = RAW.map(([brand, name, category, size, price, skinTypes, concerns, ingredients, why]) => ({
  slug: slugify(brand + " " + name), brand, name, category, size, price, skinTypes, concerns, ingredients, why,
  buyUrl: "https://www.nykaa.com/search/result/?q=" + encodeURIComponent(brand + " " + name),
  catalogVersion: CATALOG_VERSION,
}));
const FAKE_BRANDS = ["SimpleCare", "HydraLab", "SunShield", "GlowLab", "ClearLab"];

const DEMO_USERS = [
  { name: "Demo User", email: "demo@glowtrack.in", password: "demo1234", city: "Ahmedabad", skinType: "Combination", budget: 1000, role: "user" },
  { name: "Admin", email: "admin@glowtrack.in", password: "admin1234", role: "admin" },
];

// Idempotent + versioned: safe on every cold start. Migrates the live DB to
// the real catalog (removes fake/old products, upserts current ones) and
// only inserts missing demo users.
let seedPromise = null;
async function ensureSeed() {
  if (!seedPromise) {
    seedPromise = (async () => {
      const [total, current] = await Promise.all([
        Product.estimatedDocumentCount(),
        Product.countDocuments({ catalogVersion: CATALOG_VERSION }),
      ]);
      if (total !== PRODUCTS.length || current !== PRODUCTS.length) {
        await Product.deleteMany({ $or: [{ brand: { $in: FAKE_BRANDS } }, { catalogVersion: { $ne: CATALOG_VERSION } }, { slug: { $nin: PRODUCTS.map((p) => p.slug) } }] });
        await Product.bulkWrite(PRODUCTS.map((p) => ({
          updateOne: { filter: { slug: p.slug }, update: { $set: p, $unset: { rating: "" } }, upsert: true },
        })));
        console.log("Seeded real product catalog v" + CATALOG_VERSION + ":", PRODUCTS.length, "products");
      }
      for (const u of DEMO_USERS) {
        const exists = await User.exists({ email: u.email });
        if (!exists) {
          await User.create({ ...u, password: await bcrypt.hash(u.password, 10) });
          console.log("Seeded user", u.email);
        }
      }
    })().catch((err) => { seedPromise = null; throw err; });
  }
  return seedPromise;
}

module.exports = { PRODUCTS, DEMO_USERS, ensureSeed, CATALOG_VERSION };
