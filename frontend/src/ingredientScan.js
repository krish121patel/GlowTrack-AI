// Ingredient label scanning helpers: OCR text cleanup + extraction.
// Pure functions (no DOM) so they can be unit-tested in Node.

// Common INCI names found on Indian skincare labels. Used to correct
// OCR misreads (e.g. "Niacinarnide" -> "Niacinamide").
export const INGREDIENT_DICTIONARY = [
  "Aqua","Water","Glycerin","Niacinamide","Hyaluronic Acid","Sodium Hyaluronate",
  "Panthenol","Ceramide NP","Ceramide AP","Ceramide EOP","Cholesterol","Squalane",
  "Retinol","Retinal","Bakuchiol","Ascorbic Acid","Sodium Ascorbyl Phosphate",
  "Magnesium Ascorbyl Phosphate","3-O-Ethyl Ascorbic Acid","Tocopherol","Tocopheryl Acetate",
  "Salicylic Acid","Glycolic Acid","Lactic Acid","Mandelic Acid","Azelaic Acid",
  "Kojic Acid","Arbutin","Alpha Arbutin","Tranexamic Acid","Gluconolactone",
  "Centella Asiatica Extract","Aloe Barbadensis Leaf Juice","Aloe Vera","Allantoin",
  "Urea","Betaine","Propanediol","Butylene Glycol","Propylene Glycol","Pentylene Glycol",
  "Caprylic/Capric Triglyceride","Cetearyl Alcohol","Cetyl Alcohol","Stearyl Alcohol",
  "Glyceryl Stearate","PEG-100 Stearate","Polysorbate 20","Polysorbate 60","Polysorbate 80",
  "Dimethicone","Cyclopentasiloxane","Cyclohexasiloxane","Isopropyl Myristate",
  "Mineral Oil","Paraffinum Liquidum","Petrolatum","Lanolin","Beeswax","Cera Alba",
  "Shea Butter","Butyrospermum Parkii Butter","Cocoa Butter","Coconut Oil","Cocos Nucifera Oil",
  "Jojoba Oil","Simmondsia Chinensis Seed Oil","Argan Oil","Almond Oil","Olive Oil",
  "Tea Tree Oil","Melaleuca Alternifolia Leaf Oil","Rose Water","Witch Hazel",
  "Green Tea Extract","Camellia Sinensis Leaf Extract","Licorice Extract","Turmeric Extract",
  "Curcuma Longa Root Extract","Neem Extract","Tulsi Extract","Cucumber Extract",
  "Vitamin E","Vitamin C","Vitamin B5","Vitamin B3","Zinc Oxide","Titanium Dioxide",
  "Ethylhexyl Methoxycinnamate","Octocrylene","Avobenzone","Butyl Methoxydibenzoylmethane",
  "Benzophenone-3","Homosalate","Octisalate","Ethylhexyl Salicylate","Tinosorb S","Uvinul A Plus",
  "Fragrance","Parfum","Alcohol Denat","Ethanol","Isopropyl Alcohol","Benzyl Alcohol",
  "Phenoxyethanol","Ethylhexylglycerin","Methylparaben","Propylparaben","Butylparaben",
  "Sodium Benzoate","Potassium Sorbate","Chlorphenesin","Caprylyl Glycol","1,2-Hexanediol",
  "Carbomer","Xanthan Gum","Acrylates/C10-30 Alkyl Acrylate Crosspolymer","Triethanolamine",
  "Sodium Hydroxide","Citric Acid","Disodium EDTA","Tetrasodium EDTA","EDTA",
  "Sodium Lauryl Sulfate","Sodium Laureth Sulfate","Cocamidopropyl Betaine","Decyl Glucoside",
  "Coco Glucoside","Sodium Cocoyl Isethionate","Zinc PCA","Copper Tripeptide-1",
  "Acetyl Hexapeptide-8","Palmitoyl Tripeptide-1","Adenosine","Caffeine","Resveratrol",
  "Ferulic Acid","Ectoin","Madecassoside","Asiaticoside","Bisabolol","Oat Extract",
  "Colloidal Oatmeal","Rice Extract","Snail Secretion Filtrate","Propolis Extract",
  "Honey Extract","Milk Protein","Hydrolyzed Collagen","Keratin","Biotin",
  "Menthol","Camphor","Eucalyptus Oil","Lavender Oil","Limonene","Linalool","Geraniol",
  "Citral","Coumarin","Hydroxycitronellal","Alpha-Isomethyl Ionone","BHT","BHA",
  "Sodium Chloride","Magnesium Sulfate","Kaolin","Bentonite","Silica","Talc",
  "Mica","Iron Oxides","CI 77891","CI 77491","CI 77492","CI 77499",
];

