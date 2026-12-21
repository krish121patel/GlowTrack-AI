import { useEffect, useRef, useState } from "react";
import { api } from "./api.js";

const VIEWS = [
  ["home", "Home"], ["dashboard", "Dashboard"], ["analyze", "AI Analysis"],
  ["progress", "Progress"], ["routine", "Routine"], ["ingredients", "Ingredient Checker"],
  ["diet", "Diet & Lifestyle"], ["weather", "Weather / UV"], ["doctors", "Dermatologists"],
  ["chat", "AI Chatbot"], ["admin", "Admin"],
];

function Bar({ label, value, color = "bg-teal-600" }) {
  return (
    <div>
      <div className="flex justify-between text-sm mb-1"><span>{label}</span><b>{value ?? "-"}</b></div>
      <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
        <div className={`h-full ${color} transition-all`} style={{ width: `${Math.min(100, value || 0)}%` }} />
      </div>
    </div>
  );
}

function LineChart({ points }) {
  if (!points.length) return <p className="text-slate-500">No reports yet. Run an analysis first.</p>;
  const w = 560, h = 180, pad = 30;
  const max = 100, min = 0;
  const x = (i) => pad + (i * (w - pad * 2)) / Math.max(1, points.length - 1);
  const y = (v) => h - pad - ((v - min) / (max - min)) * (h - pad * 2);
  const d = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(p)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full">
      {[0, 25, 50, 75, 100].map((g) => (
        <g key={g}><line x1={pad} x2={w - pad} y1={y(g)} y2={y(g)} stroke="#cbd5e1" strokeDasharray="3 4" />
        <text x={4} y={y(g) + 4} fontSize="11" fill="#94a3b8">{g}</text></g>
      ))}
      <path d={d} fill="none" stroke="#0f766e" strokeWidth="3" strokeLinecap="round" />
      {points.map((p, i) => <circle key={i} cx={x(i)} cy={y(p)} r="5" fill="#c9a227" stroke="#fff" strokeWidth="2" />)}
    </svg>
  );
}

