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


function useScrollY(){const[y,setY]=useState(0);useEffect(()=>{let raf;const f=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>setY(window.scrollY))};f();window.addEventListener("scroll",f,{passive:true});return()=>window.removeEventListener("scroll",f)},[]);return y}
function Reveal({children,delay=0,className=""}){const ref=useRef();useEffect(()=>{const el=ref.current;const o=new IntersectionObserver(e=>e.forEach(x=>x.isIntersecting&&el.classList.add("in")),{threshold:.12});o.observe(el);return()=>o.disconnect()},[]);return <div ref={ref} className={`reveal ${className}`} style={{transitionDelay:delay+"ms"}}>{children}</div>}
function Counter({to,suffix=""}){const[v,setV]=useState(0);const ref=useRef();useEffect(()=>{const o=new IntersectionObserver(e=>{if(e[0].isIntersecting){let t0;const step=t=>{t0=t0||t;const k=Math.min(1,(t-t0)/1400);setV(Math.round(to*(1-Math.pow(1-k,3))));if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step);o.disconnect()}},{threshold:.4});o.observe(ref.current);return()=>o.disconnect()},[to]);return <span ref={ref}>{v.toLocaleString("en-IN")}{suffix}</span>}
function ScoreRing({value=0,size=150,label}){const r=(size-16)/2,c=2*Math.PI*r;return(<div className="ringwrap" style={{width:size,height:size}}>
<svg width={size} height={size}><circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(15,118,110,.15)" strokeWidth="11"/>
<circle className="ringbar" cx={size/2} cy={size/2} r={r} fill="none" stroke="url(#ggrad)" strokeWidth="11" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c-(Math.min(100,value||0)/100)*c}/>
<defs><linearGradient id="ggrad"><stop offset="0%" stopColor="#0f766e"/><stop offset="100%" stopColor="#e7c65a"/></linearGradient></defs></svg>
<div className="absolute text-center"><div className="text-4xl font-black serif">{value??"—"}</div><div className="text-[11px] font-bold opacity-60">{label||"/ 100"}</div></div></div>)}
function Bottle({small}){return(<div className="bottle" style={small?{transform:"scale(.62)"}:undefined}><div className="bottle-cap"/><div className="bottle-neck"/>
<div className="bottle-body"><div className="bottle-label"><div className="text-[10px] tracking-[.25em] font-black">GLOWTRACK</div>
<div className="serif font-black text-lg leading-none">Glow Serum</div><div className="text-[10px] font-bold opacity-70">Niacinamide 10% · 30ml</div></div></div></div>)}
function Jar(){return <div className="jar flex items-end justify-center pb-3"><span className="text-[10px] font-black tracking-[.2em] text-[#5c4708]">GLOW CREAM</span></div>}
function Travellers({y}){const vh=typeof window!=="undefined"?window.innerHeight:800;const prog=Math.min(1,y/Math.max(1,document.documentElement.scrollHeight-vh));
return(<>
<div className="traveller hidden lg:block" style={{right:10,top:110,transform:`translateY(${prog*(vh-300)}px) rotate(${y*.14}deg) scale(.8)`}}><div className="drop"/></div>
<div className="traveller hidden lg:block" style={{left:8,top:140,transform:`translateY(${prog*(vh-340)}px) rotate(${-y*.1}deg) scale(.85)`}}><div className="leaf"/></div>
<div className="fixed left-0 top-0 h-[3px] z-50" style={{width:(prog*100)+"%",background:"linear-gradient(90deg,#0f766e,#e7c65a)"}}/>
</>)}
function tiltProps(){return{onMouseMove:e=>{const r=e.currentTarget.getBoundingClientRect();const x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;e.currentTarget.style.transform=`perspective(800px) rotateY(${x*10}deg) rotateX(${-y*10}deg) translateY(-4px)`},onMouseLeave:e=>{e.currentTarget.style.transform=""}}}


