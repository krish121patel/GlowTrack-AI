import { useEffect, useId, useRef, useState } from "react";
import { api } from "./api.js";
import { heroImg, serumImg, authImg } from "./assets.js";
import { INDIA_CITIES, POPULAR_CITIES } from "./cities.js";
import { extractIngredients } from "./ingredientScan.js";

const VIEWS = [
  ["home", "Home"], ["dashboard", "Dashboard"], ["analyze", "AI Analysis"],
  ["progress", "Progress"], ["routine", "Routine"], ["ingredients", "Ingredient Checker"],
  ["diet", "Diet & Lifestyle"], ["weather", "Weather / UV"], ["doctors", "Dermatologists"],
  ["chat", "AI Chatbot"], ["admin", "Admin"],
];

function LogoMark({size=44}){
  const uid=useId().replace(/[^a-zA-Z0-9]/g,"");
  return(<svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="GlowTrack AI logo" style={{flex:"none",display:"block",filter:"drop-shadow(0 10px 18px rgba(11,79,74,.35))"}}>
    <defs>
      <linearGradient id={"lg"+uid} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#17a589"/><stop offset="52%" stopColor="#0b4f4a"/><stop offset="100%" stopColor="#c9a227"/>
      </linearGradient>
      <linearGradient id={"ld"+uid} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffffff"/><stop offset="100%" stopColor="#d9f2ea"/>
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="60" height="60" rx="17" fill={"url(#lg"+uid+")"}/>
    <rect x="2.75" y="2.75" width="58.5" height="58.5" rx="16.25" fill="none" stroke="rgba(255,255,255,.45)" strokeWidth="1.5"/>
    <ellipse cx="22" cy="13" rx="17" ry="8" fill="rgba(255,255,255,.20)"/>
    <path d="M31 11c0 0-13.5 16.2-13.5 26.2a13.5 13.5 0 0 0 27 0C44.5 27.2 31 11 31 11z" fill={"url(#ld"+uid+")"}/>
    <path d="M31 47.5c-5.8-5-6.4-12.2 0-18.6 6.4 6.4 5.8 13.6 0 18.6z" fill="#0b6b5f"/>
    <path d="M31 45V31.5" stroke="#e7c65a" strokeWidth="2.2" strokeLinecap="round"/>
    <circle cx="24.6" cy="36" r="2.6" fill="rgba(255,255,255,.9)"/>
    <path d="M48.5 7.5l1.9 5.6 5.6 1.9-5.6 1.9-1.9 5.6-1.9-5.6-5.6-1.9 5.6-1.9z" fill="#f3d97b"/>
  </svg>)}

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

function BeforeAfter(){
  const [split,setSplit]=useState(50);
  return(<div className="ba" style={{"--split":split+"%"}}>
    <div className="ba-layer ba-before"><img src={heroImg} alt="Before: dull, uneven skin illustration"/></div>
    <div className="ba-layer ba-after"><img src={heroImg} alt="After: radiant, even-toned skin illustration"/></div>
    <span className="ba-tag" style={{left:16}}>Week 1 · Score 61</span>
    <span className="ba-tag" style={{right:16}}>Week 8 · Score 82</span>
    <div className="ba-line"/>
    <input type="range" min="4" max="96" value={split} onChange={e=>setSplit(Number(e.target.value))} aria-label="Drag to compare before and after"/>
  </div>)}
function Testimonials(){
  const data=[
   ["My score went from 61 to 82. The graph kept me honest.","Priya Shah, Gandhinagar · 26-day streak"],
   ["The ₹500 routine actually fits my pocket money — and my acne finally calmed down.","Aarav, Ahmedabad · Combination skin"],
   ["Gujarati assistant is genius. Mummy also uses it for her dark spots.","Dhruv, Gandhinagar · 12-day streak"],
   ["Ingredient checker saved me from a harsh serum. Safety score is so clear.","Sneha, Surat · Sensitive skin"]];
  const [i,setI]=useState(0);
  useEffect(()=>{const t=setInterval(()=>setI(v=>(v+1)%data.length),4500);return()=>clearInterval(t)},[]);
  return(<div className="mt-9"><div className="card testi-viewport"><div className="testi-track" style={{transform:`translateX(-${i*100}%)`}}>
    {data.map(([q,n])=>(<div key={n} className="testi"><div className="text-[#c2913b] tracking-[.3em]">★★★★★</div>
      <blockquote>“{q}”</blockquote><div className="font-extrabold opacity-70">{n}</div></div>))}
  </div></div>
  <div className="flex items-center justify-center gap-4 mt-4">
    <button className="icon-btn" aria-label="Previous testimonial" onClick={()=>setI((i-1+data.length)%data.length)}>‹</button>
    <div className="flex gap-2">{data.map((_,k)=>(<button key={k} aria-label={"Testimonial "+(k+1)} onClick={()=>setI(k)} className="rounded-full transition-all" style={{width:i===k?26:9,height:9,background:i===k?"#c2913b":"rgba(12,79,71,.25)"}}/>))}</div>
    <button className="icon-btn" aria-label="Next testimonial" onClick={()=>setI((i+1)%data.length)}>›</button>
  </div></div>)}
function Pricing({onStart,currentPlan}){
  const [yearly,setYearly]=useState(false);
  const plans=[
   ["Free",0,"forever",["AI skin analysis","Skin Health Score","Basic budget routine","Weekly progress graph"],false],
   ["Pro",199,"per month",["Everything in Free","Unlimited reports","Ingredient checker + conflicts","Gujarati assistant priority","Before/after tracking"],true],
   ["Clinic",999,"per month",["Everything in Pro","Doctor dashboard","Patient reports","Admin tools & city insights"],false]];
  return(<><div className="flex justify-center mt-7"><div className="toggle-row">
    <button className={!yearly?"on":""} onClick={()=>setYearly(false)}>Monthly</button>
    <button className={yearly?"on":""} onClick={()=>setYearly(true)}>Yearly · save 25%</button></div></div>
  <div className="grid md:grid-cols-3 gap-5 mt-9 items-stretch">
    {plans.map(([n,pr,per,feats,hot])=>{const shown=pr===0?0:Math.round(pr*(yearly?.75:1));
      return(<div key={n} className={"card price-card"+(hot?" hot":"")}>
        {hot&&<div className="text-xs font-black tracking-[.2em] text-[#e3b65c]">MOST LOVED</div>}
        <div className="font-extrabold text-lg mt-1">{n}</div>
        <div className="price">₹{shown}<small> /{per}</small></div>
        <ul>{feats.map(f=>(<li key={f}><span className="text-[#c2913b]">✓</span>{f}</li>))}</ul>
        <button className={hot?"btn btn-gold w-full":"btn w-full"} onClick={()=>onStart(n,yearly?"yearly":"monthly")}>{currentPlan===n?"✓ Current plan":"Start "+n}</button>
      </div>)})}
  </div></>)}

function CitySearch({value,onChange}){
  const [open,setOpen]=useState(false);
  const [query,setQuery]=useState("");
  const [hi,setHi]=useState(0);
  const wrapRef=useRef(null);
  const q=query.trim().toLowerCase();
  const popular=POPULAR_CITIES.map(n=>INDIA_CITIES.find(c=>c.city===n)).filter(Boolean);
  const matches=q?INDIA_CITIES.filter(c=>(c.city+", "+c.state).toLowerCase().includes(q))
    .sort((a,b)=>(b.city.toLowerCase().startsWith(q)?1:0)-(a.city.toLowerCase().startsWith(q)?1:0)).slice(0,200)
    :popular;
  useEffect(()=>{
    const close=e=>{if(wrapRef.current&&!wrapRef.current.contains(e.target))setOpen(false)};
    document.addEventListener("mousedown",close);document.addEventListener("touchstart",close);
    return()=>{document.removeEventListener("mousedown",close);document.removeEventListener("touchstart",close)};
  },[]);
  function select(c){onChange(c.city);setQuery("");setOpen(false)}
  function onKey(e){
    if(e.key==="ArrowDown"){e.preventDefault();setOpen(true);setHi(h=>Math.min(h+1,matches.length-1))}
    else if(e.key==="ArrowUp"){e.preventDefault();setHi(h=>Math.max(h-1,0))}
    else if(e.key==="Enter"){e.preventDefault();if(open&&matches[hi])select(matches[hi]);else if(query.trim()){onChange(query.trim());setQuery("");setOpen(false)}}
    else if(e.key==="Escape")setOpen(false);
  }
  return(<div className="relative" ref={wrapRef}>
    <span className="city-search-icon" aria-hidden="true">🔍</span>
    <input className="input !pl-11 !pr-10" type="text" autoComplete="off" role="combobox" aria-expanded={open}
      aria-label="Search your city" placeholder="Search your city — all India"
      value={open?query:value}
      onFocus={()=>{setOpen(true);setQuery("");setHi(0)}}
      onChange={e=>{setQuery(e.target.value);setOpen(true);setHi(0);onChange(e.target.value)}}
      onKeyDown={onKey}/>
    <button type="button" aria-label="Show city list" className="city-chevron" onClick={()=>setOpen(o=>!o)}>▾</button>
    {open&&(<div className="city-dropdown" role="listbox" aria-label="Cities of India">
      <div className="city-dropdown-head">{q?(matches.length>=200?"200+ matching cities — keep typing to narrow":matches.length+" matching cities"):"Popular cities"} · Search from {INDIA_CITIES.length}+ cities across India</div>
      {matches.map((c,i)=>(<button type="button" key={c.city+"|"+c.state} role="option" aria-selected={i===hi}
        className={"city-option"+(i===hi?" city-option-hi":"")+(value===c.city?" city-option-sel":"")}
        onMouseEnter={()=>setHi(i)} onClick={()=>select(c)}>
        <span>📍 {c.city}</span><small>{c.state}</small></button>))}
      {q&&matches.length===0&&<div className="city-empty">No city found for “{query.trim()}”</div>}
      {q&&<button type="button" className="city-option city-use-typed" onClick={()=>{onChange(query.trim());setQuery("");setOpen(false)}}>
        <span>Use “{query.trim()}”</span><small>typed city</small></button>}
    </div>)}
  </div>)}


// ---- Daily skincare routine checklist (same feature as the original demo) ----
const DEMO_STEPS = [
  { id:"m-cleanser", group:"morning", name:"Gentle cleanser", sub:"Morning · 7:30 am · lukewarm water, 60 seconds" },
  { id:"m-toner", group:"morning", name:"Hydrating toner", sub:"Morning · pat on damp skin" },
  { id:"m-serum", group:"morning", name:"Niacinamide serum", sub:"Morning · 3 drops, T-zone first" },
  { id:"m-moisturiser", group:"morning", name:"Gel moisturiser", sub:"Morning · pea-sized amount" },
  { id:"m-spf", group:"morning", name:"SPF 50 sunscreen", sub:"Morning · two-finger rule, reapply 1 pm" },
  { id:"n-cleanser", group:"night", name:"Night cleanser", sub:"Night · 10:30 pm · double cleanse if sunscreen day" },
  { id:"n-serum", group:"night", name:"Treatment serum", sub:"Night · 3-4 drops, let it absorb" },
  { id:"n-moisturiser", group:"night", name:"Night moisturiser", sub:"Night · lock everything in" },
];
function checklistSteps(routine){
  const m=(routine?.morning||[]).filter(x=>x&&x.step), n=(routine?.night||[]).filter(x=>x&&x.step);
  if(!m.length && !n.length) return DEMO_STEPS;
  const mk=(arr,group,time)=>arr.map((x,i)=>({id:group[0]+"-"+i+"-"+String(x.step).toLowerCase().replace(/[^a-z0-9]+/g,"-"),group,
    name:x.step, sub:(group==="morning"?"Morning · "+time:"Night · "+time)+(x.product&&x.product!==x.step?" · "+x.product:"")+(x.note?" · "+x.note:"")}));
  return [...mk(m,"morning","7:30 am"), ...mk(n,"night","10:30 pm")];
}
function localDateStr(d=new Date()){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}