export default function App() {
  const [view, setView] = useState("home");
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("glowtrack_user") || "null"));
  const [dark, setDark] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [authForm, setAuthForm] = useState({ name: "", email: "demo@glowtrack.in", password: "demo1234", city: "Ahmedabad", budget: 1000 });
  const [isRegister, setIsRegister] = useState(false);
  const [latest, setLatest] = useState(null);
  const [reports, setReports] = useState([]);
  const [routine, setRoutine] = useState(null);
  const [budget, setBudget] = useState(1000);
  const [skinType, setSkinType] = useState("Combination");
  const [analyzing, setAnalyzing] = useState(false);
  const [preview, setPreview] = useState("");
  const fileRef = useRef();
  const [ing, setIng] = useState({ productName: "My Serum", ingredientsText: "Aqua, Niacinamide, Glycerin, Fragrance, Alcohol Denat, Hyaluronic Acid" });
  const [ingResult, setIngResult] = useState(null);
  const [diet, setDiet] = useState({ waterGlasses: 6, sleepHours: 7, oilyFood: false, sugar: false, stress: 3 });
  const [dietLogs, setDietLogs] = useState([]);
  const [weather, setWeather] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [products, setProducts] = useState([]);
  const [maxPrice, setMaxPrice] = useState(500);
  const [chatLang, setChatLang] = useState("en");
  const [chatInput, setChatInput] = useState("");
  const [messages, setMessages] = useState([{ from: "bot", text: "Namaste! Ask me about pimples, oily skin, sunscreen, dark spots or budget routine. Gujarati ma pan puchhi shako." }]);
  const [admin, setAdmin] = useState(null);
  const [compare, setCompare] = useState(50);

  useEffect(() => { document.documentElement.classList.toggle("dark", dark); }, [dark]);

  async function loadAll() {
    if (!localStorage.getItem("glowtrack_token")) return;
    try {
      const [l, r, rt, d, a] = await Promise.all([
        api("/api/skin/latest"), api("/api/skin/reports"), api("/api/skin/routine"),
        api("/api/diet"), api("/api/appointments"),
      ]);
      setLatest(l); setReports(r || []); setRoutine(rt); setDietLogs(d || []); setAppointments(a || []);
    } catch (e) { /* backend may be off; landing still works */ }
  }
  useEffect(() => { loadAll(); api("/api/dermatologists").then(setDoctors).catch(() => {}); api("/api/weather?city=Ahmedabad").then(setWeather).catch(() => {}); }, [user]);
  useEffect(() => { api(`/api/products?maxPrice=${maxPrice}`).then(setProducts).catch(() => setProducts([])); }, [maxPrice]);

  function fail(e) { setError(e.message); setTimeout(() => setError(""), 5000); }
  function ok(msg) { setNotice(msg); setTimeout(() => setNotice(""), 4000); }

  async function submitAuth(e) {
    e.preventDefault();
    try {
      const data = await api(isRegister ? "/api/auth/register" : "/api/auth/login", { method: "POST", body: authForm });
      localStorage.setItem("glowtrack_token", data.token);
      localStorage.setItem("glowtrack_user", JSON.stringify(data.user));
      setUser(data.user); setView("dashboard"); ok("Welcome, " + data.user.name);
    } catch (err) { fail(err); }
  }
  function logout() {
    localStorage.removeItem("glowtrack_token"); localStorage.removeItem("glowtrack_user");
    setUser(null); setView("home");
  }
  function needLogin(next) {
    if (!user) { setView("home"); ok("Please login first (demo account is pre-filled)."); return false; }
    setView(next); return true;
  }

  async function runAnalysis() {
    if (!needLogin("analyze")) return;
    setAnalyzing(true);
    try {
      const form = new FormData();
      const file = fileRef.current?.files?.[0];
      if (file) form.append("image", file);
      const report = await api("/api/skin/analyze", { method: "POST", form });
      setLatest(report); await loadAll(); ok("Analysis complete" + (report.source === "sample" ? " (sample mode — add GEMINI_API_KEY for real AI)" : " (Gemini AI)"));
    } catch (e) { fail(e); } finally { setAnalyzing(false); }
  }

  async function makeRoutine() {
    try {
      const rt = await api("/api/skin/routine", { method: "POST", body: { budget, skinType } });
      setRoutine(rt); ok(rt.withinBudget ? "Routine ready within budget" : "Routine ready (slightly above budget)");
    } catch (e) { fail(e); }
  }

  async function sendChat(text) {
    const msg = (text || chatInput).trim();
    if (!msg) return;
    if (!user) { ok("Please login first to chat."); return; }
    setMessages((m) => [...m, { from: "me", text: msg }]); setChatInput("");
    try {
      const r = await api("/api/chat", { method: "POST", body: { message: msg, lang: chatLang } });
      setMessages((m) => [...m, { from: "bot", text: r.reply }]);
    } catch (e) { fail(e); }
  }

  const first = reports[0], last = reports[reports.length - 1];

  return (
    <div className="min-h-screen bg-[#fffaf0] dark:bg-slate-900 text-slate-800 dark:text-slate-100">
      <header className="sticky top-0 z-20 backdrop-blur bg-white/80 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-700">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-3">
          <div className="text-2xl">✨</div>
          <div className="font-extrabold text-lg leading-none">GlowTrack <span className="text-teal-700 dark:text-teal-300">AI</span>
            <div className="text-[11px] font-medium text-slate-500">Smart Skin Health Platform</div></div>
          <div className="ml-auto flex items-center gap-2">
            <button className="btn-ghost !px-3" onClick={() => setDark(!dark)}>{dark ? "☀️" : "🌙"}</button>
            {user ? <><span className="hidden sm:inline text-sm font-semibold">{user.name}</span>
              <button className="btn-ghost" onClick={logout}>Logout</button></>
              : <button className="btn" onClick={() => document.getElementById("auth")?.scrollIntoView({ behavior: "smooth" })}>Login</button>}
          </div>
        </div>
        <nav className="max-w-6xl mx-auto px-4 pb-3 flex gap-2 overflow-x-auto">
          {VIEWS.map(([key, label]) => (
            <button key={key} onClick={() => (key === "home" ? setView("home") : needLogin(key))}
              className={`pill ${view === key ? "pill-active" : ""}`}>{label}</button>
          ))}
        </nav>
      </header>

      {error && <div className="max-w-6xl mx-auto px-4 mt-4"><div className="bg-red-100 text-red-800 rounded-xl px-4 py-3 font-medium">{error} — is the backend running on port 5000?</div></div>}
      {notice && <div className="max-w-6xl mx-auto px-4 mt-4"><div className="bg-teal-100 text-teal-900 rounded-xl px-4 py-3 font-medium">{notice}</div></div>}

      <main className="max-w-6xl mx-auto px-4 py-8">
        {view === "home" && (
          <div>
            <section className="grid md:grid-cols-2 gap-8 items-center">
              <div>
                <p className="font-bold text-teal-700 dark:text-teal-300 tracking-wide">AI SKINCARE, MADE FOR STUDENTS</p>
                <h1 className="text-4xl md:text-6xl font-extrabold leading-tight mt-2">Know your skin.<br />Track your <span className="text-teal-700 dark:text-teal-300">glow.</span></h1>
                <p className="mt-4 text-lg text-slate-600 dark:text-slate-300">Upload a selfie, get an AI skin score by face zone, a budget routine, ingredient safety checks and weekly progress tracking — in English and Gujarati.</p>
                <div className="flex gap-3 mt-6">
                  <button className="btn" onClick={() => needLogin("analyze")}>Analyse my skin</button>
                  <button className="btn-ghost" onClick={() => needLogin("routine")}>Build my routine</button>
                </div>
                <p className="text-xs text-slate-500 mt-4">Cosmetic guidance only — not a medical diagnosis. Severe skin issues: see a dermatologist.</p>
              </div>
              <div className="relative h-80">
                <div className="floaty absolute left-6 top-4 w-40 h-56 rounded-[2rem] bg-gradient-to-b from-teal-600 to-teal-800 shadow-2xl flex flex-col items-center justify-center text-white">
                  <div className="text-5xl">🧴</div><div className="font-bold mt-2">Glow Serum</div><div className="text-xs opacity-80">Niacinamide 10%</div>
                </div>
                <div className="card absolute right-2 top-10 w-56" style={{ animation: "floaty 6s ease-in-out infinite" }}>
                  <div className="text-sm text-slate-500">Skin Health Score</div>
                  <div className="text-4xl font-extrabold text-teal-700 dark:text-teal-300">78<span className="text-base text-slate-400">/100</span></div>
                  <div className="space-y-2 mt-3"><Bar label="Hydration" value={72} /><Bar label="Oiliness" value={55} color="bg-amber-500" /><Bar label="Acne" value={22} color="bg-rose-500" /></div>
                </div>
                <div className="card absolute left-16 bottom-0 w-52" style={{ animation: "floaty 7s ease-in-out infinite" }}>
                  <b>☀️ UV Index 7 — High</b><p className="text-sm text-slate-500 mt-1">SPF 50 today, reapply every 3 hours.</p>
                </div>
              </div>
            </section>

            <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-12">
              {[["🤳", "AI Skin Analysis", "Selfie to skin score, acne, spots, oiliness and face-zone report."],
                ["📈", "Progress Tracker", "Weekly reports, score graph and before/after comparison."],
                ["🧪", "Ingredient Checker", "Paste a label, get safety score, flags and conflicts."],
                ["💬", "Gujarati Chatbot", "Skincare answers in Gujarati and English, budget friendly."]]
                .map(([icon, title, text]) => (
                  <div key={title} className="card hover:-translate-y-1 transition"><div className="text-3xl">{icon}</div>
                    <h3 className="font-bold mt-2">{title}</h3><p className="text-sm text-slate-500 mt-1">{text}</p></div>
                ))}
            </section>

            <section id="auth" className="card max-w-md mx-auto mt-12">
              <h2 className="text-2xl font-extrabold">{isRegister ? "Create account" : "Login"}</h2>
              <p className="text-sm text-slate-500 mt-1">Demo: demo@glowtrack.in / demo1234 (run backend seed first)</p>
              <form onSubmit={submitAuth} className="space-y-3 mt-4">
                {isRegister && <input className="input" placeholder="Full name" value={authForm.name} onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })} required />}
                <input className="input" type="email" placeholder="Email" value={authForm.email} onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })} required />
                <input className="input" type="password" placeholder="Password" value={authForm.password} onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })} required />
                {isRegister && <div className="grid grid-cols-2 gap-3">
                  <input className="input" placeholder="City" value={authForm.city} onChange={(e) => setAuthForm({ ...authForm, city: e.target.value })} />
                  <input className="input" type="number" placeholder="Monthly budget ₹" value={authForm.budget} onChange={(e) => setAuthForm({ ...authForm, budget: Number(e.target.value) })} />
                </div>}
                <button className="btn w-full">{isRegister ? "Register" : "Login"}</button>
              </form>
              <button className="text-teal-700 dark:text-teal-300 font-semibold text-sm mt-3" onClick={() => setIsRegister(!isRegister)}>
                {isRegister ? "Already have an account? Login" : "New here? Create account"}
              </button>
            </section>
          </div>
        )}

        {view === "dashboard" && (
          <div className="space-y-6">
            <h2 className="text-3xl font-extrabold">Namaste, {user?.name} 👋</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="card"><div className="text-sm text-slate-500">Skin Score</div><div className="text-4xl font-extrabold text-teal-700 dark:text-teal-300">{latest?.skinScore ?? "—"}</div><div className="text-sm">{latest?.skinType || "Run analysis"}</div></div>
              <div className="card"><div className="text-sm text-slate-500">Reports</div><div className="text-4xl font-extrabold">{reports.length}</div><div className="text-sm">weekly tracking</div></div>
              <div className="card"><div className="text-sm text-slate-500">Routine Streak</div><div className="text-4xl font-extrabold">🔥 {routine?.streak || 0}</div><div className="text-sm">days</div></div>
              <div className="card"><div className="text-sm text-slate-500">Weather</div><div className="text-2xl font-extrabold">{weather ? `${weather.tempC}°C · UV ${weather.uvIndex}` : "—"}</div><div className="text-sm">{weather?.city}</div></div>
            </div>
            {latest && <div className="card"><h3 className="font-bold text-lg mb-3">Latest report {latest.source === "sample" && <span className="text-xs bg-amber-100 text-amber-800 px-2 py-1 rounded-full">sample mode</span>}</h3>
              <div className="grid sm:grid-cols-2 gap-4">
                <Bar label="Acne" value={latest.acne} color="bg-rose-500" /><Bar label="Dark spots" value={latest.darkSpots} color="bg-amber-500" />
                <Bar label="Oiliness" value={latest.oiliness} color="bg-amber-500" /><Bar label="Hydration" value={latest.hydration} />
              </div><p className="mt-3 text-slate-600 dark:text-slate-300">{latest.summary}</p></div>}
            <div className="flex flex-wrap gap-3">
              <button className="btn" onClick={() => setView("analyze")}>New analysis</button>
              <button className="btn-ghost" onClick={async () => { try { setRoutine(await api("/api/skin/routine/complete", { method: "POST", body: {} })); ok("Routine marked complete. Streak updated!"); } catch (e) { fail(e); } }}>Mark today's routine done</button>
              <button className="btn-ghost" onClick={() => window.print()}>Download report (print / PDF)</button>
            </div>
          </div>
        )}

        {view === "analyze" && (
          <div className="grid md:grid-cols-2 gap-6">
            <div className="card">
              <h2 className="text-2xl font-extrabold">AI Skin Analysis</h2>
              <p className="text-slate-500 mt-1">Upload a clear selfie in daylight. With a Gemini API key on the backend this is real AI; without it, sample analysis is used and labelled.</p>
              <input ref={fileRef} type="file" accept="image/*" className="input mt-4" onChange={(e) => {
                const f = e.target.files?.[0]; if (f) setPreview(URL.createObjectURL(f));
              }} />
              {preview && <img src={preview} alt="Selfie preview" className="mt-4 rounded-2xl max-h-72 mx-auto" />}
              <button className="btn w-full mt-4" disabled={analyzing} onClick={runAnalysis}>{analyzing ? "Scanning face…" : "Analyse my skin"}</button>
              {analyzing && <div className="mt-3 h-2 rounded bg-slate-200 overflow-hidden"><div className="h-full w-2/3 bg-teal-600 animate-pulse" /></div>}
            </div>
            <div className="card">
              <h3 className="font-bold text-lg">Face-zone report</h3>
              {latest ? <div className="space-y-3 mt-3">
                <div className="text-5xl font-extrabold text-teal-700 dark:text-teal-300">{latest.skinScore}<span className="text-base text-slate-400">/100 · {latest.skinType}</span></div>
                <Bar label="Forehead" value={latest.zones?.forehead} /><Bar label="Nose (T-zone)" value={latest.zones?.nose} />
                <Bar label="Cheeks" value={latest.zones?.cheeks} /><Bar label="Chin" value={latest.zones?.chin} />
                <Bar label="Acne" value={latest.acne} color="bg-rose-500" /><Bar label="Dark spots" value={latest.darkSpots} color="bg-amber-500" />
                <Bar label="Oiliness" value={latest.oiliness} color="bg-amber-500" /><Bar label="Pores" value={latest.pores} color="bg-violet-500" />
                <Bar label="Hydration" value={latest.hydration} />
                <p className="text-slate-600 dark:text-slate-300">{latest.summary}</p>
              </div> : <p className="text-slate-500 mt-2">No report yet.</p>}
            </div>
          </div>
        )}

        {view === "progress" && (
          <div className="space-y-6">
            <h2 className="text-3xl font-extrabold">Progress Tracker</h2>
            <div className="card"><h3 className="font-bold mb-2">Skin score over time</h3>
              <LineChart points={reports.map((r) => r.skinScore)} />
              <p className="text-sm text-slate-500">{reports.length} report(s) saved in MongoDB.</p></div>
            {first && last && reports.length > 1 && (
              <div className="card"><h3 className="font-bold">Before / After</h3>
                <div className="grid grid-cols-2 gap-4 mt-3 text-center">
                  <div className="rounded-2xl bg-slate-100 dark:bg-slate-700 p-6"><div className="text-sm">Before</div><div className="text-4xl font-extrabold">{first.skinScore}</div><div className="text-xs">{new Date(first.createdAt).toLocaleDateString()}</div></div>
                  <div className="rounded-2xl bg-teal-50 dark:bg-teal-900 p-6"><div className="text-sm">After</div><div className="text-4xl font-extrabold text-teal-700 dark:text-teal-300">{last.skinScore}</div><div className="text-xs">{new Date(last.createdAt).toLocaleDateString()}</div></div>
                </div>
                <input type="range" min="0" max="100" value={compare} onChange={(e) => setCompare(e.target.value)} className="w-full mt-4" />
                <p className="text-center font-semibold">Improvement: {last.skinScore - first.skinScore >= 0 ? "+" : ""}{last.skinScore - first.skinScore} points · slider {compare}%</p>
              </div>
            )}
          </div>
        )}

        {view === "routine" && (
          <div className="space-y-6">
            <h2 className="text-3xl font-extrabold">Routine Generator</h2>
            <div className="card grid sm:grid-cols-3 gap-4 items-end">
              <label className="text-sm font-semibold">Monthly budget: ₹{budget}
                <input type="range" min="300" max="3000" step="100" value={budget} onChange={(e) => setBudget(Number(e.target.value))} className="w-full mt-2" /></label>
              <label className="text-sm font-semibold">Skin type
                <select className="input mt-2" value={skinType} onChange={(e) => setSkinType(e.target.value)}>
                  {["Oily", "Dry", "Combination", "Normal", "Sensitive"].map((s) => <option key={s}>{s}</option>)}
                </select></label>
              <button className="btn" onClick={makeRoutine}>Generate routine</button>
            </div>
            {routine && <div className="grid md:grid-cols-2 gap-6">
              {[["🌅 Morning", routine.morning], ["🌙 Night", routine.night]].map(([title, steps]) => (
                <div key={title} className="card"><h3 className="font-bold text-lg">{title}</h3>
                  <ol className="mt-3 space-y-3">{(steps || []).map((s, i) => (
                    <li key={i} className="flex gap-3"><span className="w-7 h-7 shrink-0 rounded-full bg-teal-700 text-white flex items-center justify-center font-bold">{i + 1}</span>
                      <span><b>{s.step}</b> — {s.product}{s.note && <span className="block text-sm text-slate-500">{s.note}</span>}</span></li>
                  ))}</ol></div>
              ))}
              <p className="font-semibold">Total routine cost: ₹{routine.totalCost} · Streak 🔥 {routine.streak}</p>
            </div>}
            <div className="card"><h3 className="font-bold">Products under ₹{maxPrice}</h3>
              <input type="range" min="199" max="1000" step="50" value={maxPrice} onChange={(e) => setMaxPrice(Number(e.target.value))} className="w-full mt-2" />
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-3">
                {products.map((p) => <div key={p._id} className="border border-slate-200 dark:border-slate-700 rounded-xl p-3">
                  <b>{p.brand} {p.name}</b><div className="text-sm text-slate-500 capitalize">{p.category} · ⭐ {p.rating}</div>
                  <div className="font-extrabold text-teal-700 dark:text-teal-300">₹{p.price}</div>
                  <div className="text-xs">{p.skinTypes?.join(", ")}</div></div>)}
                {!products.length && <p className="text-slate-500">No products — run backend seed: npm run seed</p>}
              </div></div>
          </div>
        )}

        {view === "ingredients" && (
          <div className="grid md:grid-cols-2 gap-6">
            <div className="card"><h2 className="text-2xl font-extrabold">Ingredient Checker</h2>
              <input className="input mt-4" value={ing.productName} onChange={(e) => setIng({ ...ing, productName: e.target.value })} placeholder="Product name" />
              <textarea className="input mt-3" rows="6" value={ing.ingredientsText} onChange={(e) => setIng({ ...ing, ingredientsText: e.target.value })} placeholder="Paste ingredient list…" />
              <button className="btn w-full mt-3" onClick={async () => {
                try { setIngResult(await api("/api/ingredients/check", { method: "POST", body: ing })); } catch (e) { fail(e); }
              }}>Check safety</button></div>
            <div className="card"><h3 className="font-bold text-lg">Result</h3>
              {ingResult ? <div className="mt-2 space-y-3">
                <div className="text-5xl font-extrabold" style={{ color: ingResult.safetyScore >= 75 ? "#0f766e" : ingResult.safetyScore >= 50 ? "#d97706" : "#e11d48" }}>
                  {ingResult.safetyScore}<span className="text-base text-slate-400">/100</span></div>
                <p className="font-bold">{ingResult.verdict}</p>
                {!!ingResult.good?.length && <p>✅ Good: {ingResult.good.join(", ")}</p>}
                {(ingResult.flagged || []).map((f) => <p key={f.ingredient}>⚠️ <b className="capitalize">{f.ingredient}</b> — {f.reason}</p>)}
                {(ingResult.conflicts || []).map((c) => <p key={c}>🔀 {c}</p>)}
              </div> : <p className="text-slate-500 mt-2">Paste a label and check. Try removing fragrance/alcohol and check again.</p>}
            </div>
          </div>
        )}

        {view === "diet" && (
          <div className="grid md:grid-cols-2 gap-6">
            <div className="card"><h2 className="text-2xl font-extrabold">Diet & Lifestyle Log</h2>
              <div className="space-y-4 mt-4">
                <label className="block text-sm font-semibold">Water glasses today: {diet.waterGlasses}
                  <input type="range" min="0" max="15" value={diet.waterGlasses} onChange={(e) => setDiet({ ...diet, waterGlasses: Number(e.target.value) })} className="w-full" /></label>
                <label className="block text-sm font-semibold">Sleep hours: {diet.sleepHours}
                  <input type="range" min="3" max="10" value={diet.sleepHours} onChange={(e) => setDiet({ ...diet, sleepHours: Number(e.target.value) })} className="w-full" /></label>
                <label className="flex gap-2 items-center"><input type="checkbox" checked={diet.oilyFood} onChange={(e) => setDiet({ ...diet, oilyFood: e.target.checked })} /> Ate oily / fried food</label>
                <label className="flex gap-2 items-center"><input type="checkbox" checked={diet.sugar} onChange={(e) => setDiet({ ...diet, sugar: e.target.checked })} /> High sugar today</label>
                <label className="block text-sm font-semibold">Stress (1-5): {diet.stress}
                  <input type="range" min="1" max="5" value={diet.stress} onChange={(e) => setDiet({ ...diet, stress: Number(e.target.value) })} className="w-full" /></label>
                <button className="btn w-full" onClick={async () => {
                  try { await api("/api/diet", { method: "POST", body: diet }); await loadAll(); ok("Log saved. Skin tip: 8 glasses water + 7h sleep helps glow."); } catch (e) { fail(e); }
                }}>Save today's log</button>
              </div></div>
            <div className="card"><h3 className="font-bold text-lg">Recent logs</h3>
              <div className="space-y-2 mt-3">{dietLogs.map((d) => (
                <div key={d._id} className="border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-sm">
                  <b>{new Date(d.createdAt).toLocaleDateString()}</b> · 💧 {d.waterGlasses} glasses · 😴 {d.sleepHours}h · stress {d.stress}/5
                  {d.oilyFood && " · oily food"}{d.sugar && " · sugar"}</div>
              ))}{!dietLogs.length && <p className="text-slate-500">No logs yet.</p>}</div></div>
          </div>
        )}

        {view === "weather" && (
          <div className="card max-w-xl mx-auto text-center">
            <div className="text-6xl">☀️</div>
            <h2 className="text-3xl font-extrabold mt-2">{weather?.city || "Ahmedabad"} — {weather?.tempC}°C</h2>
            <p className="mt-2">Humidity {weather?.humidity}% · UV Index <b>{weather?.uvIndex}</b></p>
            <p className="mt-4 text-lg">{weather?.advice}</p>
            <div className="flex gap-2 justify-center mt-5">
              {["Ahmedabad", "Gandhinagar", "Surat", "Rajkot"].map((c) => (
                <button key={c} className="pill" onClick={() => api(`/api/weather?city=${c}`).then(setWeather).catch(fail)}>{c}</button>
              ))}
            </div>
            <p className="text-xs text-slate-500 mt-4">Weather data: {weather?.source || "mock"} (connect OpenWeather API for live data).</p>
          </div>
        )}

        {view === "doctors" && (
          <div className="space-y-6">
            <h2 className="text-3xl font-extrabold">Dermatologists near you</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {doctors.map((d) => (
                <div key={d.name} className="card"><div className="text-3xl">🩺</div>
                  <h3 className="font-bold text-lg mt-1">{d.name}</h3>
                  <p className="text-sm text-slate-500">{d.clinic}, {d.city} · ⭐ {d.rating} · Fee ₹{d.fee}</p>
                  <div className="flex flex-wrap gap-2 mt-3">{d.slots.map((s) => (
                    <button key={s} className="pill" onClick={async () => {
                      try {
                        await api("/api/appointments", { method: "POST", body: { doctorName: d.name, clinic: d.clinic, city: d.city, date: new Date(Date.now() + 86400000).toISOString(), time: s, reason: "Skin consultation" } });
                        await loadAll(); ok(`Booked ${d.name} tomorrow at ${s}`);
                      } catch (e) { fail(e); }
                    }}>{s}</button>
                  ))}</div></div>
              ))}
            </div>
            <div className="card"><h3 className="font-bold">My appointments</h3>
              <div className="space-y-2 mt-3">{appointments.map((a) => (
                <div key={a._id} className="flex flex-wrap items-center gap-3 border border-slate-200 dark:border-slate-700 rounded-xl p-3">
                  <span><b>{a.doctorName}</b> · {new Date(a.date).toLocaleDateString()} {a.time} · <span className="capitalize">{a.status}</span></span>
                  {a.status === "booked" && <button className="btn-ghost ml-auto !py-1" onClick={async () => {
                    await api(`/api/appointments/${a._id}/cancel`, { method: "PATCH", body: {} }); await loadAll();
                  }}>Cancel</button>}
                </div>
              ))}{!appointments.length && <p className="text-slate-500">No appointments yet. Tap a time slot to book.</p>}</div></div>
          </div>
        )}

        {view === "chat" && (
          <div className="card max-w-2xl mx-auto">
            <div className="flex items-center gap-3"><h2 className="text-2xl font-extrabold">AI Skin Chatbot</h2>
              <div className="ml-auto flex gap-2">
                <button className={`pill ${chatLang === "en" ? "pill-active" : ""}`} onClick={() => setChatLang("en")}>English</button>
                <button className={`pill ${chatLang === "gu" ? "pill-active" : ""}`} onClick={() => setChatLang("gu")}>Gujarati</button>
              </div></div>
            <div className="space-y-3 mt-4 max-h-96 overflow-y-auto pr-1">
              {messages.map((m, i) => (
                <div key={i} className={`max-w-[85%] px-4 py-2.5 rounded-2xl ${m.from === "me" ? "ml-auto bg-teal-700 text-white" : "bg-slate-100 dark:bg-slate-700"}`}>{m.text}</div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 mt-4">
              {["Pimple mate shu karvu?", "Oily skin routine", "Budget routine under 600", "Dark spots kem jase?"].map((q) => (
                <button key={q} className="pill" onClick={() => sendChat(q)}>{q}</button>
              ))}
            </div>
            <div className="flex gap-2 mt-3">
              <input className="input" value={chatInput} onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendChat()} placeholder="Ask about your skin…" />
              <button className="btn" onClick={() => sendChat()}>Send</button>
            </div>
          </div>
        )}

        {view === "admin" && (
          <div className="space-y-6">
            <h2 className="text-3xl font-extrabold">Admin Dashboard</h2>
            {!admin && <div className="card"><p>Admin login: admin@glowtrack.in / admin1234 (after seed), then load stats.</p>
              <button className="btn mt-3" onClick={async () => { try { setAdmin(await api("/api/admin/stats")); } catch (e) { fail(e); } }}>Load stats</button></div>}
            {admin && <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[["Users", admin.users], ["Skin reports", admin.reports], ["Appointments", admin.appointments], ["Products", admin.products]]
                  .map(([label, v]) => <div key={label} className="card"><div className="text-sm text-slate-500">{label}</div><div className="text-4xl font-extrabold">{v}</div></div>)}
              </div>
              <div className="card"><h3 className="font-bold">Recent users</h3>
                <div className="mt-2 space-y-1">{admin.recentUsers.map((u) => (
                  <p key={u._id} className="text-sm">{u.name} · {u.email} · {u.city || "-"} · {new Date(u.createdAt).toLocaleDateString()}</p>
                ))}</div></div>
            </>}
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-700 py-6 text-center text-sm text-slate-500">
        GlowTrack AI · Final-year project · Group G4203 · Mentor: Vaishali Patel · React + Node.js + Express + MongoDB
        <div className="text-xs mt-1">Cosmetic guidance only, not medical diagnosis.</div>
      </footer>
    </div>
  );
}