function StoryScene({scrollY,onStart}){
  const ref=useRef();let prog=0;
  if(ref.current){const r=ref.current.parentElement.parentElement.getBoundingClientRect();const total=r.height-window.innerHeight;prog=Math.min(1,Math.max(0,-r.top/Math.max(1,total)))}
  const ch=Math.min(3,Math.floor(prog*4));const local=(prog*4)%1;
  const chapters=[
    ["01 · Scan","Laser reads 4 face zones","Forehead, T-zone, cheeks, chin — each scored separately."],
    ["02 · Score","Your Skin Health Score","Acne, spots, oiliness, pores and hydration in one number."],
    ["03 · Routine","Budget routine, built for you","Morning and night steps inside your monthly budget."],
    ["04 · Glow","Progress you can see","Weekly reports and before/after prove the glow."]];
  return(<div ref={ref} className="absolute inset-0 text-white overflow-hidden">
    <div className="absolute inset-0 opacity-30" style={{background:`radial-gradient(600px 340px at ${20+prog*60}% 30%,rgba(231,198,90,.55),transparent 65%)`}}/>
    <div className="absolute left-[2%] md:left-[8%] bottom-8 preserve3d origin-bottom-left" style={{transform:`translateY(${(1-prog)*50}px) rotateY(${prog*300}deg) scale(${.55+prog*.25})`}}><Bottle/></div>
    <div className="absolute right-[6%] top-8 scale-75 md:scale-100" style={{transform:`translateY(${prog*-60}px) rotate(${prog*160}deg)`}}><div className="drop"/></div>
    <div className="absolute right-[38%] bottom-10 scale-75 md:scale-100 hidden sm:block" style={{transform:`translateY(${prog*-110}px) rotate(${-prog*120}deg)`}}><div className="leaf"/></div>
    <div className="absolute left-[34%] top-8 orb hidden md:block" style={{width:44,height:44,transform:`translate(${prog*160}px,${prog*120}px)`}}/>
    {ch===0&&<div className="scanline"/>}
    <div className="absolute right-5 md:right-14 top-1/2 -translate-y-1/2 w-[64%] md:w-[46%]">
      {chapters.map(([k,t,d],i)=>(<div key={k} className="chapter absolute right-0 top-1/2 w-full" style={{opacity:ch===i?1:0,transform:`translateY(calc(-50% + ${ch===i?0:36}px))`,pointerEvents:ch===i?"auto":"none"}}>
        <p className="eyebrow !text-[#e7c65a]">{k}</p><h3 className="serif text-3xl md:text-5xl font-black mt-2 leading-tight">{t}</h3>
        <p className="opacity-80 mt-3">{d}</p>
        {i===1&&<div className="mt-4"><ScoreRing value={Math.round(40+local*38)} size={120}/></div>}
        {i===3&&<button className="btn btn-gold mt-5" onClick={onStart}>Start my glow →</button>}
      </div>))}
    </div>
    <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex gap-2">{chapters.map((_,i)=>(<span key={i} className="h-2 rounded-full transition-all" style={{width:ch===i?34:10,background:ch===i?"#e7c65a":"rgba(255,255,255,.35)"}}/>))}</div>
  </div>)}