function ChecklistCard({steps,checklist,onToggle,onWater,compact,saveState}){
  const checked=checklist?.checked||[], water=checklist?.waterGlasses||0;
  const done=steps.filter(s=>checked.includes(s.id)).length;
  const pct=steps.length?Math.round(done/steps.length*100):0;
  const all=steps.length>0&&done===steps.length;
  const group=(g,title,icon)=>(
    <div key={g}>
      <div className="ck-group">{icon} {title}</div>
      {steps.filter(s=>s.group===g).map(s=>{const isDone=checked.includes(s.id);return(
        <label key={s.id} className={"check-item"+(isDone?" done":"")}>
          <input type="checkbox" aria-label={s.name} checked={isDone} onChange={()=>onToggle(s.id)}/>
          <span><span className="ck-name">{s.name}</span><br/><span className="ck-sub">{s.sub}</span></span>
          {isDone&&<span className="ck-tick">✓</span>}
        </label>)})}
    </div>);
  return(<div className="card">
    <div className="flex items-center justify-between gap-3 flex-wrap">
      <h3 className="font-bold text-lg">🔥 Today's Routine</h3>
      <span className="ck-streak">🔥 {checklist?.streak||0}-day streak</span>
      {saveState&&<span className="ck-saved">{saveState==="saving"?"Saving…":"Saved ✓"}</span>}
    </div>
    <div className="flex items-center gap-4 mt-3">
      <ScoreRing value={pct} size={compact?76:92}/>
      <div className="flex-1 min-w-[160px]">
        <b>{done} of {steps.length} steps done · {pct}%</b>
        <div className="ck-bar mt-2"><i style={{width:pct+"%"}}/></div>
        <p className="text-sm opacity-65 mt-2">{all?"Perfect day. Today's calendar square just turned gold. ✨":"Tick steps as you finish — completing all of today's steps protects your streak."}</p>
      </div>
    </div>
    <div className="mt-3 space-y-1">{group("morning","Morning routine","🌅")}{group("night","Night routine","🌙")}</div>
    <div className="ck-water">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <b>💧 Water Intake</b><span className="ck-streak">{water>=8?"Goal complete 🎉":"Goal 8 glasses"}</span>
      </div>
      <div className="flex items-center gap-4 mt-2">
        <button className="ck-water-btn" aria-label="Remove a glass" onClick={()=>onWater(-1)}>−</button>
        <b className="text-2xl">{water}<span className="text-base opacity-50"> / 8</span></b>
        <button className="ck-water-btn" aria-label="Add a glass" onClick={()=>onWater(1)}>+</button>
        <div className="ck-bar flex-1"><i style={{width:Math.min(100,water/8*100)+"%"}}/></div>
      </div>
      <p className="text-sm opacity-65 mt-2">{water>=8?"8 glasses done — hydration goal complete.":(8-water)+" more glass"+(8-water>1?"es":"")+" to hit today's hydration goal."}</p>
    </div>
  </div>);
}