const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");

function levenshtein(a, b) {
  if (Math.abs(a.length - b.length) > 3) return 99;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i-1][j] + 1, dp[i][j-1] + 1, dp[i-1][j-1] + (a[i-1] === b[j-1] ? 0 : 1));
  return dp[a.length][b.length];
}

const DICT_NORM = INGREDIENT_DICTIONARY.map((name) => ({ name, key: norm(name) }));

// Correct one OCR token against the dictionary; returns canonical name or null.
export function matchIngredient(token) {
  const key = norm(token);
  if (key.length < 3) return null;
  let best = null, bestDist = 99;
  for (const d of DICT_NORM) {
    if (d.key === key) return d.name;
    const dist = levenshtein(key, d.key);
    if (dist < bestDist) { bestDist = dist; best = d; }
  }
  const allowed = key.length <= 5 ? 1 : key.length <= 9 ? 2 : 3;
  return best && bestDist <= allowed ? best.name : null;
}

const STOP_MARKERS = [
  "directions", "direction for use", "how to use", "usage", "warning", "caution",
  "precaution", "storage", "store in", "mfd", "mfg", "manufactured", "marketed",
  "expiry", "exp date", "batch", "net wt", "net quantity", "mrp", "customer care",
  "for external use", "keep out of reach", "made in india", "shelf life",
];

const JUNK_WORDS = new Set([
  "ingredients","ingredient","composition","contains","with","and","the","for","skin",
  "face","serum","cream","lotion","gel","ml","gm","g","oz","india","www","http",
]);

function cleanToken(raw) {
  return raw
    .replace(/[|_~^`]+/g, " ")
    .replace(/\d+(\.\d+)?\s*%/g, " ")          // drop percentages
    .replace(/\(([^)]*)\)/g, " $1 ")            // keep parenthetical text
    .replace(/[^A-Za-z0-9&/'\- ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Extract an ingredient list (and a product-name guess) from raw OCR text.
export function extractIngredients(ocrText) {
  const text = String(ocrText || "").replace(/\r/g, "\n");
  const lower = text.toLowerCase();

  // Product name guess: a short line mentioning a product type, else first line.
  let productName = "";
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const productLine = lines.find((l) =>
    /(serum|cream|lotion|moisturi[sz]er|sunscreen|face wash|cleanser|toner|gel|oil|mask|scrub)/i.test(l) &&
    l.length <= 60 && !/ingredient/i.test(l));
  if (productLine) productName = cleanToken(productLine).slice(0, 60);
  else if (lines[0] && lines[0].length <= 50 && !/ingredient/i.test(lines[0]))
    productName = cleanToken(lines[0]).slice(0, 60);

  // Ingredient section: after an "Ingredients:"-style marker if present.
  let section = text;
  const marker = lower.search(/ingred\w*\s*[:\-]/);
  if (marker >= 0) section = text.slice(marker).replace(/^[^:\-]*[:\-]/, " ");
  else {
    const comp = lower.search(/composition\s*[:\-]/);
    if (comp >= 0) section = text.slice(comp).replace(/^[^:\-]*[:\-]/, " ");
  }
  // Cut the section at directions/warnings/manufacturing blocks.
  const secLower = section.toLowerCase();
  let cut = section.length;
  for (const m of STOP_MARKERS) {
    const idx = secLower.indexOf(m);
    if (idx > 20 && idx < cut) cut = idx;
  }
  section = section.slice(0, cut);

  const rawTokens = section.split(/[,;•·\n]+/);
  const seen = new Set();
  const ingredients = [];
  for (const raw of rawTokens) {
    const token = cleanToken(raw);
    if (!token || token.length < 3) continue;
    const words = token.split(" ");
    if (words.length > 5) continue;                       // sentence, not an INCI name
    if (words.every((w) => JUNK_WORDS.has(w.toLowerCase()))) continue;
    if (!/[A-Za-z]{3}/.test(token)) continue;
    const matched = matchIngredient(token);
    const name = matched || token.replace(/\b\w/g, (c) => c.toUpperCase());
    const key = norm(name);
    if (seen.has(key)) continue;
    seen.add(key);
    ingredients.push(name);
    if (ingredients.length >= 60) break;
  }
  return { productName, ingredients, ingredientsText: ingredients.join(", ") };
}