export default function App() {
  const [view, setView] = useState("home");
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("glowtrack_user") || "null"));
  const [dark, setDark] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "", city: "Ahmedabad", budget: 1000 });
  const [showPw, setShowPw] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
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
  const scrollY = useScrollY();
  const [mouse, setMouse] = useState({x:0,y:0});
  const [faq, setFaq] = useState(0);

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
    setAuthLoading(true);
    const started = Date.now();
    try {
      const data = await api(view === "signup" ? "/api/auth/register" : "/api/auth/login", { method: "POST", body: authForm });
      localStorage.setItem("glowtrack_token", data.token);
      localStorage.setItem("glowtrack_user", JSON.stringify(data.user));
      const wait = Math.max(0, 1100 - (Date.now() - started));
      await new Promise((r) => setTimeout(r, wait));
      setUser(data.user); setView("dashboard"); ok("Welcome, " + data.user.name);
    } catch (err) { fail(err); } finally { setAuthLoading(false); }
  }
  function logout() {
    localStorage.removeItem("glowtrack_token"); localStorage.removeItem("glowtrack_user");
    setUser(null); setView("home"); setMenuOpen(false);
  }
  function needLogin(next) {
    if (!user) { setView("login"); ok("Please login first to use this feature."); return false; }
    setView(next); setMenuOpen(false); return true;
  }
  function go(v){ setView(v); setMenuOpen(false); window.scrollTo({top:0,behavior:"smooth"}); }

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
    <div className="min-h-screen text-[#17332f] dark:text-teal-50">
      <div className="ambient"><div className="blob" style={{width:420,height:420,background:"#e7c65a",top:-120,right:-80}}/><div className="blob" style={{width:380,height:380,background:"#15907f",top:"38%",left:-160,animationDelay:"-6s"}}/><div className="blob" style={{width:300,height:300,background:"#f4b7a5",bottom:-100,right:"22%",animationDelay:"-3s"}}/></div>
      <div className="grain"/><Travellers y={scrollY}/>
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-[#fff8ec]/75 dark:bg-[#0a1f1d]/80 border-b border-white/60 dark:border-white/10 shadow-[0_10px_40px_-20px_rgba(11,79,74,.5)]">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl grid place-items-center text-xl text-white shadow-lg pulse-glow" style={{background:"linear-gradient(135deg,#0f766e,#c9a227)"}}>✨</div>
          <div className="font-extrabold text-lg leading-none">GlowTrack <span className="text-teal-700 dark:text-teal-300">AI</span>
            <div className="text-[11px] font-medium text-slate-500">Smart Skin Health Platform</div></div>
          <div className="ml-auto flex items-center gap-2">
            <button className="btn-ghost !px-3" onClick={() => setDark(!dark)}>{dark ? "☀️" : "🌙"}</button>
            {user ? <><span className="hidden sm:inline text-sm font-semibold">{user.name}</span>
              <button aria-label="Open menu" className="btn-ghost !px-3.5 !py-2.5 flex flex-col gap-[5px] items-center justify-center" onClick={() => setMenuOpen(true)}>
                <span className="block w-5 h-[2.5px] rounded bg-current"/><span className="block w-5 h-[2.5px] rounded bg-current"/><span className="block w-5 h-[2.5px] rounded bg-current"/>
              </button></>
              : <><button className="btn-ghost" onClick={() => go("login")}>Login</button>
              <button className="btn" onClick={() => go("signup")}>Sign up</button></>}
          </div>
        </div>

      </header>

      {user && menuOpen && (
        <div className="fixed inset-0 z-[60]">
          <div className="absolute inset-0 bg-black/45 backdrop-blur-sm" onClick={() => setMenuOpen(false)} />
          <aside className="absolute right-0 top-0 h-full w-[300px] max-w-[85vw] p-5 overflow-y-auto shadow-2xl bubble-in" style={{background:"linear-gradient(170deg,#fff8ec,#f3e8cf)"}}>
            <div className="flex items-center justify-between">
              <div><div className="font-black text-lg text-[#17332f]">{user.name}</div><div className="text-xs text-slate-500">{user.email}</div></div>
              <button aria-label="Close menu" className="btn-ghost !px-3" onClick={() => setMenuOpen(false)}>✕</button>
            </div>
            <nav className="mt-6 space-y-2">
              {VIEWS.filter(([k]) => k !== "admin" || user.role === "admin").map(([key, label]) => (
                <button key={key} onClick={() => go(key)} className={`w-full text-left px-4 py-3 rounded-2xl font-bold transition ${view === key ? "text-white shadow-lg" : "bg-white/70 text-[#17332f] hover:translate-x-1"}`} style={view === key ? {background:"linear-gradient(135deg,#0f766e,#0b4f4a)"} : undefined}>{label}</button>
              ))}
              <button onClick={logout} className="w-full text-left px-4 py-3 rounded-2xl font-bold bg-red-50 text-red-700">Logout</button>
            </nav>
          </aside>
        </div>
      )}
      {authLoading && (
        <div className="fixed inset-0 z-[70] grid place-items-center" style={{background:"linear-gradient(160deg,rgba(6,43,40,.96),rgba(11,79,74,.94))"}}>
          <div className="text-center text-white px-6">
            <div className="relative mx-auto w-28 h-28 grid place-items-center">
              <div className="absolute inset-0 rounded-full border-4 border-white/15 border-t-[#e7c65a] spin-slow" style={{animationDuration:"1.1s"}}/>
              <div className="drop floaty" style={{width:40,height:52}}/>
            </div>
            <div className="serif text-3xl font-black mt-6">Preparing your glow…</div>
            <p className="opacity-75 mt-2 text-sm">Loading your account, score and routine</p>
            <div className="flex gap-2 justify-center mt-5">{[0,1,2].map(i=>(<span key={i} className="w-2.5 h-2.5 rounded-full bg-[#e7c65a] meshdot" style={{position:"static",animationDelay:(i*0.2)+"s"}}/>))}</div>
          </div>
        </div>
      )}
      {error && <div className="max-w-6xl mx-auto px-4 mt-4"><div className="bg-red-100 text-red-800 rounded-xl px-4 py-3 font-medium">{error} — is the backend running on port 5000?</div></div>}
      {notice && <div className="max-w-6xl mx-auto px-4 mt-4"><div className="bg-teal-100 text-teal-900 rounded-xl px-4 py-3 font-medium">{notice}</div></div>}

      <main className="max-w-6xl mx-auto px-4 py-8 relative">
        {view === "home" && (
          <div>
            <section className="scene grid md:grid-cols-2 gap-10 items-center pt-4 md:pt-10"
              onMouseMove={(e)=>{const r=e.currentTarget.getBoundingClientRect();setMouse({x:(e.clientX-r.left)/r.width-.5,y:(e.clientY-r.top)/r.height-.5})}}>
              <div style={{transform:`translateY(${scrollY*-0.06}px)`}}>
                <p className="eyebrow">✦ AI Skincare · Made for Students · Gujarati + English</p>
                <h1 className="text-5xl md:text-7xl font-black leading-[1.02] mt-3">Know your skin.<br/>Track your <span className="grad-text italic">glow.</span></h1>
                <p className="mt-5 text-lg opacity-75 max-w-lg">Upload a selfie, get an AI skin score by face zone, a budget routine, ingredient safety checks and weekly progress tracking — dermatologist-level guidance, student-level price.</p>
                <div className="flex flex-wrap gap-3 mt-7">
                  <button className="btn btn-gold text-base !px-7 !py-3.5" onClick={() => needLogin("analyze")}>✨ Analyse my skin</button>
                  <button className="btn-ghost text-base !px-7 !py-3.5" onClick={() => needLogin("routine")}>Build my routine →</button>
                </div>
                <div className="flex gap-8 mt-9">
                  {[["12","AI modules"],["4","face zones"],["₹300","routines from"]].map(([n,l])=>(
                    <div key={l}><div className="serif text-3xl font-black grad-text">{n}</div><div className="text-xs font-bold opacity-60">{l}</div></div>))}
                </div>
                <p className="text-xs opacity-55 mt-5">Cosmetic guidance only — not a medical diagnosis. Severe skin issues: see a dermatologist.</p>
              </div>
              <div>
                <div className="relative h-[360px] md:h-[420px] preserve3d overflow-visible">
                  <div className="absolute left-1/2 top-2 preserve3d" style={{transform:`translateX(-50%) translateY(${scrollY*0.08+mouse.y*-12}px) rotateY(${mouse.x*26+scrollY*0.04}deg) rotateX(${mouse.y*-10}deg)`}}>
                    <div className="floaty"><Bottle/></div>
                  </div>
                  <div className="absolute right-1 md:right-6 bottom-4 scale-90 md:scale-100" style={{transform:`translateY(${scrollY*-0.08+mouse.y*10}px) rotate(${scrollY*0.03}deg)`}}><Jar/></div>
                  <div className="absolute left-2 md:left-8 top-10 scale-90" style={{transform:`translateY(${scrollY*0.12}px) rotate(${scrollY*0.12}deg)`}}><div className="drop"/></div>
                  <div className="absolute right-3 md:right-10 top-4 scale-90" style={{transform:`translateY(${scrollY*-0.07}px) rotate(${-scrollY*0.1}deg)`}}><div className="leaf"/></div>
                  <div className="absolute left-4 md:left-12 bottom-8 orb" style={{width:38,height:38,transform:`translateY(${scrollY*-0.1}px)`}}/>
                </div>
                <div className="grid sm:grid-cols-2 gap-4 relative z-10">
                  <div className="card tilt" {...tiltProps()}>
                    <div className="flex items-center gap-3"><ScoreRing value={78} size={88}/>
                    <div><div className="text-xs font-bold opacity-60">SKIN HEALTH</div><div className="font-black">Combination</div><div className="text-xs text-teal-700 dark:text-teal-300 font-bold">▲ +6 this week</div></div></div>
                    <div className="space-y-2 mt-3"><Bar label="Hydration" value={72}/><Bar label="Oiliness" value={55} color="bg-amber-500"/><Bar label="Acne" value={22} color="bg-rose-500"/></div>
                  </div>
                  <div className="card tilt" {...tiltProps()}>
                    <b>☀️ UV Index 7 — High</b><p className="text-sm opacity-65 mt-1">SPF 50 today, reapply every 3 hours. Ahmedabad · 34°C</p>
                    <p className="text-sm opacity-65 mt-3">Your routine, streak and weekly progress — all in one place after login.</p>
                  </div>
                </div>
              </div>
            </section>

            <div className="mt-10 py-4 overflow-hidden rounded-full" style={{background:"linear-gradient(90deg,#0b4f4a,#0f766e,#0b4f4a)"}}>
              <div className="marquee text-[#fff3c4] font-black tracking-wide text-sm">
                {[0,1].map(k=><div key={k} className="flex gap-10 pr-10">{["AI SKIN SCORE ✦","FACE-ZONE REPORT ✦","BUDGET ROUTINE ✦","INGREDIENT SAFETY ✦","GUJARATI CHATBOT ✦","PROGRESS TRACKING ✦","DERMATOLOGIST BOOKING ✦"].map(t=><span key={t}>{t}</span>)}</div>)}
              </div>
            </div>

            {/* Scroll story */}
            <section className="mt-20">
              <Reveal><p className="eyebrow text-center">Scroll the glow journey</p>
              <h2 className="serif text-4xl md:text-5xl font-black text-center mt-2">One selfie. <span className="grad-text italic">Four chapters.</span></h2></Reveal>
              <div className="relative mt-8" style={{height:"240vh"}}>
                <div className="story-stage">
                  <StoryScene scrollY={scrollY} onStart={()=>needLogin("analyze")}/>
                </div>
                <div id="storytrack" className="absolute inset-0 pointer-events-none"/>
              </div>
            </section>

            <section className="mt-8">
              <Reveal><p className="eyebrow">Everything in one platform</p>
              <h2 className="serif text-4xl md:text-5xl font-black mt-2">12 modules. <span className="grad-text italic">Zero confusion.</span></h2></Reveal>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
              {[["🤳","AI Skin Analysis","Selfie to skin score, acne, spots, oiliness and face-zone report.","analyze"],
                ["📈","Progress Tracker","Weekly reports, score graph and before/after comparison.","progress"],
                ["🧴","Budget Routine","Morning + night routine built around your pocket.","routine"],
                ["🧪","Ingredient Checker","Paste a label, get safety score, flags and conflicts.","ingredients"],
                ["🥗","Diet & Lifestyle","Water, sleep, stress — linked to your skin score.","diet"],
                ["☀️","Weather / UV Advice","City-wise UV and sunscreen guidance for today.","weather"],
                ["🩺","Dermatologists","Nearby doctors, fees, slots — book in one tap.","doctors"],
                ["💬","Gujarati Chatbot","Skincare answers in Gujarati and English.","chat"]]
                .map(([icon,title,text,go],i)=>(
                  <Reveal key={title} delay={i*70}><button onClick={()=>needLogin(go)} className="card tilt text-left w-full h-full" {...tiltProps()}>
                    <div className="text-4xl">{icon}</div><h3 className="font-black text-lg mt-3">{title}</h3>
                    <p className="text-sm opacity-65 mt-1">{text}</p><div className="font-black text-teal-700 dark:text-[#e7c65a] mt-3 text-sm">Open →</div>
                  </button></Reveal>))}
              </div>
            </section>

            <section className="grid md:grid-cols-3 gap-4 mt-16">
              {[["1","Upload a selfie","Clear daylight photo — no filters needed."],
                ["2","AI reads your skin","Score, zones, acne, spots, oiliness, hydration."],
                ["3","Follow & glow","Budget routine + weekly tracking shows real progress."]]
                .map(([n,t,d],i)=>(<Reveal key={n} delay={i*100}><div className="card h-full">
                  <div className="serif text-6xl font-black grad-text">{n}</div><h3 className="font-black text-xl mt-2">{t}</h3><p className="opacity-65 mt-1">{d}</p></div></Reveal>))}
            </section>

            <section className="grid md:grid-cols-3 gap-4 mt-10 text-center">
              {[[12400,"+","skin analyses"],["32","%","avg. acne reduction in 4 weeks"],[4800,"+","students glowing"]].map(([n,s,l])=>(
                <Reveal key={l}><div className="card"><div className="serif text-5xl font-black grad-text"><Counter to={n} suffix={s}/></div><div className="font-bold opacity-65 mt-1">{l}</div></div></Reveal>))}
            </section>

            <section className="grid md:grid-cols-3 gap-4 mt-10">
              {[["Priya · Ahmedabad","My acne score dropped in 3 weeks. The ₹500 routine actually fits my pocket money.","⭐⭐⭐⭐⭐"],
                ["Dhruv · Gandhinagar","Gujarati chatbot is genius. Mummy also uses it for her dark spots.","⭐⭐⭐⭐⭐"],
                ["Sneha · Surat","Ingredient checker saved me from a harsh serum. Safety score is so clear.","⭐⭐⭐⭐⭐"]]
                .map(([n,t,st],i)=>(<Reveal key={n} delay={i*90}><div className="card tilt h-full" {...tiltProps()}>
                  <div>{st}</div><p className="mt-2 opacity-80">“{t}”</p><div className="font-black mt-3">{n}</div></div></Reveal>))}
            </section>

            <section className="mt-16">
              <Reveal><h2 className="serif text-4xl font-black text-center">Simple pricing</h2></Reveal>
              <div className="grid md:grid-cols-3 gap-4 mt-8 items-stretch">
                {[["Free","₹0","AI analysis · score · basic routine",false],["Pro","₹199/mo","Unlimited reports · ingredient checker · priority chat",true],["Clinic","₹999/mo","Doctor dashboard · patient reports · admin tools",false]]
                .map(([n,pr,d,hot],i)=>(<Reveal key={n} delay={i*90}><div className="card tilt h-full text-center" {...tiltProps()} style={hot?{background:"linear-gradient(160deg,#0b4f4a,#0f766e)",color:"#fff"}:undefined}>
                  {hot&&<div className="text-xs font-black tracking-widest text-[#e7c65a]">MOST LOVED</div>}
                  <div className="font-black text-lg mt-1">{n}</div><div className="serif text-5xl font-black my-2">{pr}</div>
                  <p className="text-sm opacity-75">{d}</p>
                  <button className={hot?"btn btn-gold mt-5":"btn mt-5"} onClick={()=>go("signup")}>Start {n}</button>
                </div></Reveal>))}
              </div>
            </section>

            <section className="max-w-3xl mx-auto mt-16">
              <Reveal><h2 className="serif text-4xl font-black text-center">Questions, answered</h2></Reveal>
              <div className="space-y-3 mt-8">
              {[["Is this a medical diagnosis?","No. GlowTrack AI gives cosmetic guidance only. For medical concerns, book a dermatologist from the app."],
                ["Does it work in Gujarati?","Yes — the chatbot answers in Gujarati and English, like 'Pimple mate shu karvu?'"],
                ["What does the routine cost?","Routines are generated inside your budget, starting under ₹300/month."],
                ["Is my selfie stored?","Reports are saved to your account so progress tracking works. You control your account."]]
                .map(([q,a],i)=>(<Reveal key={q} delay={i*60}><div className="card !p-0 overflow-hidden">
                  <button className="w-full text-left px-5 py-4 font-black flex justify-between" onClick={()=>setFaq(faq===i?-1:i)}>{q}<span>{faq===i?"−":"+"}</span></button>
                  {faq===i&&<p className="px-5 pb-5 opacity-75 bubble-in">{a}</p>}</div></Reveal>))}
              </div>
            </section>

            <section className="mt-16 rounded-[36px] p-10 text-center text-white relative overflow-hidden" style={{background:"linear-gradient(160deg,#0b4f4a,#062b28)"}}>
              <h2 className="serif text-4xl font-black">Ready to know your skin?</h2>
              <p className="opacity-80 mt-3 max-w-xl mx-auto">Create your free account to unlock AI analysis, your budget routine, ingredient checks and weekly progress tracking.</p>
              <div className="flex flex-wrap gap-3 justify-center mt-7">
                <button className="btn btn-gold !px-7 !py-3.5" onClick={() => go("signup")}>Create free account</button>
                <button className="btn-ghost !px-7 !py-3.5 !text-white" onClick={() => go("login")}>Login</button>
              </div>
            </section>
          </div>
        )}


        {(view === "login" || view === "signup") && !user && (
          <div className="max-w-md mx-auto pt-4 md:pt-10">
            <div className="text-center mb-6">
              <div className="flex justify-center"><div className="floaty" style={{transform:"scale(.55)",height:150}}><Bottle/></div></div>
              <h2 className="serif text-4xl font-black mt-2">{view === "signup" ? "Create your account" : "Welcome back"}</h2>
              <p className="opacity-65 mt-2">{view === "signup" ? "Start tracking your glow in one minute." : "Login to see your score, routine and progress."}</p>
            </div>
            <div className="card !p-7">
              <form onSubmit={submitAuth} className="space-y-3">
                {view === "signup" && <input className="input" placeholder="Full name" value={authForm.name} onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })} required />}
                <input className="input" type="email" placeholder="Email" value={authForm.email} onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })} required />
                <div className="relative">
                  <input className="input !pr-12" type={showPw ? "text" : "password"} placeholder="Password" value={authForm.password} onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })} required />
                  <button type="button" aria-label={showPw ? "Hide password" : "Show password"} onClick={() => setShowPw(!showPw)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 grid place-items-center rounded-full hover:bg-teal-700/10 text-lg">{showPw ? "🙈" : "👁️"}</button>
                </div>
                {view === "signup" && <div className="grid grid-cols-2 gap-3">
                  <input className="input" placeholder="City" value={authForm.city} onChange={(e) => setAuthForm({ ...authForm, city: e.target.value })} />
                  <input className="input" type="number" placeholder="Monthly budget ₹" value={authForm.budget} onChange={(e) => setAuthForm({ ...authForm, budget: Number(e.target.value) })} />
                </div>}
                <button className="btn btn-gold w-full !py-3.5 text-base" disabled={authLoading}>{authLoading ? "Please wait…" : view === "signup" ? "Create account" : "Login →"}</button>
              </form>
              {view === "login" && <button className="w-full text-center text-sm font-bold opacity-70 mt-4" onClick={() => setAuthForm({ ...authForm, email: "demo@glowtrack.in", password: "demo1234" })}>Use demo account</button>}
              <button className="text-teal-700 dark:text-[#e7c65a] font-bold text-sm mt-3 w-full text-center" onClick={() => go(view === "signup" ? "login" : "signup")}>
                {view === "signup" ? "Already have an account? Login" : "New here? Create account"}
              </button>
            </div>
            <button className="w-full text-center text-sm font-bold opacity-60 mt-5" onClick={() => go("home")}>← Back to home</button>
          </div>
        )}

        {view === "dashboard" && user && (
          <div className="space-y-6">
            <h2 className="text-3xl font-extrabold">Namaste, {user?.name} 👋</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="card flex items-center gap-4 tilt" {...tiltProps()}><ScoreRing value={latest?.skinScore ?? 0} size={104}/><div><div className="text-sm font-bold opacity-60">SKIN SCORE</div><div className="font-black text-lg">{latest?.skinType || "Run analysis"}</div></div></div>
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

        {view === "analyze" && user && (
          <div className="grid md:grid-cols-2 gap-6">
            <div className="card">
              <h2 className="text-2xl font-extrabold">AI Skin Analysis</h2>
              <p className="text-slate-500 mt-1">Upload a clear selfie in daylight. With a Gemini API key on the backend this is real AI; without it, sample analysis is used and labelled.</p>
              <input ref={fileRef} type="file" accept="image/*" className="input mt-4" onChange={(e) => {
                const f = e.target.files?.[0]; if (f) setPreview(URL.createObjectURL(f));
              }} />
              {preview ? <div className="scanwrap mt-4 max-w-xs mx-auto"><img src={preview} alt="Selfie preview" className="rounded-2xl max-h-80 w-full object-cover"/>
                {analyzing && <><div className="scanline"/>{[[22,30],[50,22],[78,30],[35,48],[65,48],[50,62],[50,80]].map(([x,y],i)=>(<span key={i} className="meshdot" style={{left:x+"%",top:y+"%",animationDelay:(i*0.18)+"s"}}/>))}</>}
                </div> : <div className="scanwrap mt-4 h-56 grid place-items-center" style={{background:"linear-gradient(160deg,rgba(15,118,110,.14),rgba(201,162,39,.18))"}}>
                <div className="text-center"><div className="text-6xl floaty">🤳</div><div className="font-bold opacity-60 mt-2">Your selfie preview appears here</div></div>
                {analyzing && <div className="scanline"/>}</div>}
              <button className="btn w-full mt-4" disabled={analyzing} onClick={runAnalysis}>{analyzing ? "Scanning face…" : "Analyse my skin"}</button>
              {analyzing && <div className="mt-3 h-3 rounded-full overflow-hidden shimmer" style={{backgroundColor:"rgba(15,118,110,.35)"}}/>}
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

        {view === "progress" && user && (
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

        {view === "routine" && user && (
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

        {view === "ingredients" && user && (
          <div className="grid md:grid-cols-2 gap-6">
            <div className="card"><h2 className="text-2xl font-extrabold">Ingredient Checker</h2>
              <input className="input mt-4" value={ing.productName} onChange={(e) => setIng({ ...ing, productName: e.target.value })} placeholder="Product name" />
              <textarea className="input mt-3" rows="6" value={ing.ingredientsText} onChange={(e) => setIng({ ...ing, ingredientsText: e.target.value })} placeholder="Paste ingredient list…" />
              <button className="btn w-full mt-3" onClick={async () => {
                try { setIngResult(await api("/api/ingredients/check", { method: "POST", body: ing })); } catch (e) { fail(e); }
              }}>Check safety</button></div>
            <div className="card"><h3 className="font-bold text-lg">Result</h3>
              {ingResult ? <div className="mt-2 space-y-3">
                <ScoreRing value={ingResult.safetyScore} size={130} label="SAFETY"/>
                <p className="font-bold">{ingResult.verdict}</p>
                {!!ingResult.good?.length && <p>✅ Good: {ingResult.good.join(", ")}</p>}
                {(ingResult.flagged || []).map((f) => <p key={f.ingredient}>⚠️ <b className="capitalize">{f.ingredient}</b> — {f.reason}</p>)}
                {(ingResult.conflicts || []).map((c) => <p key={c}>🔀 {c}</p>)}
              </div> : <p className="text-slate-500 mt-2">Paste a label and check. Try removing fragrance/alcohol and check again.</p>}
            </div>
          </div>
        )}

        {view === "diet" && user && (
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

        {view === "weather" && user && (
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

        {view === "doctors" && user && (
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

        {view === "chat" && user && (
          <div className="card max-w-2xl mx-auto">
            <div className="flex items-center gap-3"><h2 className="text-2xl font-extrabold">AI Skin Chatbot</h2>
              <div className="ml-auto flex gap-2">
                <button className={`pill ${chatLang === "en" ? "pill-active" : ""}`} onClick={() => setChatLang("en")}>English</button>
                <button className={`pill ${chatLang === "gu" ? "pill-active" : ""}`} onClick={() => setChatLang("gu")}>Gujarati</button>
              </div></div>
            <div className="space-y-3 mt-4 max-h-96 overflow-y-auto pr-1">
              {messages.map((m, i) => (
                <div key={i} className={`bubble-in max-w-[85%] px-4 py-2.5 rounded-2xl shadow ${m.from === "me" ? "ml-auto bg-teal-700 text-white" : "bg-slate-100 dark:bg-slate-700"}`}>{m.text}</div>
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

        {view === "admin" && user && (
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

      <footer className="relative mt-10 py-10 text-center text-sm opacity-80" style={{background:"linear-gradient(160deg,rgba(11,79,74,.12),rgba(201,162,39,.14))"}}>
        © 2026 GlowTrack AI. All rights reserved.
        <div className="text-xs mt-1">Cosmetic guidance only, not medical diagnosis.</div>
      </footer>
    </div>
  );
}