// ---------- Weekly analysis reminder ----------
function nextAnalysisInfo(reports){
  if(!reports?.length) return {state:"first",days:null,due:null,last:null};
  const last=new Date(reports[reports.length-1].createdAt);
  const due=new Date(last.getTime()+7*864e5);
  const startOfDay=d=>{const x=new Date(d);x.setHours(0,0,0,0);return x};
  const days=Math.round((startOfDay(due)-startOfDay(new Date()))/864e5);
  return {state:days>0?"upcoming":days===0?"due":"overdue",days,due,last};
}
function reminderText(info){
  if(info.state==="first") return "Take your first skin analysis to start weekly tracking.";
  if(info.state==="upcoming") return `Next analysis due in ${info.days} day${info.days===1?"":"s"} (${info.due.toLocaleDateString("en-IN",{day:"numeric",month:"short"})}).`;
  if(info.state==="due") return "Your weekly skin analysis is due today.";
  return `Weekly analysis overdue by ${Math.abs(info.days)} day${Math.abs(info.days)===1?"":"s"} — a fresh selfie keeps your progress honest.`;
}
// ---------- Live weather / UV (Open-Meteo, free, no key) ----------
function uvLevel(uv){ return uv>=8?["Very High","#c0392b"]:uv>=6?["High","#e67e22"]:uv>=3?["Moderate","#d4a017"]:["Low","#15907f"]; }
function uvAdviceText(uv,uvMax){
  if(uv<1) return "UV is near zero right now (evening/night). Tomorrow's peak UV is "+(uvMax??"-")+" — plan SPF 50 before you step out.";
  const peak=Math.max(uv,uvMax||0);
  if(peak>=8) return "Very high UV: SPF 50, reapply every 2 hours, avoid direct sun 11 AM-4 PM, hat + water.";
  if(peak>=6) return "High UV today: SPF 50, reapply every 3 hours, avoid direct sun 12-4 PM, carry water.";
  if(peak>=3) return "Moderate UV: SPF 30+ is enough, reapply if outdoors long.";
  return "Low UV right now: SPF 30 in the morning still protects against pigmentation.";
}
const WMO={0:"Clear sky",1:"Mostly clear",2:"Partly cloudy",3:"Overcast",45:"Foggy",48:"Foggy",51:"Light drizzle",53:"Drizzle",55:"Drizzle",61:"Light rain",63:"Rain",65:"Heavy rain",71:"Snow",80:"Rain showers",81:"Rain showers",82:"Heavy showers",95:"Thunderstorm",96:"Thunderstorm",99:"Thunderstorm"};
async function fetchLiveWeather(lat,lon,place){
  const url=`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code&hourly=uv_index&forecast_days=1&timezone=auto`;
  const d=await (await fetch(url)).json();
  const hour=new Date(d.current.time).getHours();
  const uvNow=d.hourly?.uv_index?.[hour]??0;
  const uvMax=Math.max(...(d.hourly?.uv_index||[0]));
  return {city:place||"Your location",tempC:Math.round(d.current.temperature_2m),humidity:d.current.relative_humidity_2m,
    uvIndex:Math.round(uvNow*10)/10,uvMax:Math.round(uvMax*10)/10,condition:WMO[d.current.weather_code]||"",
    source:"live",updatedAt:new Date(),advice:uvAdviceText(uvNow,uvMax),lat,lon};
}
async function reversePlace(lat,lon){
  try{
    const d=await (await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`)).json();
    return d.city||d.locality||d.principalSubdivision||"Your location";
  }catch(e){ return "Your location"; }
}
async function weatherForCity(city){
  const g=await (await fetch("https://geocoding-api.open-meteo.com/v1/search?count=1&country=IN&name="+encodeURIComponent(city))).json();
  const hit=g.results&&g.results[0];
  if(!hit) throw new Error("City not found");
  return fetchLiveWeather(hit.latitude,hit.longitude,hit.name);
}
// ---------- Diet skin-impact engine ----------
function skinImpact(d){
  let score=50; const why=[];
  const water=d.waterGlasses??0;
  if(water>=8){score+=14;why.push(["💧","Hydration goal hit — skin stays plump and less flaky."])}
  else if(water>=6){score+=8}else if(water>=4){score+=2}else{score-=10;why.push(["💧","Low water today — expect dull, tight skin tomorrow. Aim 8 glasses."])}
  const sleep=d.sleepHours??7;
  if(sleep>=7.5){score+=14;why.push(["😴","Great sleep — overnight repair is when skin actually rebuilds."])}
  else if(sleep>=6.5){score+=7}else if(sleep>=5.5){score-=4}else{score-=12;why.push(["😴","Under 5.5h sleep raises cortisol — breakouts and dark circles follow."])}
  const stress=d.stress??3;
  if(stress<=2){score+=8}else if(stress===3){score+=2}else if(stress===4){score-=7;why.push(["🧠","High stress spikes oil production — a 10-min walk genuinely helps skin."])}
  else{score-=13;why.push(["🧠","Stress 5/5 — your skin feels it first. Breathe, walk, sleep early tonight."])}
  if(d.oilyFood){score-=9;why.push(["🍟","Oily/fried food today — watch for a pimple in 1-2 days; note it in the trigger diary."])}
  if(d.sugar){score-=8;why.push(["🍬","High sugar glycation dulls glow and feeds acne bacteria."])}
  if(d.dairy){score-=5;why.push(["🥛","Dairy triggers chin/jaw acne in many people — your diary will confirm if you're one."])}
  if(d.junkFood){score-=7;why.push(["🍔","Junk food = salt + refined oil — puffiness and clogged pores tomorrow."])}
  if(d.alcoholSmoking){score-=10;why.push(["🚭","Alcohol/smoking dehydrates skin and slows healing of marks."])}
  const ex=d.exerciseMins??0;
  if(ex>=30){score+=9;why.push(["🏃","30+ min movement boosts circulation — that post-workout glow is real."])}
  else if(ex>=15){score+=5}else if(ex===0){score-=3}
  const scr=d.screenHours??0;
  if(scr>=9){score-=5;why.push(["📱","9h+ screen time usually means late sleep + touching your face."])}
  if(d.mood==="great"||d.mood==="good")score+=3;
  if(d.mood==="low"||d.mood==="stressed")score-=3;
  if((water<5)&&(stress>=4))why.push(["⚠️","Low water + high stress = dullness risk tomorrow. Two glasses now, lights out by 11."]);
  if(d.newPimple)why.push(["🔴","New pimple logged — check yesterday's food/stress in your history to spot the trigger."]);
  score=Math.max(2,Math.min(98,Math.round(score)));
  const verdict=score>=80?"Glow day 🌟":score>=65?"Skin-friendly day":score>=50?"Mixed day — small fixes, big glow":score>=35?"Skin is stressed today":"Damage-control day";
  return {score,verdict,why:why.slice(0,4)};
}
function triggerInsights(logs){
  const out=[]; const withPimple=logs.filter(l=>l.newPimple);
  const factors=[["oilyFood","oily/fried food"],["sugar","high sugar"],["dairy","dairy"],["junkFood","junk food"]];
  for(const [k,label] of factors){
    const hits=withPimple.filter(l=>l[k]).length;
    if(withPimple.length>=2&&hits>=2) out.push(`🔍 Pimples often follow ${label} days: ${hits} of your last ${withPimple.length} breakout logs had it.`);
  }
  const lowSleep=withPimple.filter(l=>(l.sleepHours??7)<6.5).length;
  if(withPimple.length>=2&&lowSleep>=2) out.push(`🔍 ${lowSleep} of ${withPimple.length} breakout days came with under 6.5h sleep — sleep is your trigger.`);
  const highStress=withPimple.filter(l=>(l.stress??3)>=4).length;
  if(withPimple.length>=2&&highStress>=2) out.push(`🔍 Stress 4-5/5 on ${highStress} of ${withPimple.length} breakout days.`);
  if(!out.length) out.push("🔍 Log a few more days (especially pimple days) and GlowTrack will spot your personal acne triggers here.");
  return out.slice(0,3);
}
function MiniBars({data,color="#0f766e",unit=""}){
  const max=Math.max(1,...data.map(d=>d.v));
  return(<div className="flex items-end gap-2 h-24 mt-3">{data.map((d,i)=>(
    <div key={i} className="flex-1 flex flex-col items-center gap-1 min-w-0">
      <span className="text-[11px] font-black">{d.v}{unit}</span>
      <div className="w-full rounded-t-lg transition-all" style={{height:Math.max(6,(d.v/max)*58)+"px",background:color,opacity:.45+.55*(d.v/max)}}/>
      <span className="text-[10px] opacity-60 font-bold">{d.label}</span>
    </div>))}</div>);
}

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
  const [scan, setScan] = useState(null); // {stage,img,progress,status,error}
  const [scanInfo, setScanInfo] = useState(null); // {img,raw,count}
  const scanVideoRef = useRef(null);
  const scanStreamRef = useRef(null);
  const scanFileRef = useRef(null);
  const [diet, setDiet] = useState({ waterGlasses: 6, sleepHours: 7, oilyFood: false, sugar: false, dairy: false, junkFood: false, alcoholSmoking: false, newPimple: false, stress: 3, mood: "good", exerciseMins: 20, screenHours: 5 });
  const [dietSaving, setDietSaving] = useState(false);
  const [weatherState, setWeatherState] = useState("idle"); // idle|locating|live|city|denied|error
  const [dietLogs, setDietLogs] = useState([]);
  const [weather, setWeather] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [products, setProducts] = useState([]);
  const [maxPrice, setMaxPrice] = useState(1200);
  const [concern, setConcern] = useState("acne");
  const [prodCat, setProdCat] = useState("all");
  const [prodSkin, setProdSkin] = useState("all");
  const [prodSort, setProdSort] = useState("asc");
  const [chatLang, setChatLang] = useState("en");
  const [chatInput, setChatInput] = useState("");
  const [messages, setMessages] = useState([{ from: "bot", text: "Namaste! Ask me about pimples, oily skin, sunscreen, dark spots or budget routine. Gujarati ma pan puchhi shako." }]);
  const [admin, setAdmin] = useState(null);
  const [adminSearch, setAdminSearch] = useState("");
  const [adminPlan, setAdminPlan] = useState("All");
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminUpdated, setAdminUpdated] = useState(null);
  const [compare, setCompare] = useState(50);
  const scrollY = useScrollY();
  const [mouse, setMouse] = useState({x:0,y:0});
  const [faq, setFaq] = useState(0);
  const [checkout, setCheckout] = useState(null);
  const [checklist, setChecklist] = useState(null);
  const [ckSaveState, setCkSaveState] = useState("");
  // Checklist single source of truth: ckRef always holds the newest local
  // state; every edit bumps ckSeq. Server responses are only merged when
  // they answer the latest seq, so a slow/stale response can never
  // un-tick a box or drop a water glass (the old race).
  const ckRef = useRef(null);
  const ckSeqRef = useRef(0);
  const ckDirtyRef = useRef(false);
  const ckTimerRef = useRef(null);
  const ckInFlightRef = useRef(false);
  const loadedForRef = useRef(null);
  const isAdmin = user?.role === "admin";

  useEffect(() => { document.documentElement.classList.toggle("dark", dark); }, [dark]);
  useEffect(() => { if(view==="diet" && checklist) setDiet(d=>({...d,waterGlasses:checklist.waterGlasses??d.waterGlasses})); }, [view]);
  useEffect(() => { document.body.style.overflow = menuOpen ? "hidden" : ""; return () => { document.body.style.overflow = ""; }; }, [menuOpen]);

  async function loadAll() {
    if (!localStorage.getItem("glowtrack_token") || user?.role === "admin") return;
    try {
      const [l, r, rt, d, a, ck] = await Promise.all([
        api("/api/skin/latest"), api("/api/skin/reports"), api("/api/skin/routine"),
        api("/api/diet"), api("/api/appointments"),
        api("/api/routine/checklist?date="+localDateStr()).catch(()=>null),
      ]);
      setLatest(l); setReports(r || []); setRoutine(rt); setDietLogs(d || []); setAppointments(a || []);
      const todayLog=(d||[]).find(x=>x.day===localDateStr());
      if(todayLog) setDiet(prev=>({...prev,...todayLog}));
      // Never let a (re)fetch overwrite newer local edits that are still saving.
      if(!ckDirtyRef.current && ckSeqRef.current===0){
        const initial = ck || (()=>{ try{ return JSON.parse(localStorage.getItem("glowtrack_checklist_"+localDateStr())||"null"); }catch(e){ return null; } })();
        if(initial){ ckRef.current=initial; setChecklist(initial); }
      }
    } catch (e) { /* backend may be off; landing still works */ }
  }
  useEffect(() => {
    const uid = user?._id || user?.id || user?.email || null;
    if(!uid){ loadedForRef.current=null; return; }
    if(loadedForRef.current===uid) return; // same user object refresh must not refetch/overwrite
    loadedForRef.current=uid;
    if(user.role !== "admin") api("/api/payments/me").then(d=>{setUser(d.user);localStorage.setItem("glowtrack_user",JSON.stringify(d.user))}).catch(()=>{});
    loadAll(); api("/api/dermatologists").then(setDoctors).catch(() => {}); initWeather(user);
  }, [user]);
  useEffect(() => { api("/api/products").then(setProducts).catch(() => setProducts([])); }, []);
  async function loadAdmin(silent) {
    if (!silent) setAdminLoading(true);
    try { const d = await api("/api/admin/customers"); setAdmin(d); setAdminUpdated(new Date()); }
    catch (e) { if (!silent) fail(e); } finally { setAdminLoading(false); }
  }
  useEffect(() => {
    if (!isAdmin) return;
    if (view !== "admin") setView("admin");
    loadAdmin(true);
    const t = setInterval(() => loadAdmin(true), 10000);
    return () => clearInterval(t);
  }, [isAdmin]);

  function fail(e) { setError(e.message); setTimeout(() => setError(""), 5000); }
  function ok(msg) { setNotice(msg); setTimeout(() => setNotice(""), 4000); }

  // ---- Ingredient label camera scan (OCR in browser, no API key needed) ----
  function stopScanCamera(){ try{ scanStreamRef.current?.getTracks().forEach(t=>t.stop()); }catch{} scanStreamRef.current=null; }
  async function openScanCamera(){
    setScan({stage:"camera",img:"",progress:0,status:"Starting camera…",error:""});
    try{
      if(!navigator.mediaDevices?.getUserMedia) throw new Error("no-camera");
      const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"},width:{ideal:1920}},audio:false});
      scanStreamRef.current=stream;
      setTimeout(()=>{ if(scanVideoRef.current){ scanVideoRef.current.srcObject=stream; scanVideoRef.current.play().catch(()=>{}); } },60);
      setScan(x=>x?{...x,status:""}:x);
    }catch(e){
      setScan({stage:"error",img:"",progress:0,status:"",error:"Camera is not available or permission was denied. You can upload a label photo instead — it scans the same way."});
    }
  }
  function closeScan(){ stopScanCamera(); setScan(null); }
  function captureScanPhoto(){
    const v=scanVideoRef.current; if(!v||!v.videoWidth) return;
    const c=document.createElement("canvas"); c.width=v.videoWidth; c.height=v.videoHeight;
    c.getContext("2d").drawImage(v,0,0);
    stopScanCamera();
    runIngredientOcr(c.toDataURL("image/jpeg",0.92));
  }
  function preprocessForOcr(dataUrl){
    return new Promise((resolve)=>{
      const img=new Image();
      img.onload=()=>{
        const scale=Math.min(1,1800/Math.max(img.width,img.height));
        const w=Math.max(1,Math.round(img.width*scale)), h=Math.max(1,Math.round(img.height*scale));
        const c=document.createElement("canvas"); c.width=w; c.height=h;
        const ctx=c.getContext("2d"); ctx.drawImage(img,0,0,w,h);
        try{
          const d=ctx.getImageData(0,0,w,h), px=d.data;
          for(let i=0;i<px.length;i+=4){
            let g=0.299*px[i]+0.587*px[i+1]+0.114*px[i+2];
            g=Math.max(0,Math.min(255,(g-128)*1.35+128)); // contrast stretch
            px[i]=px[i+1]=px[i+2]=g;
          }
          ctx.putImageData(d,0,0);
        }catch{}
        resolve(c.toDataURL("image/png"));
      };
      img.onerror=()=>resolve(dataUrl);
      img.src=dataUrl;
    });
  }
  function loadTesseract(){
    if(window.Tesseract) return Promise.resolve(window.Tesseract);
    return new Promise((resolve,reject)=>{
      const sc=document.createElement("script");
      sc.src="https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
      sc.onload=()=>window.Tesseract?resolve(window.Tesseract):reject(new Error("OCR engine failed to load"));
      sc.onerror=()=>reject(new Error("OCR engine could not load — check your internet and try again"));
      document.head.appendChild(sc);
    });
  }
  async function runIngredientOcr(dataUrl){
    setScan({stage:"ocr",img:dataUrl,progress:0,status:"Preparing photo…",error:""});
    try{
      const [Tesseract,prepared]=await Promise.all([loadTesseract(),preprocessForOcr(dataUrl)]);
      setScan(x=>x?{...x,status:"Scanning ingredients…"}:x);
      const {data}=await Tesseract.recognize(prepared,"eng",{logger:(m)=>{
        if(m.status==="recognizing text") setScan(x=>x?{...x,progress:Math.round((m.progress||0)*100)}:x);
      }});
      const raw=(data?.text||"").trim();
      const {productName,ingredients,ingredientsText}=extractIngredients(raw);
      if(ingredients.length<2){
        setScan({stage:"error",img:dataUrl,progress:0,status:"",error:"Could not read ingredients from this photo. Tips: good light, hold the phone close and flat over the ingredient list, avoid glare — or upload a clearer photo. You can also paste the list manually."});
        return;
      }
      const next={productName:productName||ing.productName,ingredientsText};
      setIng(next);
      setScanInfo({img:dataUrl,raw,count:ingredients.length});
      closeScan();
      ok("📷 Scanned "+ingredients.length+" ingredients — checking safety…");
      try{ setIngResult(await api("/api/ingredients/check",{method:"POST",body:next})); }
      catch(e){ fail(e); }
    }catch(e){
      setScan({stage:"error",img:dataUrl,progress:0,status:"",error:e.message||"Scanning failed. Try uploading the photo again, or paste the ingredients manually."});
    }
  }
  function onScanFile(e){
    const f=e.target.files?.[0]; e.target.value="";
    if(!f) return;
    const r=new FileReader();
    r.onload=()=>runIngredientOcr(String(r.result));
    r.readAsDataURL(f);
  }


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
      setUser(data.user); setView(data.user.role === "admin" ? "admin" : "dashboard"); ok("Welcome, " + data.user.name);
    } catch (err) { fail(err); } finally { setAuthLoading(false); }
  }
  function logout() {
    localStorage.removeItem("glowtrack_token"); localStorage.removeItem("glowtrack_user");
    setUser(null); setAdmin(null); setView("home"); setMenuOpen(false); ckRef.current=null; ckSeqRef.current=0; ckDirtyRef.current=false; setChecklist(null); loadedForRef.current=null;
  }
  function needLogin(next) {
    if (!user) { setView("login"); setMenuOpen(false); window.scrollTo({top:0}); ok("Please login first to use this feature."); return false; }
    if (isAdmin) { setView("admin"); setMenuOpen(false); window.scrollTo({top:0}); return false; }
    setView(next); setMenuOpen(false); window.scrollTo({top:0}); return true;
  }
  function go(v){ if(isAdmin) v="admin"; else if(user&&(v==="login"||v==="signup")) v="dashboard"; setView(v); setMenuOpen(false); window.scrollTo({top:0,behavior:"smooth"}); }
  function applyPlanUser(u){ setUser(u); localStorage.setItem("glowtrack_user",JSON.stringify(u)); }
  async function startPlan(plan,billing="monthly"){
    if(!user){ setView("login"); window.scrollTo({top:0}); ok("Please login first, then choose your plan."); return; }
    if(plan==="Free"){
      try{ const d=await api("/api/payments/demo-activate",{method:"POST",body:{plan:"Free",billing,method:"Free"}}); applyPlanUser(d.user); go("dashboard"); ok("Free plan active. Welcome to GlowTrack AI!"); }
      catch(e){ // Razorpay-configured servers reject demo endpoint; Free needs no payment
        go("dashboard"); ok("Free plan active. Welcome to GlowTrack AI!"); }
      return;
    }
    try{
      const d=await api("/api/payments/create-order",{method:"POST",body:{plan,billing}});
      if(d.mode==="razorpay"){
        await new Promise((res,rej)=>{ if(window.Razorpay) return res(); const sc=document.createElement("script"); sc.src="https://checkout.razorpay.com/v1/checkout.js"; sc.onload=res; sc.onerror=rej; document.body.appendChild(sc); });
        const rzp=new window.Razorpay({key:d.keyId,amount:d.order.amount,currency:d.order.currency,name:"GlowTrack AI",description:plan+" plan ("+billing+")",order_id:d.order.id,
          prefill:{name:user.name,email:user.email},theme:{color:"#0b4f4a"},
          handler:async(resp)=>{ try{ const v=await api("/api/payments/verify",{method:"POST",body:resp}); applyPlanUser(v.user); go("dashboard"); ok("🎉 "+plan+" plan activated! Payment "+v.paymentId); }catch(e){ fail(e); } },
          modal:{ondismiss:()=>ok("Payment cancelled. Your plan was not changed.")}});
        rzp.on("payment.failed",()=>fail(new Error("Payment failed. Please try again.")));
        rzp.open();
      } else {
        setCheckout({plan,billing,amount:d.amount,orderId:d.order.id,stage:"contact",method:"UPI",mobile:"",email:user.email||"",upi:"success@razorpay",card:"4111 1111 1111 1111",expiry:"12/28",cvv:"123",cardName:user.name||"",bank:"",wallet:"PhonePe",emi:"No-cost EMI · 3 months",payLater:"LazyPay",error:"",paymentId:""});
      }
    }catch(e){ fail(e); }
  }
  async function payDemo(){
    if(!checkout) return;
    const method = checkout.method;
    const failTest = (method==="UPI" && checkout.upi.trim().toLowerCase().startsWith("failure@")) ||
      (method==="Cards" && checkout.card.replace(/\D/g,"").endsWith("0000"));
    setCheckout(c=>({...c,stage:"processing",error:""}));
    const started=Date.now();
    try{
      await new Promise(r=>setTimeout(r,1800));
      if(failTest){ setCheckout(c=>({...c,stage:"failed",error:"Payment failed. Your bank declined the test payment. Please try again."})); return; }
      const d=await api("/api/payments/demo-activate",{method:"POST",body:{plan:checkout.plan,billing:checkout.billing,method:method==="Cards"?"Card":method,orderId:checkout.orderId}});
      await new Promise(r=>setTimeout(r,Math.max(0,400-(Date.now()-started))));
      applyPlanUser(d.user);
      setCheckout(c=>({...c,stage:"success",paymentId:d.paymentId}));
    }catch(e){ setCheckout(c=>({...c,stage:"failed",error:e.message})); }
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
      const rt = await api("/api/skin/routine", { method: "POST", body: { budget, skinType, concern } });
      setRoutine(rt); ok(rt.withinBudget ? "Routine ready within budget" : "Routine ready (slightly above budget)");
    } catch (e) { fail(e); }
  }

  const ckSteps = checklistSteps(routine);
  function ckBase(){
    const cur = ckRef.current;
    return cur && cur.date===localDateStr() ? cur
      : {date:localDateStr(),checked:[],waterGlasses:0,streak:routine?.streak||0,completed:false};
  }
  // Optimistic, instant UI from the ref (latest state, never a stale render
  // closure); network save is debounced + serialized latest-wins below.
  function updateChecklist(mutator){
    const next = mutator(ckBase());
    next.completed = ckSteps.length>0 && next.checked.length>=ckSteps.length;
    ckRef.current = next;
    ckSeqRef.current = Math.max(ckSeqRef.current + 1, Date.now());
    ckDirtyRef.current = true;
    setChecklist(next);
    setCkSaveState("saving");
    try{ localStorage.setItem("glowtrack_checklist_"+next.date, JSON.stringify(next)); }catch(e){}
    clearTimeout(ckTimerRef.current);
    ckTimerRef.current = setTimeout(flushChecklist, 400);
  }
  async function flushChecklist(){
    if(ckInFlightRef.current) return; // one save at a time; newest state re-sent after
    const snapshot = ckRef.current;
    if(!snapshot || !ckDirtyRef.current) return;
    const seq = ckSeqRef.current;
    ckInFlightRef.current = true;
    try{
      const saved = await api("/api/routine/checklist",{method:"PUT",body:{date:snapshot.date,checked:snapshot.checked,waterGlasses:snapshot.waterGlasses,totalSteps:ckSteps.length,seq}});
      if(seq===ckSeqRef.current){
        // Response answers the latest edit: merge only server-owned fields
        // (streak/completed). checked/waterGlasses stay exactly as tapped.
        ckDirtyRef.current = false;
        const merged = {...ckRef.current, streak:saved.streak, completed:saved.completed};
        ckRef.current = merged; setChecklist(merged); setCkSaveState("saved");
        if(saved.streak!==undefined) setRoutine(r=>r?{...r,streak:saved.streak}:r);
        setTimeout(()=>setCkSaveState(s=>s==="saved"?"":s), 2000);
      }
      // else: user edited again while saving -> ignore this stale response
      // completely; the finally-block re-sends the newest state.
    }catch(e){
      if(seq===ckSeqRef.current){ ckDirtyRef.current=false; setCkSaveState("saved"); /* local copy kept */ }
    }finally{
      ckInFlightRef.current = false;
      if(ckDirtyRef.current) flushChecklist();
    }
  }
  function toggleStep(id){
    const wasComplete = ckBase().checked.length>=ckSteps.length && ckSteps.length>0;
    updateChecklist(b=>({...b, checked:b.checked.includes(id)?b.checked.filter(x=>x!==id):[...b.checked,id]}));
    if(!wasComplete && ckRef.current.checked.length>=ckSteps.length && ckSteps.length>0)
      ok("All steps done — streak protected. Glow secured. 🔥");
  }
  function setWater(delta){
    let reachedGoal=false;
    updateChecklist(b=>{ const w=Math.max(0,Math.min(12,(b.waterGlasses||0)+delta));
      reachedGoal = w===8 && b.waterGlasses!==8; return {...b, waterGlasses:w}; });
    if(reachedGoal) ok("8 glasses done — hydration goal complete. 💧");
  }

  // ----- Live weather / UV -----
  function cacheWeather(w){ try{localStorage.setItem("glowtrack_weather",JSON.stringify({...w,at:Date.now()}))}catch(e){} }
  function cachedWeather(){
    try{ const c=JSON.parse(localStorage.getItem("glowtrack_weather")||"null");
      if(c && Date.now()-c.at<15*60e3) return {...c,updatedAt:new Date(c.updatedAt)}; }catch(e){}
    return null;
  }
  async function weatherByCity(city){
    try{ const w=await weatherForCity(city||"Ahmedabad"); setWeather(w); setWeatherState("city"); cacheWeather(w); }
    catch(e){ try{ const w=await api("/api/weather?city="+encodeURIComponent(city||"Ahmedabad")); setWeather({...w,updatedAt:new Date()}); setWeatherState("city"); }catch(e2){ setWeatherState("error"); } }
  }
  function useLiveLocation(){
    if(!navigator.geolocation){ setWeatherState("denied"); weatherByCity(user?.city); return; }
    setWeatherState("locating");
    navigator.geolocation.getCurrentPosition(async pos=>{
      try{
        const {latitude,longitude}=pos.coords;
        const place=await reversePlace(latitude,longitude);
        const w=await fetchLiveWeather(latitude,longitude,place);
        setWeather(w); setWeatherState("live"); cacheWeather(w); ok("📍 Live weather for "+place);
      }catch(e){ setWeatherState("error"); weatherByCity(user?.city); }
    },()=>{ setWeatherState("denied"); ok("Location permission denied — showing your signup city weather."); weatherByCity(user?.city); },
    {timeout:10000,maximumAge:15*60e3});
  }
  async function initWeather(u){
    const c=cachedWeather();
    if(c){ setWeather(c); setWeatherState(c.source==="live"?"live":"city"); return; }
    // Auto-use live location only if permission was already granted (no surprise prompt)
    try{
      const perm=await navigator.permissions?.query({name:"geolocation"});
      if(perm?.state==="granted"){ useLiveLocation(); return; }
    }catch(e){}
    weatherByCity(u?.city||"Ahmedabad");
  }
  // ----- Weekly analysis reminder -----
  const analysisInfo=nextAnalysisInfo(reports);
  const reminderSnoozed=user?.reminderSnoozedUntil && new Date(user.reminderSnoozedUntil)>new Date();
  const reminderOn=user?.reminderEnabled!==false && !reminderSnoozed;
  const reminderDue=reminderOn && user && !isAdmin && (analysisInfo.state!=="upcoming");
  useEffect(()=>{
    if(!reminderDue || typeof Notification==="undefined" || Notification.permission!=="granted") return;
    const key="glowtrack_reminded_"+localDateStr();
    if(localStorage.getItem(key)) return;
    try{ new Notification("GlowTrack AI — weekly analysis",{body:reminderText(analysisInfo)}); localStorage.setItem(key,"1"); }catch(e){}
  },[reminderDue,reports.length]);
  async function saveReminderPrefs(patch){
    const next={...user,...patch}; setUser(next); localStorage.setItem("glowtrack_user",JSON.stringify(next));
    try{ await api("/api/auth/me",{method:"PATCH",body:patch}); }catch(e){ /* local pref kept */ }
  }
  async function enableNotifications(){
    if(typeof Notification==="undefined"){ ok("This browser does not support notifications."); return; }
    const perm=await Notification.requestPermission();
    if(perm==="granted"){ saveReminderPrefs({reminderEnabled:true}); ok("🔔 Weekly analysis reminders on."); }
    else ok("Notifications blocked — the in-app reminder banner will still show.");
  }
  function snoozeReminder(){
    const until=new Date(Date.now()+864e5).toISOString();
    saveReminderPrefs({reminderSnoozedUntil:until}); ok("Reminder snoozed for 1 day.");
  }
  // ----- Diet save (water synced with checklist) -----
  async function saveDiet(){
    setDietSaving(true);
    try{
      const impact=skinImpact(diet);
      const saved=await api("/api/diet",{method:"POST",body:{...diet,day:localDateStr(),impactScore:impact.score}});
      setDietLogs(prev=>[saved,...prev.filter(x=>x.day!==saved.day&&x._id!==saved._id)]);
      // keep checklist water in sync with diet water
      const ckWater=ckBase().waterGlasses||0;
      if(diet.waterGlasses!==ckWater) updateChecklist(b=>({...b,waterGlasses:Math.max(0,Math.min(12,diet.waterGlasses))}));
      ok(`Saved. Today's Skin Impact Score: ${impact.score}/100 — ${impact.verdict}`);
    }catch(e){ fail(e); } finally{ setDietSaving(false); }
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
      <header className="site-header">
        <div className="header-inner">
          <button className="logo" onClick={()=>go("home")} aria-label="GlowTrack AI home"><LogoMark size={44}/><span className="logo-text"><b>GlowTrack <span className="logo-ai">AI</span></b><small>SKIN INTELLIGENCE</small></span></button>
          <div className="header-actions">
            <button className="icon-action" aria-label={dark?"Switch to light mode":"Switch to dark mode"} onClick={() => setDark(!dark)}>{dark ? "☀️" : "🌙"}</button>
            {user ? <><span className="hidden sm:inline text-sm font-semibold">{user.name}{isAdmin?" · Admin":""}</span>
              {isAdmin
                ? <button className="btn header-signup" onClick={logout}>⏻ Logout</button>
                : <button aria-label="Open menu" aria-expanded={menuOpen} className="icon-action hamburger" onClick={() => setMenuOpen(true)}>
                    <span/><span/><span/>
                  </button>}</>
              : <button className="btn header-signup" onClick={() => go("signup")}>Sign up</button>}
          </div>
        </div>
      </header>

      {user && !isAdmin && menuOpen && (
        <div className="drawer-root">
          <div className="drawer-backdrop" onClick={() => setMenuOpen(false)} />
          <aside className="drawer-panel" aria-label="All features menu">
            <div className="drawer-head">
              <div className="flex items-center gap-3 min-w-0"><LogoMark size={40}/><div className="min-w-0"><div className="font-black text-lg text-[#17332f] truncate">{user.name}</div><div className="text-xs text-slate-500 truncate">{user.email}</div><span className="plan-badge">{user.plan||"Free"} plan</span></div></div>
              <button aria-label="Close menu" className="icon-action" onClick={() => setMenuOpen(false)}>✕</button>
            </div>
            <nav className="drawer-nav">
              {VIEWS.filter(([k]) => k !== "admin" || user.role === "admin").map(([key, label]) => (
                <button key={key} onClick={() => go(key)} className={`drawer-item ${view === key ? "drawer-item-active" : ""}`}>{label}</button>
              ))}
            </nav>
            <div className="drawer-foot">
              <button onClick={logout} className="drawer-logout">⏻ Logout</button>
            </div>
          </aside>
        </div>
      )}
      {authLoading && (
        <div className="fixed inset-0 z-[70] grid place-items-center" style={{background:"linear-gradient(160deg,rgba(6,43,40,.96),rgba(11,79,74,.94))"}}>
          <div className="text-center text-white px-6">
            <div className="relative mx-auto w-28 h-28 grid place-items-center">
              <div className="absolute inset-0 rounded-full border-4 border-white/15 border-t-[#e7c65a] spin-slow" style={{animationDuration:"1.1s"}}/>
              <div className="floaty"><LogoMark size={62}/></div>
            </div>
            <div className="serif text-3xl font-black mt-6">Preparing your glow…</div>
            <p className="opacity-75 mt-2 text-sm">Loading your account, score and routine</p>
            <div className="flex gap-2 justify-center mt-5">{[0,1,2].map(i=>(<span key={i} className="w-2.5 h-2.5 rounded-full bg-[#e7c65a] meshdot" style={{position:"static",animationDelay:(i*0.2)+"s"}}/>))}</div>
          </div>
        </div>
      )}
      {error && <div className="max-w-6xl mx-auto px-4 mt-4"><div className="bg-red-100 text-red-800 rounded-xl px-4 py-3 font-medium">{error} — is the backend running on port 5000?</div></div>}
      {notice && <div className="max-w-6xl mx-auto px-4 mt-4"><div className="bg-teal-100 text-teal-900 rounded-xl px-4 py-3 font-medium">{notice}</div></div>}
      {reminderDue && view!=="analyze" && (
        <div className="max-w-6xl mx-auto px-4 mt-4"><div className="reminder-banner">
          <span className="text-2xl">📸</span>
          <div className="reminder-text"><b>Weekly skin analysis {analysisInfo.state==="first"?"":analysisInfo.state==="due"?"due today":"overdue"}</b>
            <div className="text-sm opacity-85">{reminderText(analysisInfo)}</div></div>
          <div className="reminder-actions"><button className="btn btn-gold" onClick={()=>needLogin("analyze")}>Analyse now</button>
          <button className="pill" onClick={snoozeReminder}>Snooze 1 day</button></div>
        </div></div>
      )}


      <main className="max-w-6xl mx-auto px-4 py-8 relative" style={user&&!isAdmin?{paddingBottom:160}:undefined}>
        {view === "home" && !isAdmin && (
          <div>
            <section className="hero-grid" onMouseMove={(e)=>{const r=e.currentTarget.getBoundingClientRect();setMouse({x:(e.clientX-r.left)/r.width-.5,y:(e.clientY-r.top)/r.height-.5})}}>
              <div>
                <span className="eyebrow-pill">✦ AI Skin Health Platform</span>
                <h1 className="hero-h1">Know Your Skin.<br/><span className="gold-i">Track Your Glow.</span></h1>
                <p className="lead">One selfie is all it takes. GlowTrack AI reads your skin zone by zone, builds a routine around your budget, checks every ingredient you put on your face — and proves, week after week, that it is actually working.</p>
                <div className="flex flex-wrap gap-3 mt-7">
                  <button className="btn btn-gold !px-7 !py-3.5" onClick={()=>needLogin("analyze")}>📷 Analyze my skin — free</button>
                  <button className="btn-ghost !px-7 !py-3.5" onClick={()=>needLogin("dashboard")}>▦ See live dashboard</button>
                </div>
                <div className="hero-proof">
                  <div><b><Counter to={48200}/>+</b><span>SKIN ANALYSES DONE</span></div>
                  <div><b><Counter to={32}/>%</b><span>AVG. ACNE REDUCTION*</span></div>
                  <div><b>4.8<small>/5</small></b><span>FROM 6,140 REVIEWS</span></div>
                </div>
                <p className="text-xs opacity-55 mt-3">*Self-reported improvement after 4 weeks of following a GlowTrack routine, demo cohort.</p>
              </div>
              <div className="hero-visual">
                <div className="hero-img" style={{transform:`translateY(${Math.min(scrollY,600)*-0.03}px) rotateY(${mouse.x*5}deg)`}}>
                  <img src={heroImg} alt="Illustration of a young Indian woman with radiant skin surrounded by teal droplets and gold orbital rings"/>
                </div>
                <div className="float-card fc-score" style={{transform:`translate(${mouse.x*-10}px,${mouse.y*-8+Math.min(scrollY,600)*-0.05}px)`}}>
                  <ScoreRing value={82} size={74}/>
                  <div><b className="serif text-lg">Skin Health Score</b><br/><span className="pill-good">📈 +6 this week</span></div>
                </div>
                <div className="float-card fc-uv" style={{transform:`translate(${mouse.x*8}px,${mouse.y*8}px)`}}>
                  <span className="feat-ic !m-0" style={{width:46,height:46}}>☀️</span>
                  <div><b>UV Index 8 · Ahmedabad</b><br/><span className="text-sm opacity-65">High today — SPF 50 before 11 am</span></div>
                </div>
              </div>
            </section>

            <div className="marquee-wrap"><div className="marquee">
              {[0,1].map(k=><div key={k} className="flex gap-12 pr-12">{["AI Skin Score","Face-Zone Report","Budget Routine","Ingredient Safety","Gujarati Assistant","Progress Tracking","Dermatologist Connect","Streaks & Reminders"].map(t=><span key={t} className="marquee-item">✦ {t}</span>)}</div>)}
            </div></div>

            <section className="block">
              <div className="sec-head"><span className="eyebrow-pill">▦ Everything your skin needs</span>
                <h2 className="sec-h2">Twelve modules. <span className="gold-i">One glow.</span></h2>
                <p className="lead mx-auto">Not just a selfie filter — a full skin-health system, from AI analysis to a dermatologist's door.</p></div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-10">
                {[["🔍","AI Skin Analysis","Selfie in, full report out — skin type, acne, oiliness, dark spots, pores and hydration, scored out of 100.","analyze"],
                  ["🙂","Face-Zone Analysis","Forehead, T-zone, cheeks and chin scored separately, because combination skin needs zone-wise care.","dashboard"],
                  ["📈","Progress Tracker","Weekly check-ins, an 8-week score graph and a before/after slider that shows the honest truth.","progress"],
                  ["🌿","Routine Generator","Morning and night routines for your skin type and budget — under ₹300, ₹500 or ₹1,000 a month.","routine"],
                  ["🧪","Ingredient Checker","Scan or paste any label. We flag what's safe for your skin and warn about conflicts like retinol + vitamin C.","ingredients"],
                  ["🍎","Diet & Lifestyle","Water, sleep, junk food and stress logging — with AI that connects your habits to your breakouts.","diet"],
                  ["☀️","Weather & UV Advice","Ahmedabad heat or Mumbai humidity, your routine adapts to today's UV index and weather.","weather"],
                  ["💬","ગુજરાતી AI Assistant","“Pimple mate shu karvu?” Ask in English or Gujarati — answers tuned to your own skin report.","chat"],
                  ["📄","Dermatologist Connect","Verified doctors in Ahmedabad, Gandhinagar and Mumbai, with your report ready before you walk in.","doctors"],
                  ["🔥","Streaks & Reminders","Gentle nudges and a streak calendar that makes consistency feel like a game you're winning.","routine"],
                  ["▦","Admin Dashboard","Clinics and brands see users, cities and common skin problems at a glance.","admin"],
                  ["🛡️","Honest by Design","Cosmetic guidance, never fake diagnosis. Severe concerns are always routed to a human expert.","doctors"]]
                  .map(([ic,t,d,go],i)=>(<Reveal key={t} delay={(i%3)*80}><button className="card feat text-left w-full h-full" onClick={()=>needLogin(go)}>
                    <span className="feat-ic">{ic}</span><h3 className="serif text-xl font-bold">{t}</h3><p>{d}</p><span className="feat-go">Open →</span></button></Reveal>))}
              </div>
            </section>

            <section className="block grid lg:grid-cols-2 gap-11 items-center">
              <div>
                <span className="eyebrow-pill">✦ How it works</span>
                <h2 className="sec-h2 !text-left mt-4">From selfie to <span className="gold-i">visible change</span> in three steps</h2>
                <p className="lead mt-3">No clinic visit, no guesswork, no 10-step routine you will quit by Friday. GlowTrack keeps it honest and keeps it simple.</p>
                <div className="grid gap-4 mt-7">
                  {[["01","Snap a selfie","Upload or capture a bare-face photo in daylight. Our AI maps forehead, T-zone, cheeks and chin separately — because your nose and your cheeks live very different lives."],
                    ["02","Get your score & routine","A Skin Health Score out of 100, what is helping, what is hurting, and a morning/night routine built for your skin type and your budget — under ₹300, ₹500 or ₹1,000 a month."],
                    ["03","Track the glow","Weekly check-ins, streaks, diet and sleep correlation, and a before/after slider that shows the truth. Drag it yourself, right here →"]]
                    .map(([n,t,d],i)=>(<Reveal key={n} delay={i*90}><div className="card step"><div className="step-num">{n}</div><h3 className="serif text-xl font-bold">{t}</h3><p className="opacity-70 mt-1">{d}</p></div></Reveal>))}
                </div>
              </div>
              <div>
                <BeforeAfter/>
                <div className="card mt-5 flex gap-4 items-center">
                  <span className="feat-ic !m-0 flex-none">🔥</span>
                  <div><b>Priya from Gandhinagar</b> kept a 26-day streak and cut her acne score by 38% in 8 weeks.
                  <div className="text-sm opacity-60">Combination skin · Routine budget ₹500/month</div></div>
                </div>
              </div>
            </section>

            <section className="block grid lg:grid-cols-2 gap-11 items-center">
              <Reveal><div className="rounded-[28px] overflow-hidden shadow-2xl border border-white/50">
                <img src={serumImg} alt="Illustration of teal glass serum bottles with gold caps on a stone pedestal with green leaves" className="w-full object-cover" style={{aspectRatio:"4/3.4"}}/></div></Reveal>
              <div>
                <span className="eyebrow-pill">🧪 Ingredient intelligence</span>
                <h2 className="sec-h2 !text-left mt-4">Your shelf, <span className="gold-i">audited.</span></h2>
                <p className="lead mt-3">Paste any product's ingredient list. GlowTrack flags what is safe for <em>your</em> skin type, what to be careful with, and dangerous combinations — like retinol and vitamin C on the same night.</p>
                <div className="flex flex-wrap gap-2.5 my-6">
                  <span className="pill-good">✓ Niacinamide · Safe</span><span className="pill-good">✓ Ceramide NP · Safe</span>
                  <span className="pill-warn">🧪 Retinol · Night only</span><span className="pill-bad">✕ Alcohol Denat · Avoid</span>
                </div>
                <button className="btn !px-7 !py-3.5" onClick={()=>needLogin("ingredients")}>Check my products →</button>
              </div>
            </section>

            <section className="block">
              <div className="sec-head"><span className="eyebrow-pill">★ Loved across India</span>
                <h2 className="sec-h2">Real routines. <span className="gold-i">Real results.</span></h2></div>
              <Testimonials/>
            </section>

            <section className="block">
              <div className="sec-head"><span className="eyebrow-pill">✦ Pricing</span>
                <h2 className="sec-h2">Start free. <span className="gold-i">Upgrade when you glow.</span></h2></div>
              <Pricing currentPlan={user?.plan} onStart={startPlan}/>
            </section>

            <section className="block max-w-3xl mx-auto">
              <div className="sec-head"><span className="eyebrow-pill">💬 Questions</span>
                <h2 className="sec-h2">Before you <span className="gold-i">ask your skin</span></h2></div>
              <div className="space-y-3 mt-9">
                {[["Is GlowTrack AI a medical diagnosis tool?","No — and we say so proudly. GlowTrack gives cosmetic guidance: skin type, oiliness, hydration and routine suggestions. For severe acne, changing moles, rashes or anything painful, the app routes you to a verified dermatologist."],
                  ["How accurate is the selfie analysis?","Best with a bare face in daylight, no filters, camera at arm's length. Zone-wise scoring (forehead, T-zone, cheeks, chin) makes results far more useful than one generic number, and weekly check-ins smooth out one-off bad-light days."],
                  ["Can it really build a routine under ₹300 a month?","Yes. The routine generator filters by your monthly budget — under ₹300, ₹500 or ₹1,000 — and explains why each product is there, so you can swap brands without breaking the logic."],
                  ["Does the assistant really speak Gujarati?","Yes. Toggle English / ગુજરાતી in the assistant and ask naturally — “pimple mate shu karvu?” works. Answers use your latest skin report, not generic internet advice."],
                  ["Why track diet and sleep for skin?","Because your skin keeps receipts. GlowTrack found users' scores rose 2.1× faster in weeks with 7+ hours of sleep. Logging habits turns “why did I break out?” into a visible pattern."]]
                  .map(([q,a],i)=>(<div key={q} className="card !p-0 overflow-hidden">
                    <button className="w-full text-left px-5 py-4 font-extrabold flex justify-between gap-4" onClick={()=>setFaq(faq===i?-1:i)}>{q}<span className="text-[#c2913b]">{faq===i?"−":"+"}</span></button>
                    {faq===i&&<p className="px-5 pb-5 opacity-75 bubble-in">{a}</p>}</div>))}
              </div>
              <div className="card mt-9 text-center !p-10" style={{background:"linear-gradient(150deg,rgba(14,122,107,.16),rgba(227,182,92,.22))"}}>
                <h3 className="serif text-3xl font-bold">Your best skin is 30 seconds away.</h3>
                <p className="opacity-70 mt-3 max-w-md mx-auto">Join 48,000+ people tracking their glow with GlowTrack AI. First analysis is free — no card, no clinic queue.</p>
                <button className="btn btn-gold !px-7 !py-3.5 mt-6" onClick={()=>needLogin("analyze")}>Start my free analysis</button>
              </div>
            </section>
          </div>
        )}


        {(view === "login" || view === "signup") && !user && (
          <div className="max-w-md mx-auto pt-4 md:pt-10">
            <div className="text-center mb-6">
              <img src={authImg} alt="" className="w-full h-40 object-cover rounded-[24px] shadow-lg"/><div className="flex justify-center -mt-8 relative z-10"><LogoMark size={64}/></div>
              <h2 className="serif text-4xl font-black mt-2">{view === "signup" ? "Create your account" : "Welcome back"}</h2>
              <p className="opacity-65 mt-2">{view === "signup" ? "Start tracking your glow in one minute." : "Login to see your score, routine and progress."}</p>
            </div>
            <div className="card !p-7">
              <div className="toggle-row w-full mb-5"><button type="button" className={view==="login"?"on flex-1":"flex-1"} onClick={()=>go("login")}>Log in</button><button type="button" className={view==="signup"?"on flex-1":"flex-1"} onClick={()=>go("signup")}>Sign up</button></div>
              <form onSubmit={submitAuth} className="space-y-3">
                {view === "signup" && <input className="input" placeholder="Full name" value={authForm.name} onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })} required />}
                <input className="input" type="email" placeholder="Email" value={authForm.email} onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })} required />
                <div className="relative">
                  <input className="input !pr-12" type={showPw ? "text" : "password"} placeholder="Password" value={authForm.password} onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })} required />
                  <button type="button" aria-label={showPw ? "Hide password" : "Show password"} onClick={() => setShowPw(!showPw)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 grid place-items-center rounded-full hover:bg-teal-700/10 text-lg">{showPw ? "🙈" : "👁️"}</button>
                </div>
                {view === "signup" && <CitySearch value={authForm.city} onChange={(city) => setAuthForm(f => ({ ...f, city }))} />}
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

        {view === "dashboard" && user && !isAdmin && (
          <div className="space-y-6">
            <h2 className="text-3xl font-extrabold">Namaste, {user?.name} 👋 <span className="plan-badge align-middle">{user?.plan||"Free"} plan{user?.planExpiresAt?" · till "+new Date(user.planExpiresAt).toLocaleDateString("en-IN"):""}</span></h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="card flex items-center gap-4 tilt" {...tiltProps()}><ScoreRing value={latest?.skinScore ?? 0} size={104}/><div><div className="text-sm font-bold opacity-60">SKIN SCORE</div><div className="font-black text-lg">{latest?.skinType || "Run analysis"}</div></div></div>
              <div className="card"><div className="text-sm text-slate-500">Reports</div><div className="text-4xl font-extrabold">{reports.length}</div><div className="text-sm">weekly tracking</div></div>
              <div className="card"><div className="text-sm text-slate-500">Routine Streak</div><div className="text-4xl font-extrabold">🔥 {checklist?.streak ?? routine?.streak ?? 0}</div><div className="text-sm">days</div></div>
              <div className="card"><div className="text-sm text-slate-500">Weather {weatherState==="live"&&<span className="live-badge">● LIVE</span>}</div>
                <div className="text-2xl font-extrabold">{weather ? `${weather.tempC}°C · UV ${weather.uvIndex}` : weatherState==="locating"?"Locating…":"—"}</div>
                <div className="text-sm">{weather?.city}{weather?` · UV ${uvLevel(weather.uvIndex)[0]}`:""}</div>
                <button className="pill mt-2" onClick={useLiveLocation}>📍 Use my live location</button></div>
            </div>

            <div className="card reminder-card">
              <div className="flex flex-wrap items-center gap-4">
                <div className="text-4xl">🗓️</div>
                <div className="reminder-text">
                  <h3 className="font-extrabold text-lg">Weekly analysis reminder</h3>
                  <p className="text-sm opacity-80">{reminderText(analysisInfo)}{analysisInfo.last?` Last analysis: ${analysisInfo.last.toLocaleDateString("en-IN",{day:"numeric",month:"short"})}.`:""}</p>
                  <p className="text-xs opacity-60 mt-1">{user?.reminderEnabled===false?"Reminders are off.":reminderSnoozed?"Snoozed until tomorrow.":"Reminders on — we'll nudge you every week."}</p>
                </div>
                <div className="reminder-actions">
                  <button className="btn btn-gold" onClick={()=>setView("analyze")}>Analyse now</button>
                  {typeof Notification!=="undefined" && Notification.permission!=="granted" && <button className="btn-ghost" onClick={enableNotifications}>🔔 Enable notifications</button>}
                  {reminderDue && <button className="btn-ghost" onClick={snoozeReminder}>Snooze 1 day</button>}
                  <button className="btn-ghost" onClick={()=>saveReminderPrefs({reminderEnabled:user?.reminderEnabled===false})}>{user?.reminderEnabled===false?"Turn reminders on":"Turn off"}</button>
                </div>
              </div>
            </div>
            {latest && <div className="card"><h3 className="font-bold text-lg mb-3">Latest report {latest.source === "sample" && <span className="text-xs bg-amber-100 text-amber-800 px-2 py-1 rounded-full">sample mode</span>}</h3>
              <div className="grid sm:grid-cols-2 gap-4">
                <Bar label="Acne" value={latest.acne} color="bg-rose-500" /><Bar label="Dark spots" value={latest.darkSpots} color="bg-amber-500" />
                <Bar label="Oiliness" value={latest.oiliness} color="bg-amber-500" /><Bar label="Hydration" value={latest.hydration} />
              </div><p className="mt-3 text-slate-600 dark:text-slate-300">{latest.summary}</p></div>}
            <div className="flex flex-wrap gap-3">
              <button className="btn" onClick={() => setView("analyze")}>New analysis</button>
              <button className="btn-ghost" onClick={() => setView("routine")}>Open today's checklist</button>
              <button className="btn-ghost" onClick={() => window.print()}>Download report (print / PDF)</button>
            </div>
          </div>
        )}

        {view === "analyze" && user && !isAdmin && (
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

        {view === "progress" && user && !isAdmin && (
          <div className="space-y-6">
            <h2 className="text-3xl font-extrabold">Progress Tracker</h2>
            <div className="card reminder-card"><div className="flex flex-wrap items-center gap-4">
              <div className="text-4xl">🗓️</div>
              <div className="reminder-text"><h3 className="font-extrabold text-lg">Weekly schedule</h3>
              <p className="text-sm opacity-80">{reminderText(analysisInfo)}</p>
              <p className="text-xs opacity-60 mt-1">Same light, same angle, every 7 days — that's how before/after stays honest.{analysisInfo.due?` Next due: ${analysisInfo.due.toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long"})}.`:""}</p></div>
              <div className="reminder-actions"><button className="btn btn-gold" onClick={()=>setView("analyze")}>Analyse now</button>
              {typeof Notification!=="undefined" && Notification.permission!=="granted" && <button className="btn-ghost" onClick={enableNotifications}>🔔 Enable notifications</button>}</div>
            </div></div>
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

        {view === "routine" && user && !isAdmin && (
          <div className="space-y-6">
            <h2 className="text-3xl font-extrabold">Daily Skincare Routine</h2>
            <ChecklistCard steps={ckSteps} checklist={checklist} onToggle={toggleStep} onWater={setWater} saveState={ckSaveState}/>
            <h3 className="text-2xl font-extrabold pt-2">Routine Generator</h3>
            <div className="card grid sm:grid-cols-4 gap-4 items-end">
              <label className="text-sm font-semibold">Monthly budget: ₹{budget}
                <input type="range" min="300" max="3000" step="100" value={budget} onChange={(e) => setBudget(Number(e.target.value))} className="w-full mt-2" /></label>
              <label className="text-sm font-semibold">Skin type
                <select className="input mt-2" value={skinType} onChange={(e) => setSkinType(e.target.value)}>
                  {["Oily", "Dry", "Combination", "Normal", "Sensitive"].map((s) => <option key={s}>{s}</option>)}
                </select></label>
              <label className="text-sm font-semibold">Main concern
                <select className="input mt-2" value={concern} onChange={(e) => setConcern(e.target.value)}>
                  {[["acne","Acne / pimples"],["dark spots","Dark spots / tan"],["oiliness","Oily skin"],["dryness","Dryness"]].map(([v,l]) => <option key={v} value={v}>{l}</option>)}
                </select></label>
              <button className="btn" onClick={makeRoutine}>Generate routine</button>
            </div>
            {routine && <div className="grid md:grid-cols-2 gap-6">
              {[["🌅 Morning", routine.morning], ["🌙 Night", routine.night]].map(([title, steps]) => (
                <div key={title} className="card"><h3 className="font-bold text-lg">{title}</h3>
                  <ol className="mt-3 space-y-3">{(steps || []).map((s, i) => (
                    <li key={i} className="flex gap-3"><span className="w-7 h-7 shrink-0 rounded-full bg-teal-700 text-white flex items-center justify-center font-bold">{i + 1}</span>
                      <span><b>{s.step}</b> — {s.product}{s.why && <span className="block text-sm opacity-70">{s.why}</span>}{s.note && <span className="block text-sm text-slate-500">{s.note}</span>}{s.buyUrl && <a className="text-sm font-bold text-teal-700 dark:text-teal-300 underline" href={s.buyUrl} target="_blank" rel="noreferrer">Buy on Nykaa ↗</a>}</span></li>
                  ))}</ol></div>
              ))}
              <p className="font-semibold">Total routine cost: ₹{routine.totalCost} MRP · Streak 🔥 {routine.streak}<span className="block text-xs font-normal opacity-60">Real products sold in India. MRP as of Dec 2026 — online discounts may apply, prices can vary by batch.</span></p>
            </div>}
            <div className="card"><h3 className="font-bold">Real products in India — suggested for you</h3>
              <p className="text-xs opacity-60 mt-1">MRP as of Dec 2026 (Nykaa / brand sites). Online discounts may apply; MRP can vary by batch.</p>
              <div className="grid sm:grid-cols-4 gap-3 mt-3">
                <label className="text-sm font-semibold">Category
                  <select className="input mt-1" value={prodCat} onChange={(e)=>setProdCat(e.target.value)}>
                    {[["all","All"],["cleanser","Cleanser"],["moisturiser","Moisturiser"],["sunscreen","Sunscreen"],["serum","Serum"],["toner","Toner"],["treatment","Treatment"]].map(([v,l])=><option key={v} value={v}>{l}</option>)}
                  </select></label>
                <label className="text-sm font-semibold">Skin type
                  <select className="input mt-1" value={prodSkin} onChange={(e)=>setProdSkin(e.target.value)}>
                    {["all","Oily","Dry","Combination","Normal","Sensitive"].map((v)=><option key={v} value={v}>{v==="all"?"All":v}</option>)}
                  </select></label>
                <label className="text-sm font-semibold">Sort by price
                  <select className="input mt-1" value={prodSort} onChange={(e)=>setProdSort(e.target.value)}>
                    <option value="asc">Low to high</option><option value="desc">High to low</option>
                  </select></label>
                <label className="text-sm font-semibold">Max MRP: ₹{maxPrice}
                  <input type="range" min="249" max="1200" step="50" value={maxPrice} onChange={(e) => setMaxPrice(Number(e.target.value))} className="w-full mt-3" /></label>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-3">
                {products.filter(p=>(prodCat==="all"||p.category===prodCat)&&(prodSkin==="all"||p.skinTypes?.includes(prodSkin))&&p.price<=maxPrice)
                  .sort((a,b)=>prodSort==="desc"?b.price-a.price:a.price-b.price)
                  .map((p) => <div key={p._id} className="border border-slate-200 dark:border-slate-700 rounded-xl p-3">
                  <b>{p.brand} {p.name}</b>
                  <div className="text-sm text-slate-500 capitalize">{p.category}{p.size?" · "+p.size:""}</div>
                  <div className="font-extrabold text-teal-700 dark:text-teal-300">₹{p.price} <span className="text-xs font-semibold opacity-60">MRP</span></div>
                  <div className="text-xs">{p.skinTypes?.join(", ")}</div>
                  {p.ingredients?.length>0 && <div className="text-xs opacity-70 mt-1">Key: {p.ingredients.join(", ")}</div>}
                  {p.why && <div className="text-xs mt-1">{p.why}</div>}
                  {p.buyUrl && <a className="text-sm font-bold text-teal-700 dark:text-teal-300 underline" href={p.buyUrl} target="_blank" rel="noreferrer">Buy on Nykaa ↗</a>}
                </div>)}
                {!products.length && <p className="text-slate-500">Loading real products…</p>}
              </div></div>
          </div>
        )}

        {view === "ingredients" && user && !isAdmin && (
          <div className="grid md:grid-cols-2 gap-6">
            <div className="card"><h2 className="text-2xl font-extrabold">Ingredient Checker</h2>
              <p className="text-sm opacity-70 mt-1">Scan the back label of any skincare product — GlowTrack reads the ingredients automatically and checks safety for your skin.</p>
              <div className="flex flex-wrap gap-3 mt-4">
                <button className="btn btn-gold" onClick={openScanCamera}>📷 Scan with camera</button>
                <button className="btn-ghost" onClick={()=>scanFileRef.current?.click()}>🖼️ Upload label photo</button>
                <input ref={scanFileRef} type="file" accept="image/*" className="hidden" onChange={onScanFile} />
              </div>
              {scanInfo && <div className="scan-done mt-4">
                <img src={scanInfo.img} alt="Scanned label" />
                <div><b>✅ Scanned {scanInfo.count} ingredients</b>
                  <div className="text-sm opacity-70">Check the list below and correct anything the camera misread, then re-check.</div>
                  <details className="mt-1"><summary className="text-sm font-bold cursor-pointer">Raw scanned text</summary>
                    <pre className="scan-raw">{scanInfo.raw}</pre></details>
                </div>
              </div>}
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
              </div> : <p className="text-slate-500 mt-2">Scan a label with your camera, upload a photo, or paste the ingredient list and check. Try removing fragrance/alcohol and check again.</p>}
            </div>
          </div>
        )}

        {view === "diet" && user && !isAdmin && (() => {
          const impact=skinImpact(diet);
          const last7=[...dietLogs].slice(0,7).reverse();
          const dayLabel=d=>new Date(d.day||d.createdAt).toLocaleDateString("en-IN",{weekday:"short"});
          const avg=(k)=>last7.length?Math.round(last7.reduce((a,x)=>a+(x[k]||0),0)/last7.length*10)/10:0;
          const toggle=(k,label,icon)=>(<button type="button" key={k} onClick={()=>setDiet({...diet,[k]:!diet[k]})} className={`diet-toggle ${diet[k]?"diet-toggle-on":""}`}>{icon} {label}</button>);
          return (
          <div className="space-y-6">
            <div>
              <h2 className="text-3xl font-extrabold">Diet & Lifestyle</h2>
              <p className="opacity-70 mt-1">Your skin keeps receipts. Log 30 seconds a day — GlowTrack connects food, sleep and stress to your breakouts and glow.</p>
            </div>
            <div className="grid md:grid-cols-5 gap-6">
              <div className="card md:col-span-2 text-center">
                <div className="text-sm font-black tracking-widest opacity-60">TODAY'S SKIN IMPACT SCORE</div>
                <div className="flex justify-center my-3"><ScoreRing value={impact.score} size={160} label="/ 100"/></div>
                <div className="text-xl font-extrabold">{impact.verdict}</div>
                <div className="text-left mt-4 space-y-2">
                  {impact.why.map(([icon,text],i)=>(<p key={i} className="text-sm"><span className="mr-1">{icon}</span>{text}</p>))}
                  {!impact.why.length && <p className="text-sm opacity-70">Balanced day so far. Keep water and sleep on track tonight.</p>}
                </div>
              </div>
              <div className="card md:col-span-3">
                <h3 className="font-extrabold text-lg">⚡ Quick log — today</h3>
                <div className="space-y-4 mt-4">
                  <label className="block text-sm font-semibold">💧 Water glasses: {diet.waterGlasses} / 8 <span className="opacity-50 font-normal">(synced with routine checklist)</span>
                    <input type="range" min="0" max="12" value={diet.waterGlasses} onChange={(e)=>setDiet({...diet,waterGlasses:Number(e.target.value)})} className="w-full"/></label>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <label className="block text-sm font-semibold">😴 Sleep last night: {diet.sleepHours}h
                      <input type="range" min="3" max="10" step="0.5" value={diet.sleepHours} onChange={(e)=>setDiet({...diet,sleepHours:Number(e.target.value)})} className="w-full"/></label>
                    <label className="block text-sm font-semibold">🧠 Stress: {diet.stress}/5
                      <input type="range" min="1" max="5" value={diet.stress} onChange={(e)=>setDiet({...diet,stress:Number(e.target.value)})} className="w-full"/></label>
                    <label className="block text-sm font-semibold">🏃 Exercise: {diet.exerciseMins} min
                      <input type="range" min="0" max="90" step="5" value={diet.exerciseMins} onChange={(e)=>setDiet({...diet,exerciseMins:Number(e.target.value)})} className="w-full"/></label>
                    <label className="block text-sm font-semibold">📱 Screen time: {diet.screenHours}h
                      <input type="range" min="0" max="14" value={diet.screenHours} onChange={(e)=>setDiet({...diet,screenHours:Number(e.target.value)})} className="w-full"/></label>
                  </div>
                  <div>
                    <div className="text-sm font-semibold mb-2">Mood today</div>
                    <div className="flex flex-wrap gap-2">{[["great","🤩 Great"],["good","😊 Good"],["okay","😐 Okay"],["low","😔 Low"],["stressed","😖 Stressed"]].map(([k,l])=>(
                      <button type="button" key={k} onClick={()=>setDiet({...diet,mood:k})} className={`pill ${diet.mood===k?"pill-active":""}`}>{l}</button>))}</div>
                  </div>
                  <div>
                    <div className="text-sm font-semibold mb-2">What did today include? (tap all that apply)</div>
                    <div className="flex flex-wrap gap-2">
                      {toggle("oilyFood","Oily / fried food","🍟")}
                      {toggle("sugar","High sugar / sweets","🍬")}
                      {toggle("dairy","Dairy (milk, paneer, cheese)","🥛")}
                      {toggle("junkFood","Junk / fast food","🍔")}
                      {toggle("alcoholSmoking","Alcohol / smoking","🚭")}
                      {toggle("newPimple","New pimple today","🔴")}
                    </div>
                  </div>
                  <button className="btn btn-gold w-full !py-3.5" disabled={dietSaving} onClick={saveDiet}>{dietSaving?"Saving…":"Save today's log"}</button>
                </div>
              </div>
            </div>
            <div className="card">
              <h3 className="font-extrabold text-lg">🧠 Your skin insights</h3>
              <div className="mt-3 space-y-2">{triggerInsights(dietLogs).map((t,i)=>(<p key={i} className="text-sm sm:text-base">{t}</p>))}</div>
              {last7.length>1 && <p className="text-sm opacity-75 mt-3">This week average: 💧 {avg("waterGlasses")} glasses · 😴 {avg("sleepHours")}h sleep · 🧠 stress {avg("stress")}/5 · 🏃 {avg("exerciseMins")} min exercise</p>}
            </div>
            {last7.length>0 && (
            <div className="grid md:grid-cols-3 gap-6">
              <div className="card"><h3 className="font-bold">Skin Impact — last {last7.length} logs</h3>
                <MiniBars data={last7.map(d=>({label:dayLabel(d),v:d.impactScore??skinImpact(d).score}))} color="#c9a227"/></div>
              <div className="card"><h3 className="font-bold">💧 Water glasses</h3>
                <MiniBars data={last7.map(d=>({label:dayLabel(d),v:d.waterGlasses||0}))} color="#15907f"/></div>
              <div className="card"><h3 className="font-bold">😴 Sleep hours</h3>
                <MiniBars data={last7.map(d=>({label:dayLabel(d),v:d.sleepHours||0}))} unit="h" color="#0b6b5f"/></div>
            </div>)}
            <div className="grid md:grid-cols-2 gap-6">
              <div className="card">
                <h3 className="font-extrabold text-lg">🌿 Glow foods — eat more</h3>
                <ul className="mt-3 space-y-3 text-sm sm:text-base">
                  <li><b>Amla & citrus</b> — vitamin C builds collagen, fades marks faster.</li>
                  <li><b>Haldi + black pepper</b> — curcumin calms redness and inflammation.</li>
                  <li><b>Curd / chaas</b> — gut health shows on skin; probiotics calm acne.</li>
                  <li><b>Sprouts & dal</b> — protein + zinc for repair and oil balance.</li>
                  <li><b>Walnuts & flaxseed</b> — omega-3 keeps the skin barrier strong.</li>
                  <li><b>Cucumber, coconut water</b> — hydration your moisturiser can't replace.</li>
                </ul>
              </div>
              <div className="card">
                <h3 className="font-extrabold text-lg">⚠️ Limit foods — skin notices</h3>
                <ul className="mt-3 space-y-3 text-sm sm:text-base">
                  <li><b>Fried snacks & pakoda</b> — oxidized oils clog pores within 48 hours.</li>
                  <li><b>Sugar & cold drinks</b> — glycation dulls glow, feeds acne bacteria.</li>
                  <li><b>Maida (pizza, burger buns)</b> — sugar spike → oil spike → breakout.</li>
                  <li><b>Excess dairy</b> — chin/jaw acne trigger for many; test with your diary.</li>
                  <li><b>Very salty food</b> — morning puffiness and under-eye bags.</li>
                  <li><b>Late heavy dinners</b> — poor sleep, poor overnight skin repair.</li>
                </ul>
              </div>
            </div>
            <div className="card"><h3 className="font-bold text-lg">Recent logs</h3>
              <div className="space-y-2 mt-3">{dietLogs.slice(0,10).map((d)=>(
                <div key={d._id} className="border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-sm flex flex-wrap gap-x-3 gap-y-1 items-center">
                  <b>{new Date(d.day||d.createdAt).toLocaleDateString("en-IN",{day:"numeric",month:"short"})}</b>
                  <span className="plan-badge">Impact {d.impactScore??skinImpact(d).score}</span>
                  <span>💧 {d.waterGlasses}</span><span>😴 {d.sleepHours}h</span><span>🧠 {d.stress}/5</span>
                  {d.exerciseMins>0&&<span>🏃 {d.exerciseMins}m</span>}
                  {d.oilyFood&&<span>🍟 oily</span>}{d.sugar&&<span>🍬 sugar</span>}{d.dairy&&<span>🥛 dairy</span>}
                  {d.junkFood&&<span>🍔 junk</span>}{d.newPimple&&<span>🔴 pimple</span>}
                </div>
              ))}{!dietLogs.length && <p className="text-slate-500">No logs yet — save today's quick log above to start your trigger diary.</p>}</div></div>
          </div>
          );
        })()}

        {view === "weather" && user && !isAdmin && (
          <div className="card max-w-xl mx-auto text-center">
            <div className="text-6xl">{weather && weather.uvIndex>=6 ? "☀️" : weather?.condition?.includes("rain")||weather?.condition?.includes("Rain") ? "🌧️" : weather?.condition?.includes("cloud")||weather?.condition?.includes("Cloud")||weather?.condition?.includes("Overcast") ? "⛅" : "☀️"}</div>
            <h2 className="text-3xl font-extrabold mt-2">{weather ? `${weather.city} — ${weather.tempC}°C` : weatherState==="locating" ? "Finding your location…" : "Live weather"}</h2>
            {weather && <>
              <p className="mt-1 opacity-75">{weather.condition}{weatherState==="live"?" · 📍 your live location":` · ${user?.city&&weather.city===user.city?"your signup city":"selected city"}`}</p>
              <p className="mt-2">Humidity {weather.humidity}% · UV Index <b style={{color:uvLevel(weather.uvIndex)[1]}}>{weather.uvIndex} ({uvLevel(weather.uvIndex)[0]})</b>{weather.uvMax!==undefined && <> · Today's peak UV <b>{weather.uvMax}</b></>}</p>
              <div className="uv-meter"><div style={{width:Math.min(100,(weather.uvIndex/11)*100)+"%",background:uvLevel(weather.uvIndex)[1]}}/></div>
              <p className="mt-4 text-lg">{weather.advice}</p>
              <p className="text-xs opacity-60 mt-2"><span className="live-badge">● LIVE</span> Open-Meteo · updated {new Date(weather.updatedAt).toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit"})}</p>
            </>}
            {weatherState==="denied" && <p className="mt-3 text-sm opacity-75">Location permission is off, so we're showing your signup city. Allow location for exact UV where you are.</p>}
            {weatherState==="error" && !weather && <p className="mt-3">Couldn't load live weather. Check internet and try again.</p>}
            <button className="btn btn-gold mt-5" disabled={weatherState==="locating"} onClick={useLiveLocation}>{weatherState==="locating"?"📍 Locating…":"📍 Use my live location"}</button>
            <div className="flex gap-2 justify-center mt-4 flex-wrap">
              {[user?.city,"Ahmedabad","Gandhinagar","Surat","Rajkot","Mumbai","Delhi"].filter((c,i,a)=>c&&a.indexOf(c)===i).map((c)=>(
                <button key={c} className={`pill ${weather?.city===c&&weatherState!=="live"?"pill-active":""}`} onClick={()=>weatherByCity(c)}>{c}</button>
              ))}
            </div>
          </div>
        )}

        {view === "doctors" && user && !isAdmin && (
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

        {view === "chat" && user && !isAdmin && (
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

        {view === "admin" && isAdmin && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-3xl font-extrabold">Admin Dashboard</h2>
              <span className="live-badge"><span className="live-dot"/> LIVE · auto-refresh 10s</span>
              <span className="text-sm opacity-60">{adminUpdated ? "Updated " + adminUpdated.toLocaleTimeString("en-IN") : "Loading customers…"}</span>
              <button className="btn-ghost ml-auto" disabled={adminLoading} onClick={()=>loadAdmin(false)}>{adminLoading?"Refreshing…":"↻ Refresh now"}</button>
            </div>
            {!admin && <div className="card"><p>Loading all customers…</p></div>}
            {admin && (()=>{ const sum=admin.summary||{}; const q=adminSearch.trim().toLowerCase();
              const list=(admin.customers||[]).filter(c=>(adminPlan==="All"||c.plan===adminPlan)&&(!q||(c.name+" "+c.email+" "+c.city).toLowerCase().includes(q)));
              const fmtD=d=>d?new Date(d).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"}):"-";
              return <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[["Total customers",sum.totalCustomers??admin.users],["Pro / Clinic",(sum.proCount||0)+" / "+(sum.clinicCount||0)],
                  ["Revenue (paid)","₹"+(sum.revenue||0).toLocaleString("en-IN")],["Analyses today / total",(sum.analysesToday||0)+" / "+(sum.analysesTotal??admin.reports)]]
                  .map(([label,v])=><div key={label} className="card"><div className="text-sm text-slate-500">{label}</div><div className="text-3xl font-extrabold mt-1">{v}</div></div>)}
              </div>
              <div className="card !p-4 flex flex-col sm:flex-row gap-3">
                <input className="input flex-1" placeholder="🔍 Search by name, email or city…" value={adminSearch} onChange={e=>setAdminSearch(e.target.value)} aria-label="Search customers"/>
                <div className="toggle-row">{["All","Free","Pro","Clinic"].map(pl=><button key={pl} className={adminPlan===pl?"on":""} onClick={()=>setAdminPlan(pl)}>{pl}</button>)}</div>
              </div>
              <p className="text-sm opacity-65">Showing {list.length} of {(admin.customers||[]).length} customers · Free {sum.freeCount||0} · Pro {sum.proCount||0} · Clinic {sum.clinicCount||0}</p>
              <div className="space-y-3">
                {list.map(c=>(
                  <div key={c.id} className="card admin-customer">
                    <div className="flex flex-wrap items-start gap-3">
                      <div className="admin-avatar">{(c.name||"?").trim().charAt(0).toUpperCase()}</div>
                      <div className="min-w-0 flex-1">
                        <div className="font-extrabold text-lg leading-tight">{c.name} <span className={"plan-chip plan-"+c.plan}>{c.plan}</span></div>
                        <div className="text-sm opacity-65 break-all">{c.email} · 📍 {c.city} · Joined {fmtD(c.joinedAt)}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-extrabold">{c.latestScore??"—"}<small className="text-sm opacity-50">/100</small></div>
                        <div className="text-xs opacity-60">latest skin score</div>
                      </div>
                    </div>
                    <div className="admin-grid">
                      <span>Plan<b>{c.plan} · {c.planBilling}{c.planExpiresAt?" · till "+fmtD(c.planExpiresAt):""}</b></span>
                      <span>Reports<b>{c.reportsCount}</b></span>
                      <span>Skin type<b>{c.latestSkinType||"-"}</b></span>
                      <span>Last analysis<b>{fmtD(c.lastAnalysisAt)}</b></span>
                      <span>Routine streak<b>🔥 {c.streak} days</b></span>
                      <span>Total paid<b>₹{(c.totalPaid||0).toLocaleString("en-IN")}</b></span>
                      <span className="sm:col-span-2">Last payment<b>{c.lastPayment?("₹"+c.lastPayment.amount.toLocaleString("en-IN")+" · "+c.lastPayment.plan+" · "+c.lastPayment.method+" · "+fmtD(c.lastPayment.at)):"No payment yet"}</b></span>
                    </div>
                  </div>))}
                {!list.length && <div className="card text-center opacity-70">No customers match this search/filter.</div>}
              </div>
            </>})()}
          </div>
        )}
      </main>

      {scan && (
        <div className="scan-overlay" role="dialog" aria-label="Scan ingredient label">
          <div className="scan-modal">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-xl font-extrabold">📷 Scan ingredient label</h3>
              <button aria-label="Close scanner" className="scan-close" onClick={closeScan}>✕</button>
            </div>
            {scan.stage==="camera" && <>
              <div className="scan-stage mt-3">
                <video ref={scanVideoRef} playsInline muted className="scan-video" />
                <div className="scan-frame"><span>Keep the ingredient list inside this frame</span></div>
                <div className="scan-line" />
              </div>
              {scan.status && <p className="text-sm opacity-70 mt-2">{scan.status}</p>}
              <div className="flex flex-wrap gap-3 mt-4">
                <button className="btn btn-gold flex-1" onClick={captureScanPhoto}>📸 Capture & scan</button>
                <button className="btn-ghost" onClick={()=>scanFileRef.current?.click()}>Upload photo instead</button>
              </div>
            </>}
            {scan.stage==="ocr" && <>
              <div className="scan-stage mt-3">
                <img src={scan.img} alt="Label being scanned" className="scan-photo" />
                <div className="scan-line" />
              </div>
              <p className="font-bold mt-4">{scan.status} {scan.progress?scan.progress+"%":""}</p>
              <div className="ck-bar mt-2"><i style={{width:Math.max(4,scan.progress)+"%"}} /></div>
              <p className="text-sm opacity-70 mt-2">Reading the ingredient list on your device — no photo is uploaded.</p>
            </>}
            {scan.stage==="error" && <>
              {scan.img && <div className="scan-stage mt-3"><img src={scan.img} alt="Label photo" className="scan-photo" /></div>}
              <p className="mt-4 font-semibold">⚠️ {scan.error}</p>
              <div className="flex flex-wrap gap-3 mt-4">
                <button className="btn btn-gold" onClick={openScanCamera}>📷 Retake with camera</button>
                <button className="btn-ghost" onClick={()=>scanFileRef.current?.click()}>🖼️ Upload label photo</button>
                <button className="btn-ghost" onClick={closeScan}>Paste manually</button>
              </div>
            </>}
          </div>
        </div>
      )}
      {checkout && (()=>{ const amt="₹"+checkout.amount.toLocaleString("en-IN");
        const set=(patch)=>setCheckout(c=>({...c,...patch}));
        const methods=[
          ["UPI","All UPI apps","GPay · PhonePe · Paytm"],
          ["Cards","Visa, MasterCard, RuPay & more",""],
          ["Netbanking","All Indian banks",""],
          ["EMI","EMI via Debit/Credit cards & more",""],
          ["Wallet","PhonePe & More",""],
          ["Pay Later","LazyPay, ICICI and FlexiPay",""]];
        const banks=["SBI","ICICI Bank","Kotak","Axis Bank","BOB","HDFC Bank","PNB","Canara Bank","Yes Bank","IDBI Bank"];
        const contactOk=/^\d{10}$/.test(checkout.mobile.replace(/\D/g,"").slice(-10))&&checkout.mobile.replace(/\D/g,"").length>=10&&/.+@.+\..+/.test(checkout.email);
        const methodOk=checkout.method==="UPI"?/.+@.+/.test(checkout.upi.trim())
          :checkout.method==="Cards"?checkout.card.replace(/\D/g,"").length>=12&&checkout.expiry.trim()&&checkout.cvv.trim().length>=3
          :checkout.method==="Netbanking"?!!checkout.bank:true;
        const close=()=>{setCheckout(null);ok("Payment cancelled. Your plan was not changed.")};
        return(
        <div className="rzp-overlay" role="dialog" aria-label="Razorpay checkout">
          <div className="rzp-modal">
            <div className="rzp-head">
              <button aria-label="Back" className="rzp-back" onClick={()=>checkout.stage==="options"?set({stage:"contact"}):close()}>‹</button>
              <div className="rzp-head-main">
                <div className="rzp-merchant"><span className="rzp-logo"><LogoMark size={30}/></span>
                  <span><b>GlowTrack AI</b><small>✓ Razorpay Trusted Business</small></span></div>
                <div className="rzp-total"><small>Total Amount</small><b>{amt}</b>
                  <span>{checkout.plan} plan · {checkout.billing}</span></div>
              </div>
              <span className="rzp-test">TEST MODE</span>
              <button aria-label="Close checkout" className="rzp-close" onClick={close}>✕</button>
            </div>

            {checkout.stage==="success" ? (
              <div className="rzp-body text-center">
                <div className="rzp-success">✓</div>
                <h3>Payment successful</h3>
                <p>{amt} paid · {checkout.plan} plan is now active on your account.</p>
                <p className="rzp-payid">Payment ID: <b>{checkout.paymentId}</b></p>
                <button className="rzp-pay-btn" onClick={()=>{setCheckout(null);go("dashboard");ok("🎉 "+checkout.plan+" plan activated!")}}>Continue →</button>
              </div>
            ) : checkout.stage==="failed" ? (
              <div className="rzp-body text-center">
                <div className="rzp-failed">✕</div>
                <h3>Payment failed</h3><p>{checkout.error||"Something went wrong. No money was charged."}</p>
                <button className="rzp-pay-btn" onClick={()=>set({stage:"options",error:""})}>Retry payment</button>
                <button className="rzp-link" onClick={close}>Cancel</button>
              </div>
            ) : checkout.stage==="processing" ? (
              <div className="rzp-body text-center">
                <div className="rzp-spinner"/><h3>Processing payment…</h3>
                <p>Confirming with your bank. Do not press back or refresh.</p>
              </div>
            ) : checkout.stage==="contact" ? (
              <div className="rzp-body">
                <h3>Contact details</h3>
                <p className="rzp-sub">Enter mobile number and email to continue</p>
                <label className="rzp-label">Mobile number</label>
                <div className="rzp-phone"><span>🇮🇳 +91</span>
                  <input inputMode="numeric" placeholder="98765 43210" value={checkout.mobile}
                    onChange={e=>set({mobile:e.target.value.replace(/[^\d ]/g,"").slice(0,13)})}/></div>
                <label className="rzp-label">Email</label>
                <input className="rzp-input" type="email" placeholder="you@example.com" value={checkout.email} onChange={e=>set({email:e.target.value})}/>
                {checkout.error&&<p className="rzp-error">{checkout.error}</p>}
                <div className="rzp-foot"><div><b>{amt}</b><small>View Details</small></div>
                  <button className="rzp-continue" disabled={!contactOk} onClick={()=>set({stage:"options",error:""})}>Continue</button></div>
              </div>
            ) : (
              <div className="rzp-body">
                <h3>Payment Options</h3>
                <p className="rzp-sub">All Payment Options</p>
                <div className="rzp-methods">
                  {methods.map(([m,sub,brands])=>(
                    <div key={m} className={"rzp-method"+(checkout.method===m?" open":"")}>
                      <button className="rzp-method-row" onClick={()=>set({method:m,error:""})}>
                        <span className="rzp-method-ic">{m==="UPI"?"⇄":m==="Cards"?"▭":m==="Netbanking"?"🏛":m==="EMI"?"▦":m==="Wallet"?"👛":"◷"}</span>
                        <span className="rzp-method-name"><b>{m}</b>{brands&&<small>{brands}</small>}</span>
                        <span className="rzp-chev">{checkout.method===m?"⌃":"›"}</span>
                      </button>
                      {checkout.method===m&&(<div className="rzp-method-body">
                        <p className="rzp-sub">{sub}</p>
                        {m==="UPI"&&<><label className="rzp-label">UPI ID</label>
                          <input className="rzp-input" value={checkout.upi} onChange={e=>set({upi:e.target.value})} placeholder="yourname@okhdfcbank"/>
                          <small className="rzp-hint">Test: success@razorpay passes · failure@razorpay fails</small></>}
                        {m==="Cards"&&<><label className="rzp-label">Card number</label>
                          <input className="rzp-input" inputMode="numeric" value={checkout.card} onChange={e=>set({card:e.target.value})} placeholder="4111 1111 1111 1111"/>
                          <div className="rzp-two"><div><label className="rzp-label">Expiry</label><input className="rzp-input" value={checkout.expiry} onChange={e=>set({expiry:e.target.value})} placeholder="MM/YY"/></div>
                          <div><label className="rzp-label">CVV</label><input className="rzp-input" inputMode="numeric" value={checkout.cvv} onChange={e=>set({cvv:e.target.value.slice(0,4)})} placeholder="123"/></div></div>
                          <label className="rzp-label">Name on card</label>
                          <input className="rzp-input" value={checkout.cardName} onChange={e=>set({cardName:e.target.value})} placeholder="Your name"/></>}
                        {m==="Netbanking"&&<><div className="rzp-banks">
                          {banks.map(b=><button key={b} className={checkout.bank===b?"on":""} onClick={()=>set({bank:b})}>{b}</button>)}
                          </div><small className="rzp-hint">Select your bank to continue</small></>}
                        {m==="EMI"&&<div className="rzp-banks">{["No-cost EMI · 3 months","No-cost EMI · 6 months","EMI · 9 months","EMI · 12 months"].map(o=><button key={o} className={checkout.emi===o?"on":""} onClick={()=>set({emi:o})}>{o}</button>)}</div>}
                        {m==="Wallet"&&<div className="rzp-banks">{["PhonePe","Paytm","Amazon Pay","Mobikwik","Freecharge"].map(o=><button key={o} className={checkout.wallet===o?"on":""} onClick={()=>set({wallet:o})}>{o}</button>)}</div>}
                        {m==="Pay Later"&&<div className="rzp-banks">{["LazyPay","ICICI PayLater","FlexiPay","ePayLater"].map(o=><button key={o} className={checkout.payLater===o?"on":""} onClick={()=>set({payLater:o})}>{o}</button>)}</div>}
                      </div>)}
                    </div>))}
                </div>
                {checkout.error&&<p className="rzp-error">{checkout.error}</p>}
                <div className="rzp-foot"><div><b>{amt}</b><small>View Details · {checkout.plan} {checkout.billing}</small></div>
                  <button className="rzp-continue" disabled={!methodOk} onClick={payDemo}>Pay {amt}</button></div>
              </div>
            )}
            <div className="rzp-secured">🔒 Secured by <b>Razorpay</b> · Test mode — no real money will be charged · Order {checkout.orderId}</div>
          </div>
        </div>)})()}


      {user && !isAdmin && !menuOpen && <>
        <button aria-label="Open assistant" className="fab" onClick={()=>go("chat")}>💬<span className="fab-dot"/></button>
        <nav className="bottom-nav" aria-label="Main">
          {[["home","⌂","Home"],["analyze","◎","Analyze"],["dashboard","▦","Dashboard"],["routine","🌿","Routine"],["chat","💬","Assistant"]].map(([k,ic,l])=>(
            <button key={k} onClick={()=>go(k)} className={view===k?"active":""}><span className="bn-ic">{ic}</span>{l}</button>))}
        </nav>
      </>}
      <footer className="relative mt-10 pt-10 text-center text-sm opacity-90" style={{background:"linear-gradient(160deg,rgba(11,79,74,.12),rgba(201,162,39,.14))",paddingBottom:user&&!isAdmin?150:40}}>
        <div className="flex flex-col items-center gap-2"><LogoMark size={38}/><div className="font-bold">GlowTrack <span className="logo-ai">AI</span></div><div>© 2026 GlowTrack AI. All rights reserved.</div></div>
        <div className="text-xs mt-1">Cosmetic guidance only, not medical diagnosis.</div>
      </footer>
    </div>
  );
}
