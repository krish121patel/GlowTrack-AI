// AI helper: uses Gemini API when GEMINI_API_KEY is set in backend/.env,
// otherwise returns clearly-labelled sample data so the demo never breaks.

function sampleAnalysis() {
  const r = (min, max) => Math.round(min + Math.random() * (max - min));
  return {
    source: "sample",
    skinType: "Combination",
    skinScore: r(65, 85),
    acne: r(10, 40),
    darkSpots: r(10, 35),
    oiliness: r(40, 70),
    pores: r(20, 50),
    hydration: r(45, 75),
    zones: { forehead: r(60, 85), nose: r(55, 80), cheeks: r(65, 90), chin: r(60, 85) },
    summary:
      "Sample analysis (add GEMINI_API_KEY for real AI): combination skin with mild acne and T-zone oiliness. Cosmetic guidance only, not a medical diagnosis.",
  };
}

async function geminiText(prompt) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${key}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    }
  );
  if (!res.ok) throw new Error("Gemini API error " + res.status);
  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || null;
}

async function analyzeSkin(imageBase64, mimeType) {
  const key = process.env.GEMINI_API_KEY;
  if (!key || !imageBase64) return sampleAnalysis();
  try {
    const prompt =
      "Analyse this face selfie for cosmetic skincare guidance (not medical diagnosis). " +
      "Reply ONLY with JSON: {\"skinType\":\"Oily|Dry|Combination|Normal|Sensitive\",\"skinScore\":0-100," +
      "\"acne\":0-100,\"darkSpots\":0-100,\"oiliness\":0-100,\"pores\":0-100,\"hydration\":0-100," +
      "\"zones\":{\"forehead\":0-100,\"nose\":0-100,\"cheeks\":0-100,\"chin\":0-100},\"summary\":\"2 lines\"}";
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${key}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                { inline_data: { mime_type: mimeType || "image/jpeg", data: imageBase64 } },
              ],
            },
          ],
        }),
      }
    );
    if (!res.ok) throw new Error("Gemini API error " + res.status);
    const data = await res.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const json = JSON.parse(text.replace(/```json|```/g, "").trim());
    return { source: "gemini", ...json };
  } catch (err) {
    console.error("Gemini analysis failed, using sample:", err.message);
    return sampleAnalysis();
  }
}

const HARMFUL = {
  "denatured alcohol": "Can dry and irritate skin",
  "alcohol denat": "Can dry and irritate skin",
  fragrance: "Common irritant for sensitive/acne skin",
  parfum: "Common irritant for sensitive/acne skin",
  "sodium lauryl sulfate": "Harsh surfactant, may irritate",
  sls: "Harsh surfactant, may irritate",
  "coconut oil": "Comedogenic, may clog pores on acne-prone skin",
  "isopropyl myristate": "Highly comedogenic",
  menthol: "Can irritate sensitive skin",
  "lemon extract": "Photosensitising, can irritate",
};
const GOOD = ["niacinamide", "ceramide", "hyaluronic acid", "glycerin", "panthenol", "salicylic acid", "vitamin c", "retinol", "aloe vera", "centella", "squalane", "zinc oxide"];

function checkIngredients(text) {
  const lower = (text || "").toLowerCase();
  const flagged = Object.entries(HARMFUL)
    .filter(([name]) => lower.includes(name))
    .map(([ingredient, reason]) => ({ ingredient, reason }));
  const good = GOOD.filter((g) => lower.includes(g));
  let score = 85 + good.length * 3 - flagged.length * 18;
  score = Math.max(5, Math.min(98, score));
  const verdict = score >= 75 ? "Safe to use" : score >= 50 ? "Use with care" : "Avoid for your skin";
  // Routine conflict check
  const conflicts = [];
  if (lower.includes("retinol") && (lower.includes("benzoyl peroxide") || lower.includes("salicylic")))
    conflicts.push("Retinol + strong actives in same routine can irritate — use on alternate nights.");
  if (lower.includes("vitamin c") && lower.includes("niacinamide"))
    conflicts.push("Vitamin C and niacinamide together may reduce effect for some people — layer with a gap.");
  return { safetyScore: score, verdict, flagged, good, conflicts };
}

function ruleChat(message, lang) {
  const m = (message || "").toLowerCase();
  const guj = lang === "gu" || /mate|shu|kem|joie|chhe/.test(m);
  const reply = (en, gu) => (guj ? gu : en);
  if (/pimple|acne/.test(m))
    return reply(
      "For pimples: gentle cleanser twice a day, salicylic acid serum at night, oil-free moisturiser, sunscreen daily. Don't squeeze. If acne is severe or painful, see a dermatologist.",
      "Pimple mate: divas ma be var gentle cleanser, rate salicylic acid serum, oil-free moisturiser, roj sunscreen. Pimple fodso nahi. Vadhare hoy to dermatologist ne batavo."
    );
  if (/oily|tel/.test(m))
    return reply(
      "Oily skin: gel cleanser, niacinamide serum, gel moisturiser, matte sunscreen. Avoid heavy creams and coconut oil based products.",
      "Oily skin mate: gel cleanser, niacinamide serum, gel moisturiser, matte sunscreen vapro. Bhare cream thi dur raho."
    );
  if (/dry|suki/.test(m))
    return reply(
      "Dry skin: cream cleanser, hyaluronic acid on damp skin, ceramide moisturiser, sunscreen. Avoid foaming cleansers and alcohol toners.",
      "Suki skin mate: cream cleanser, bhina chahera par hyaluronic acid, ceramide moisturiser, sunscreen. Alcohol toner na vapro."
    );
  if (/sunscreen|tadko|sun/.test(m))
    return reply(
      "Use SPF 50 PA+++ every morning, two-finger amount for face, reapply every 3 hours outdoors. This is the cheapest anti-ageing step.",
      "Roj savare SPF 50 sunscreen lagavo, be angli jetlu praman, bahar hoy to darek 3 kalake farithi lagavo."
    );
  if (/budget|rs|₹|sastu|cheap/.test(m))
    return reply(
      "Budget routine under ₹600: gentle cleanser ₹199, moisturiser ₹249, sunscreen ₹299. Add one serum later. Consistency beats expensive products.",
      "₹600 ni andar routine: cleanser ₹199, moisturiser ₹249, sunscreen ₹299. Mongha product karta roj vapravu vadhare important chhe."
    );
  if (/dark spot|dagh|pigmentation/.test(m))
    return reply(
      "Dark spots: vitamin C in morning, sunscreen daily (most important), niacinamide at night. Results take 6-8 weeks.",
      "Dagh mate: savare vitamin C, roj sunscreen (sauthi important), rate niacinamide. 6-8 athvadiya ma farak dekhase."
    );
  return reply(
    "I can help with pimples, oily/dry skin, sunscreen, dark spots and budget routines. Tell me your skin type and main concern. Note: cosmetic guidance only, not medical advice.",
    "Hu pimple, oily/dry skin, sunscreen, dagh ane budget routine ma madad kari shaku. Tamari skin type ane main problem kaho."
  );
}

module.exports = { analyzeSkin, checkIngredients, ruleChat, geminiText, sampleAnalysis };
