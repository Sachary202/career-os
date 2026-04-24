import { useState, useEffect, useCallback } from "react";
import { supabase } from "./supabase.js";

// ─── Palette ─────────────────────────────────────────────────────
const C = {
  bg:"#F5F3EE", card:"#FFFFFF", dark:"#161614", gold:"#C9A84C",
  goldLight:"#F0E6C8", muted:"#8A8880", border:"#E4E1DA",
  green:"#3D7A5A", greenBg:"#EAF4EE", amber:"#C07A1A", amberBg:"#FDF3E0",
  red:"#B04040", redBg:"#FBEAEA", blue:"#2C5F8A", blueBg:"#E8F0F8",
};
const navBtn  = { background:"#fff", border:`1px solid ${C.border}`, borderRadius:6, padding:"4px 10px", cursor:"pointer", fontSize:14, fontFamily:"inherit", color:C.dark };
const actBtn  = { border:"none", borderRadius:7, padding:"7px 14px", cursor:"pointer", fontFamily:"inherit", fontSize:12, fontWeight:600 };
const filtBtn = { border:`1px solid ${C.border}`, borderRadius:20, padding:"5px 13px", cursor:"pointer", fontFamily:"inherit", fontSize:12, fontWeight:500 };
const inp     = { width:"100%", border:`1px solid ${C.border}`, borderRadius:7, padding:"8px 10px", fontFamily:"inherit", fontSize:13, color:C.dark, background:"#fff", boxSizing:"border-box", outline:"none" };

// ─── Supabase DB helpers ─────────────────────────────────────────
// We store two rows in a single "user_data" table keyed by slug:
//   { slug: "zk-checked",   payload: {...} }
//   { slug: "zk-companies", payload: [...] }

const USER_ID = "zach-kohn"; // single-user app

async function dbLoad(slug, fallback) {
  try {
    const { data, error } = await supabase
      .from("career_data")
      .select("payload")
      .eq("user_id", USER_ID)
      .eq("slug", slug)
      .single();
    if (error || !data) return fallback;
    return data.payload;
  } catch { return fallback; }
}

async function dbSave(slug, payload) {
  try {
    await supabase
      .from("career_data")
      .upsert({ user_id: USER_ID, slug, payload }, { onConflict: "user_id,slug" });
  } catch {}
}

// ─── Static data ─────────────────────────────────────────────────
const WEEK = [
  { day:"Monday",    short:"Mon", theme:"Research",       color:C.blue,    colorBg:C.blueBg,
    tasks:[
      { id:"m1", label:"Scan LinkedIn saved jobs — identify 2 new companies to add", time:"20 min" },
      { id:"m2", label:"Deep-research 1 target company: news, funding, team, product", time:"20 min" },
      { id:"m3", label:"Find 2 potential contacts at that company on LinkedIn", time:"10 min" },
      { id:"m4", label:"Add company + role + contacts to tracker", time:"10 min" },
    ]},
  { day:"Tuesday",   short:"Tue", theme:"Outreach",       color:C.gold,    colorBg:C.goldLight,
    tasks:[
      { id:"t1", label:"Send 1 personalised cold DM or email using a template", time:"20 min" },
      { id:"t2", label:"Follow up on any message sent 5+ days ago with no reply", time:"10 min" },
      { id:"t3", label:"Connect with 3 people at target companies (no message yet)", time:"10 min" },
      { id:"t4", label:"Update all company statuses from this week's activity", time:"20 min" },
    ]},
  { day:"Wednesday", short:"Wed", theme:"Research",       color:C.blue,    colorBg:C.blueBg,
    tasks:[
      { id:"w1", label:"Review career page of 1 tracker company for open roles", time:"20 min" },
      { id:"w2", label:"Read 1 piece of content from a target company (blog, report, pod)", time:"20 min" },
      { id:"w3", label:"Review trajectory & comp for 1 role type in the Trajectory tab", time:"15 min" },
      { id:"w4", label:"Practice your 30-second pitch out loud — time yourself", time:"5 min" },
    ]},
  { day:"Thursday",  short:"Thu", theme:"Outreach",       color:C.gold,    colorBg:C.goldLight,
    tasks:[
      { id:"th1", label:"Send 1 warm intro request or follow-up from existing conversation", time:"20 min" },
      { id:"th2", label:"Identify 1 mutual connection who could bridge you to a target", time:"15 min" },
      { id:"th3", label:"Engage meaningfully with 2 LinkedIn posts from target company folks", time:"10 min" },
      { id:"th4", label:"Log all activity + notes in company tracker", time:"15 min" },
    ]},
  { day:"Friday",    short:"Fri", theme:"Relationships",  color:C.green,   colorBg:C.greenBg,
    tasks:[
      { id:"f1", label:"Schedule or confirm 1 coffee / call for next week", time:"10 min" },
      { id:"f2", label:"Send 1 value-add message (article, intro, congrats) to someone in network", time:"10 min" },
      { id:"f3", label:"Weekly review: what's moving, what's stalled, what to prioritise next", time:"20 min" },
      { id:"f4", label:"Set 3 priorities for next week and note them in the tracker", time:"10 min" },
    ]},
  { day:"Saturday",  short:"Sat", theme:"Resume & Pitch", color:"#7A5C8A", colorBg:"#F3EEF8",
    tasks:[
      { id:"s1", label:"Work on 1 resume improvement from the feedback list", time:"20 min" },
      { id:"s2", label:"Tailor your pitch for 1 specific company or role type", time:"20 min" },
      { id:"s3", label:"Optional: write a short LinkedIn post about a professional insight", time:"20 min" },
    ]},
  { day:"Sunday",    short:"Sun", theme:"Rest / Light",   color:C.muted,   colorBg:"#F0EEEA",
    tasks:[
      { id:"su1", label:"Skim industry news (PropTech, REIT, startup funding rounds)", time:"15 min" },
      { id:"su2", label:"Review week ahead — confirm any calls or outreach planned", time:"10 min" },
    ]},
];

const INIT_COS = [
  { id:"c1",  name:"Alpaca Real Estate",    type:"RE Investment",    stage:"Growth",    track:"RE Investment", status:"Research",       priority:"High",   url:"https://alpacarealestate.com", notes:"Tech-forward RE firm — underwriting + product hybrid profile.", roles:[] },
  { id:"c2",  name:"Welltower",             type:"Public REIT",      stage:"Large Cap", track:"RE Investment", status:"Warm Contact",    priority:"High",   url:"https://welltower.com",        notes:"Warm intro via Krishna/Josh. Healthcare RE growing fast.", roles:[] },
  { id:"c3",  name:"Cadastral",             type:"Proptech Startup", stage:"Seed",      track:"Startup Ops",   status:"In Conversation", priority:"High",   url:"",                             notes:"Already demoed — keep warm. Early operator hire opportunity.", roles:[{ id:"r1", title:"Head of Operations / CoS", link:"", applied:false, notes:"" }] },
  { id:"c4",  name:"Arrived Homes",         type:"Proptech / RE",    stage:"Series B",  track:"Both",          status:"Research",        priority:"High",   url:"https://arrived.com",          notes:"Adjacent to Flock model — you'd walk in knowing the mechanics.", roles:[] },
  { id:"c5",  name:"Fundrise",              type:"Proptech / RE",    stage:"Growth",    track:"Both",          status:"Research",        priority:"High",   url:"https://fundrise.com",         notes:"Tech-native RE investment platform. Modeling depth + product fluency rare.", roles:[] },
  { id:"c6",  name:"Brookfield Asset Mgmt", type:"RE Investment",    stage:"Large Cap", track:"RE Investment", status:"Research",        priority:"Medium", url:"https://brookfield.com",       notes:"Institutional scale — appraisal accuracy track record resonates.", roles:[] },
  { id:"c7",  name:"Lev",                   type:"Proptech",         stage:"Series B",  track:"Startup Ops",   status:"Research",        priority:"Medium", url:"https://lev.co",               notes:"CRE capital markets platform — CoS or Head of Ops fit.", roles:[] },
  { id:"c8",  name:"Northspyre",            type:"Proptech",         stage:"Series B",  track:"Startup Ops",   status:"Research",        priority:"Medium", url:"https://northspyre.com",       notes:"RE project intelligence — rare domain-expert operator hire.", roles:[] },
  { id:"c9",  name:"Rithm Capital",         type:"RE Investment",    stage:"Public",    track:"RE Investment", status:"Research",        priority:"Medium", url:"https://rithmcapital.com",     notes:"Growing tech stack — underwriting rigor + product ops differentiated.", roles:[] },
  { id:"c10", name:"Avenue One",            type:"RE Investment",    stage:"Growth",    track:"RE Investment", status:"Research",        priority:"High",   url:"https://avenueonere.com",      notes:"Closest analog to Flock — SFR platform connecting institutional investors with local operators. Your domain expertise is a direct match.", roles:[] },
  { id:"c11", name:"Ventas",               type:"Healthcare REIT",   stage:"Large Cap", track:"RE Investment", status:"Research",        priority:"High",   url:"https://ventasreit.com",       notes:"Direct Welltower comp. Built Ventas OI data science platform. Same thesis: operator-investor hybrid.", roles:[] },
  { id:"c12", name:"American Healthcare REIT", type:"Healthcare REIT", stage:"Growth", track:"RE Investment", status:"Research",        priority:"High",   url:"https://ahcreit.com",          notes:"Launched $2.5B inaugural senior housing fund in 2025 — fund standup experience transfers directly.", roles:[] },
  { id:"c13", name:"RET Ventures",         type:"Proptech VC",       stage:"Growth",    track:"Both",          status:"Research",        priority:"High",   url:"https://ret.vc",               notes:"SFR/multifamily focused VC. You've lived inside their entire portfolio thesis at Flock.", roles:[] },
  { id:"c14", name:"Fifth Wall",           type:"Proptech VC",       stage:"Growth",    track:"Both",          status:"Research",        priority:"High",   url:"https://fifthwall.com",        notes:"Largest proptech VC. $3.2B AUM. a16z-Flock connection is a warm angle.", roles:[] },
  { id:"c15", name:"Bluerock",             type:"RE Investment",     stage:"Growth",    track:"RE Investment", status:"Research",        priority:"High",   url:"https://bluerockre.com",       notes:"Multifamily + SFR operator-investor hybrid. Fund + operational infrastructure experience transfers.", roles:[] },
  { id:"c16", name:"MetaProp",             type:"Proptech VC",       stage:"Growth",    track:"Both",          status:"Research",        priority:"Medium", url:"https://metaprop.com",         notes:"NYC-based early-stage proptech VC. Run NYC Real Estate Tech Week — worth attending.", roles:[] },
  { id:"c17", name:"Moderne Ventures",     type:"Proptech VC",       stage:"Growth",    track:"Both",          status:"Research",        priority:"Medium", url:"https://moderneventures.com",  notes:"Actively hiring Principal/Partner. Also apply to Moderne Passport program.", roles:[] },
];

const RESUME_FB = [
  { section:"Headline / Positioning", status:"improve",
    current:"No headline — jumps straight into experience. Reader doesn't know who you are in 5 seconds.",
    fix:`Add a 2-line positioning statement under your name:\n\n"Investment operator with 5+ years scaling real estate technology platforms — from underwriting infrastructure to cross-functional execution. Equally at home building financial models and shipping product with engineering teams."\n\nThis tells the CoS/ops reader AND the investment reader that you're theirs.`},
  { section:"Flock Bullet Hierarchy", status:"improve",
    current:"Eight bullets at equal weight. The $63M→$255M and 0.82% variance lines are your two strongest — they get buried.",
    fix:"Lead with: (1) the portfolio scaling line, (2) the appraisal variance stat. Cut or merge the weaker mid-bullets. Aim for 5–6 total, each doing distinct work."},
  { section:"Product + Engineering Line", status:"strong",
    current:`"Product-managed core underwriting tools, working with Engineering to define requirements, identify bugs, and validate financial logic" — gold for CoS/ops roles at tech companies.`,
    fix:"Pull this higher. For non-RE startup roles, this is your proof point that you're not just a finance person."},
  { section:"Appraisal Variance Stat (0.82%)", status:"strong",
    current:"0.82% variance across $95MM — institutional-grade credibility in a single number.",
    fix:"Keep it. Give it its own bullet rather than burying it mid-sentence."},
  { section:"Baker Tilly (4 bullets)", status:"trim",
    current:"Too many bullets for a role this far back that doesn't anchor your current narrative.",
    fix:"Trim to 2: the $100MM+ tax credit closings line and the financial modeling line."},
  { section:"Skills Section", status:"improve",
    current:`"Operating System and Workflow Design (0→1, 1→N)" is jargon-forward. ATS and humans may not connect it.`,
    fix:`Rename to "Operational Infrastructure Design." Add specific AI tools you use (Cursor, Claude, etc.) and any BI/data tools.`},
];

const PITCH = {
  oneLiner:"Investment operator who builds the infrastructure that makes deals happen at scale — equally at home in a model, a product spec, or a room with investors.",
  short:`I've spent three years at Flock Homes scaling a real estate investment operation from $63M to $255M in AUM as one of the first hires on the investments team. What makes my background unusual is that I didn't just do the deals — I built the systems around them. I product-managed the underwriting tooling with engineering, redesigned workflows, and maintained sub-1% variance between internal valuations and third-party appraisals across a $95M portfolio subset.\n\nI'm looking for a role where I can do both: build infrastructure and be investor or client-facing — either at a tech-forward real estate firm or as a CoS/ops lead at a mission-driven startup.`,
  long:`My background sits at an unusual intersection: I have the underwriting depth of an institutional investor and the product and systems thinking of an early-stage operator.\n\nAt Flock, I joined as the second investment hire when the fund had $63M in AUM. Over three years, I helped scale it to $255M — but more importantly, I built the machine that made that scale possible. I product-managed the underwriting tools with engineering, redesigned workflows across Investments, Sales, and Capital Markets, and created the operating model the investment team still runs on. I also maintained a 0.82% variance between internal valuations and third-party appraisals across a $95M subset — a number that matters when you're managing investor confidence at scale.\n\nThe throughline is: take ambiguity, create process, and make the complexity invisible to everyone else. I'm competitive by nature — captained competitive soccer teams my whole life — and I bring that energy to every team I join. I move fast, communicate proactively, and leave things better than I found them.\n\nI'm looking for a role where both sides of my background are valued — the analyst and the operator. Either a tech-forward RE investment firm that cares as much about how they operate as what they buy, or a mission-driven startup where I'm building the internal infrastructure while staying close to the business.`,
  angles:[
    { track:"Startup Ops / CoS", headline:"You've built and scaled — not just executed.", body:"Most CoS candidates are ex-consultants or chiefs of staff from bigger orgs. You've actually built a $255M investment operation from scratch — SOPs, tooling, cross-functional workflows, all of it. That's a different profile." },
    { track:"RE Investment Firm", headline:"You speak both languages fluently.", body:"Most investment professionals can't sit in a product spec session with engineers. Most product people can't underwrite a deal. You can do both — and that's increasingly rare as RE firms build proprietary technology." },
    { track:"Proptech VC", headline:"You're a domain expert, not just an operator.", body:"You've sat on the demand side of everything these VCs invest in. You know what operators actually pay for, what breaks in production, and where the AI helps versus where human judgment is irreplaceable. That perspective is scarce at the VC level." },
  ],
};

const TEMPLATES = [
  { label:"Cold LinkedIn DM — Startup Ops / CoS", context:"Reaching out to a founder, CoS, or ops leader. No mutual connection.",
    body:`Hi [Name],\n\nI've been following [Company] for a while — [one specific thing about what they're building that genuinely interests you].\n\nBackground on me: I'm currently an Investment Manager at Flock Homes, where I've spent three years scaling investment infrastructure from the ground up — building underwriting tools with engineering, running cross-functional execution across 850+ transactions, and designing the operating systems that let a small team move fast without breaking things.\n\nI'm starting to explore what's next, specifically roles where I can sit at the intersection of building and being investor/client-facing at a company doing something real.\n\nWould love to learn more about how [Company] is thinking about [ops / growth / team structure] — open to a 20-minute call if you have bandwidth.\n\nThanks,\nZach` },
  { label:"Warm Intro Request — To a Mutual", context:"Asking someone in your network to make an introduction.",
    subject:"Quick ask — intro to [Name] at [Company]?",
    body:`Hey [Mutual],\n\nHope you're well — [brief personal line if applicable].\n\nI'm starting to quietly explore what's next after Flock and [Company] is on my shortlist. I noticed you're connected to [Target Name] there — would you be comfortable making a quick intro?\n\nHappy to send you a short note you can forward. No pressure at all if it's not a natural fit.\n\nThanks,\nZach` },
  { label:"Cold Email — RE Investment Firm", context:"Reaching out to a VP, Principal, or hiring manager.",
    subject:"Investment operator background — exploring roles at [Company]",
    body:`Hi [Name],\n\nI came across [Company] while researching tech-forward investment platforms — [one specific thing: a deal, a hire, a thesis piece they published].\n\nI'm currently wrapping up three years at Flock Homes, where I scaled the investment operation from $63M to $255M in AUM as one of the first hires on the investments team. Beyond deal execution, I owned the underwriting infrastructure, co-built the tooling with engineering, and maintained sub-1% variance between internal valuations and third-party appraisals across a $95M portfolio subset.\n\nI'm interested in roles where I can combine that investment depth with operational and product thinking — the kind of hire who can do the work and build the system around it.\n\nIf [Company] is growing the investment team or thinking about operational infrastructure, I'd welcome a conversation.\n\nThanks for your time,\nZach Kohn` },
  { label:"Follow-Up After Coffee / Networking Call", context:"Post-meeting follow-up to keep a relationship warm.",
    subject:"Great catching up",
    body:`Hey [Name],\n\nReally enjoyed the conversation — [one specific thing you took away or found interesting].\n\n[Optional: a resource, article, or connection you said you'd share.]\n\nI'll keep you posted as things develop on my end. If anything comes up at [Company] that seems like a fit, I'd love to hear about it — and same goes in reverse.\n\nThanks again,\nZach` },
  { label:"Recruiter Response — Inbound Interest", context:"A recruiter reaches out. Stay low-commitment, learn more.",
    subject:"Re: [Role] at [Company]",
    body:`Hi [Recruiter],\n\nThanks for reaching out — [Company] is actually on my radar, so good timing.\n\nI'm selectively exploring at the moment. A few things that make a role compelling for me: meaningful ownership over building something (not just running it), comp in the $175K–$200K+ range, and a team I can genuinely learn from.\n\nHappy to jump on a quick call to hear more about the role and whether there's a fit. What does your timeline look like?\n\nZach` },
  { label:"Cold Outreach — Proptech VC", context:"Reaching out to a partner or principal at a proptech VC. Frame as peer conversation, not job ask.",
    body:`Hi [Name],\n\nI've been following [Firm]'s portfolio closely — [specific portfolio company or thesis point that connects to your work].\n\nI spent three years at Flock Homes as one of the first investment hires, scaling from $63M to $255M AUM. What made the role unusual is that I sat on both sides of the equation you're investing in: doing the actual underwriting and deal execution, while simultaneously building the tooling and operational infrastructure that made scale possible alongside engineering.\n\nI have a fairly specific POV on where AI genuinely helps in RE investment operations versus where it creates noise — built from real production experience, not theory.\n\nWould love to compare notes sometime if you're open to it.\n\nZach Kohn` },
];

const TRAJ = [
  { id:"tr1", icon:"🚀", roleType:"Chief of Staff — Mission-Driven Startup", track:"Startup Ops", entryTitle:"CoS / Head of Ops", earningCeiling:"$350K–$600K+ (with liquidity event equity)",
    stages:[
      { label:"Entry (Year 0–1)", title:"CoS / Head of Ops",         comp:"$175K–$210K",  bonus:"10–20% performance bonus",   equity:"0.1%–0.5% options (4yr vest)", desc:"Running the founder's operating rhythm, owning cross-functional initiatives, building internal infrastructure. Heavy 0→1 work." },
      { label:"Growth (Year 2–3)", title:"VP of Operations / COO-track", comp:"$210K–$260K", bonus:"15–25% + refresh grants",  equity:"Refresh grants; total at 0.3–0.8%", desc:"Own a P&L or major function. Move from generalist operator to owning a domain (growth, partnerships, product ops)." },
      { label:"Breakout (Year 4–5+)", title:"COO / Founding role at next co", comp:"$260K–$350K+", bonus:"25–40% or profit share", equity:"0.5%–3% as COO or co-founder", desc:"Either COO at Series B+ or use credibility to join next company as founding operator with meaningful equity." },
    ],
    benefits:["Fastest path to COO/operator credibility in startup ecosystem","Equity upside if you pick the right company early","Broad exposure — touch every function","Strong network compounding: founders know founders","Comp can accelerate quickly at Series A→B inflection"],
    risks:["CoS role can be poorly defined — scope creep is real","Equity may be worthless if company doesn't exit","Career risk if company fails in year 1–2","Less domain depth — may feel like you left RE expertise behind","Salary may not clear $200K at seed/Series A without negotiation"],
  },
  { id:"tr2", icon:"🏢", roleType:"Investment Manager / Principal — Tech-Forward RE Firm", track:"RE Investment", entryTitle:"Sr. Associate / Investment Manager", earningCeiling:"$500K–$1M+ (carry + base at senior levels)",
    stages:[
      { label:"Entry (Year 0–2)", title:"Inv. Manager / Sr. Associate", comp:"$150K–$200K base", bonus:"20–40% bonus (deal-tied)", equity:"Carry: 0.5–1% of fund (deferred)", desc:"Own a deal pipeline or asset vertical. Lead underwriting, IC memos, and asset management on a portfolio subset." },
      { label:"Growth (Year 2–4)", title:"Principal / VP of Investments",  comp:"$200K–$280K base", bonus:"25–50% + carry",        equity:"Carried interest: 1%–2% of fund, deferred 5–7yr", desc:"Source and lead deals independently. Sit in IC. Manage junior team. Build a market specialty." },
      { label:"Breakout (Year 5+)", title:"MD / Partner / CIO",            comp:"$280K–$450K base", bonus:"50–100%+ bonus",        equity:"Significant carry on multiple funds", desc:"Lead a fund or major vertical. P&L ownership. Investor relations. Comp primarily carry at this level." },
    ],
    benefits:["Strongest trajectory if you want to stay asset-class-native","Carry can be generational wealth at the right fund","Clearest title progression in institutional finance","Your underwriting + product combo is genuinely rare here","High respect for domain depth you've already built"],
    risks:["Carry is deferred and illiquid — may wait 5–7 years to see it","Slower base salary ramp vs. startup CoS","Less 0→1 building — most firms have established processes","Culture can be insular / harder to break into without network","Tech-forward RE firms are still a narrow set of companies"],
  },
  { id:"tr3", icon:"⚙️", roleType:"Head of Operations / VP Ops — Proptech", track:"Both", entryTitle:"Head of Operations / Director", earningCeiling:"$350K–$500K+ (COO at growth-stage proptech)",
    stages:[
      { label:"Entry (Year 0–1)", title:"Head of Ops / Director", comp:"$160K–$200K base", bonus:"10–20% bonus", equity:"0.1%–0.4% options", desc:"Own the operating system of the company. Build cross-functional infrastructure. Work directly with founders/C-suite." },
      { label:"Growth (Year 2–3)", title:"VP of Operations",       comp:"$200K–$260K base", bonus:"15–25% bonus", equity:"Refresh grants + bonus eligible", desc:"Lead a team. Expand scope to include finance, legal, or people ops. Own key vendor/partner relationships." },
      { label:"Breakout (Year 4+)", title:"COO / GM of Business Unit", comp:"$260K–$380K base", bonus:"25–40% bonus", equity:"Senior equity + carry if real estate fund", desc:"Run an entire business unit or the company. Comp influenced by whether you're at a fund or pure SaaS." },
    ],
    benefits:["Lets you stay close to real estate without being purely a finance role","Strong demand — every scaling proptech needs this hire","Your product + underwriting combination is the exact profile they want","Path to COO realistic within 4–5 years","Faster learning curve than pure investment roles"],
    risks:["Proptech is still risky — many companies haven't found PMF","Ops roles can be reactive — firefighting vs. building","Equity only valuable with a successful exit","Title 'Head of Ops' is generic — scope varies wildly by company","May drift from investment work over time"],
  },
];

const STATUS_CFG = {
  "Research":        { color:"#6B7280", bg:"#F3F4F6" },
  "Warm Contact":    { color:C.amber,   bg:C.amberBg },
  "In Conversation": { color:C.blue,    bg:C.blueBg  },
  "Applied":         { color:"#7A5C8A", bg:"#F3EEF8" },
  "Interviewing":    { color:C.green,   bg:C.greenBg },
  "Passed":          { color:C.red,     bg:C.redBg   },
};
const PRI_DOT = { High:C.green, Medium:C.gold, Low:C.muted };
const uid = () => Math.random().toString(36).slice(2,9);
const todayIdx = () => { const d=new Date().getDay(); return d===0?6:d-1; };

// ─── Small shared components ──────────────────────────────────────
function Badge({ status }) {
  const cfg = STATUS_CFG[status]||{ color:"#888", bg:"#eee" };
  return <span style={{ fontSize:11, fontWeight:600, padding:"3px 9px", borderRadius:20, background:cfg.bg, color:cfg.color }}>{status}</span>;
}
function Tag({ children, color=C.muted, bg="#F0EEEA" }) {
  return <span style={{ fontSize:11, fontWeight:500, padding:"2px 8px", borderRadius:10, background:bg, color }}>{children}</span>;
}
function SectionHead({ children }) {
  return <div style={{ fontFamily:"'DM Serif Display',serif", fontSize:22, color:C.dark, marginBottom:4 }}>{children}</div>;
}
function Sub({ children }) {
  return <div style={{ fontSize:13, color:C.muted, marginBottom:22, lineHeight:1.6 }}>{children}</div>;
}

// ════════════════════════════════════════════════════════════════
// TAB 1 · DAILY TRACKER
// ════════════════════════════════════════════════════════════════
function DailyTracker({ checked, setChecked }) {
  const [selDay, setSelDay] = useState(todayIdx());
  const [wkOff,  setWkOff]  = useState(0);
  const day    = WEEK[selDay];
  const k      = (id) => `${wkOff}-${id}`;
  const doneCt = day.tasks.filter(t => checked[k(t.id)]).length;
  const allDone = doneCt === day.tasks.length;
  const toggle = (id) => setChecked(prev => ({ ...prev, [k(id)]: !prev[k(id)] }));
  const wkLabel = wkOff===0?"This Week":wkOff===-1?"Last Week":`Week ${wkOff>0?"+":""}${wkOff}`;

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:20 }}>
        <div><SectionHead>Daily Tracker</SectionHead><Sub>Check off tasks as you complete them. Consistency is the whole game.</Sub></div>
        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
          <button onClick={()=>setWkOff(w=>w-1)} style={navBtn}>‹</button>
          <span style={{ fontSize:12, fontWeight:600, color:C.dark, minWidth:80, textAlign:"center" }}>{wkLabel}</span>
          <button onClick={()=>setWkOff(w=>w+1)} style={navBtn}>›</button>
        </div>
      </div>

      <div style={{ display:"flex", gap:6, marginBottom:24, flexWrap:"wrap" }}>
        {WEEK.map((d,i) => {
          const ct = d.tasks.filter(t=>checked[`${wkOff}-${t.id}`]).length;
          const isA = selDay===i;
          return (
            <button key={d.day} onClick={()=>setSelDay(i)} style={{ border:isA?`2px solid ${d.color}`:"2px solid transparent", background:isA?d.colorBg:C.card, borderRadius:10, padding:"10px 14px", cursor:"pointer", fontFamily:"inherit", textAlign:"center", boxShadow:isA?`0 2px 8px ${d.color}22`:"none" }}>
              <div style={{ fontSize:11, fontWeight:700, color:isA?d.color:C.muted, textTransform:"uppercase", letterSpacing:"0.06em" }}>{d.short}</div>
              <div style={{ fontSize:11, color:isA?d.color:C.muted, marginTop:2 }}>{d.theme}</div>
              <div style={{ marginTop:4, fontSize:10, color:ct===d.tasks.length&&d.tasks.length>0?C.green:C.muted }}>{ct}/{d.tasks.length}</div>
            </button>
          );
        })}
      </div>

      <div style={{ background:C.card, borderRadius:14, border:`1px solid ${C.border}`, overflow:"hidden", marginBottom:16 }}>
        <div style={{ background:day.color, padding:"16px 24px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <div>
            <div style={{ fontFamily:"'DM Serif Display',serif", fontSize:20, color:"#fff" }}>{day.day}</div>
            <div style={{ fontSize:12, color:"rgba(255,255,255,0.7)", marginTop:2 }}>Focus: {day.theme}</div>
          </div>
          <div style={{ textAlign:"right" }}>
            <div style={{ fontSize:26, fontWeight:700, color:"#fff" }}>{doneCt}/{day.tasks.length}</div>
            <div style={{ fontSize:11, color:"rgba(255,255,255,0.6)" }}>tasks done</div>
          </div>
        </div>
        <div style={{ height:4, background:"#eee" }}>
          <div style={{ height:4, background:day.color, width:`${(doneCt/Math.max(day.tasks.length,1))*100}%`, transition:"width 0.3s" }} />
        </div>
        <div style={{ padding:"20px 24px" }}>
          {day.tasks.map((task,ti) => {
            const done = !!checked[k(task.id)];
            return (
              <div key={task.id} onClick={()=>toggle(task.id)} style={{ display:"flex", alignItems:"flex-start", gap:14, padding:"12px 0", borderBottom:ti<day.tasks.length-1?`1px solid ${C.border}`:"none", cursor:"pointer", userSelect:"none" }}>
                <div style={{ width:22, height:22, borderRadius:6, border:`2px solid ${done?day.color:C.border}`, background:done?day.color:"#fff", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, marginTop:1, transition:"all 0.15s" }}>
                  {done && <span style={{ color:"#fff", fontSize:12, fontWeight:700 }}>✓</span>}
                </div>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:14, color:done?C.muted:C.dark, textDecoration:done?"line-through":"none", lineHeight:1.5 }}>{task.label}</div>
                  <div style={{ fontSize:11, color:C.muted, marginTop:3 }}>⏱ {task.time}</div>
                </div>
              </div>
            );
          })}
          {allDone && (
            <div style={{ marginTop:16, background:C.greenBg, borderRadius:8, padding:"12px 16px", display:"flex", alignItems:"center", gap:10 }}>
              <span style={{ fontSize:20 }}>🎯</span>
              <div style={{ fontSize:13, fontWeight:600, color:C.green }}>Day complete. Strong work — consistency is the whole game.</div>
            </div>
          )}
        </div>
      </div>

      <div style={{ background:C.card, borderRadius:12, border:`1px solid ${C.border}`, padding:16, marginBottom:16 }}>
        <div style={{ fontSize:12, fontWeight:600, color:C.muted, textTransform:"uppercase", letterSpacing:"0.07em", marginBottom:12 }}>Weekly Progress</div>
        <div style={{ display:"flex", gap:8 }}>
          {WEEK.map((d,i) => {
            const ct = d.tasks.filter(t=>checked[`${wkOff}-${t.id}`]).length;
            const pct = ct/Math.max(d.tasks.length,1);
            return (
              <div key={d.day} style={{ flex:1, textAlign:"center" }}>
                <div style={{ height:48, background:"#F0EEEA", borderRadius:6, overflow:"hidden", position:"relative", marginBottom:4 }}>
                  <div style={{ position:"absolute", bottom:0, left:0, right:0, height:`${pct*100}%`, background:d.color, opacity:0.85, borderRadius:4, transition:"height 0.3s" }} />
                </div>
                <div style={{ fontSize:10, color:i===selDay?d.color:C.muted, fontWeight:i===selDay?700:400 }}>{d.short}</div>
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ background:C.dark, borderRadius:12, padding:24, color:"#fff" }}>
        <div style={{ fontFamily:"'DM Serif Display',serif", fontSize:17, color:C.gold, marginBottom:16 }}>5 Rules of Your Search</div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
          {[
            ["Never cold apply without context first","Every application should be preceded by a warm touchpoint. Applications without context are noise."],
            ["One personalised message beats ten generic ones","Reference something specific. Generic outreach is worse than no outreach."],
            ["Your differentiator is the combination","Any investor can underwrite. Any operator can build process. Almost no one does both fluently."],
            ["Track everything — precision compounds","Every conversation, intro, and follow-up goes in the tracker."],
            ["Stay employed until you're not","You're not in a rush. That gives you leverage. Be selective."],
          ].map(([t,b]) => (
            <div key={t} style={{ borderLeft:`2px solid ${C.gold}`, paddingLeft:12 }}>
              <div style={{ fontSize:13, fontWeight:600, marginBottom:4 }}>{t}</div>
              <div style={{ fontSize:12, color:"rgba(255,255,255,0.55)", lineHeight:1.6 }}>{b}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
// TAB 2 · COMPANIES & ROLES
// ════════════════════════════════════════════════════════════════
function CompanyCard({ co, upd, addR, updR, delR, onDelete }) {
  const [open,    setOpen]    = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft,   setDraft]   = useState({ ...co });

  useEffect(() => { if (!editing) setDraft({ ...co }); }, [co, editing]);

  const saveEdits = () => { upd(co.id, () => ({ ...draft })); setEditing(false); };
  const cancelEdits = () => { setDraft({ ...co }); setEditing(false); };

  const fld = (k, l, opts) => (
    <div key={k}>
      <div style={{ fontSize:10, color:C.muted, marginBottom:3, fontWeight:600, textTransform:"uppercase", letterSpacing:"0.05em" }}>{l}</div>
      {opts
        ? <select value={draft[k]} onChange={e=>setDraft(d=>({...d,[k]:e.target.value}))} style={{ ...inp, fontSize:12 }}>{opts.map(o=><option key={o}>{o}</option>)}</select>
        : <input  value={draft[k]||""} onChange={e=>setDraft(d=>({...d,[k]:e.target.value}))} style={{ ...inp, fontSize:12 }}/>}
    </div>
  );

  return (
    <div style={{ background:C.card, borderRadius:12, border:`1px solid ${C.border}`, overflow:"hidden", borderLeft:`3px solid ${PRI_DOT[co.priority]||C.muted}` }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"14px 18px", cursor:"pointer" }} onClick={()=>setOpen(o=>!o)}>
        <div style={{ display:"flex", alignItems:"center", gap:12 }}>
          <div style={{ width:8, height:8, borderRadius:"50%", background:PRI_DOT[co.priority], flexShrink:0 }}/>
          <div>
            <div style={{ fontSize:14, fontWeight:700, color:C.dark }}>{co.name}</div>
            <div style={{ display:"flex", gap:6, marginTop:3, flexWrap:"wrap" }}>
              {co.type  && <Tag>{co.type}</Tag>}
              {co.stage && <Tag>{co.stage}</Tag>}
              <Tag color={C.blue} bg={C.blueBg}>{co.track}</Tag>
              {co.roles.length>0 && <Tag color={C.green} bg={C.greenBg}>{co.roles.length} role{co.roles.length>1?"s":""}</Tag>}
            </div>
          </div>
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
          <select value={co.status} onClick={e=>e.stopPropagation()}
            onChange={e=>{ e.stopPropagation(); upd(co.id, c=>({...c, status:e.target.value})); }}
            style={{ fontSize:11, fontFamily:"inherit", border:`1px solid ${C.border}`, borderRadius:6, padding:"4px 8px", background:"#fff", cursor:"pointer", color:C.dark }}>
            {Object.keys(STATUS_CFG).map(s=><option key={s}>{s}</option>)}
          </select>
          <Badge status={co.status}/>
          <button onClick={e=>{ e.stopPropagation(); setEditing(true); setOpen(true); }} title="Edit company details"
            style={{ background:"none", border:`1px solid ${C.border}`, borderRadius:6, padding:"3px 8px", cursor:"pointer", fontSize:12, color:C.muted }}>✏️</button>
          <span style={{ fontSize:10, color:C.muted }}>{open?"▲":"▼"}</span>
        </div>
      </div>

      {open && (
        <div style={{ borderTop:`1px solid ${C.border}`, padding:"16px 18px" }}>
          {editing ? (
            <div>
              <div style={{ fontSize:12, fontWeight:700, color:C.gold, marginBottom:12, textTransform:"uppercase", letterSpacing:"0.07em" }}>Editing — {co.name}</div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:10, marginBottom:10 }}>
                {fld("name","Company Name")}
                {fld("type","Type")}
                {fld("stage","Stage")}
                {fld("url","Website URL")}
                {fld("track","Track",["RE Investment","Startup Ops","Both"])}
                {fld("priority","Priority",["High","Medium","Low"])}
                {fld("status","Status",Object.keys(STATUS_CFG))}
              </div>
              <div style={{ marginBottom:12 }}>
                <div style={{ fontSize:10, color:C.muted, marginBottom:3, fontWeight:600, textTransform:"uppercase", letterSpacing:"0.05em" }}>Notes / Angle</div>
                <textarea value={draft.notes||""} onChange={e=>setDraft(d=>({...d,notes:e.target.value}))} style={{ ...inp, height:72, resize:"vertical", fontSize:13 }} placeholder="Your angle, contacts, reminders..."/>
              </div>
              <div style={{ display:"flex", gap:8 }}>
                <button onClick={saveEdits}   style={{ ...actBtn, background:C.dark, color:"#fff" }}>Save Changes</button>
                <button onClick={cancelEdits} style={{ ...actBtn, background:"#fff", color:C.muted, border:`1px solid ${C.border}` }}>Cancel</button>
              </div>
            </div>
          ) : (
            <div>
              {co.notes
                ? <div style={{ marginBottom:16, padding:"10px 14px", background:"#FAFAF8", borderRadius:8, borderLeft:`2px solid ${C.gold}`, fontSize:13, color:"#555", lineHeight:1.7 }}>{co.notes}</div>
                : <div style={{ marginBottom:16, fontSize:12, color:C.muted, fontStyle:"italic" }}>No notes yet — click ✏️ to add your angle, key contacts, and reminders.</div>
              }
              <div style={{ marginBottom:12 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8 }}>
                  <div style={{ fontSize:11, fontWeight:700, color:C.muted, textTransform:"uppercase", letterSpacing:"0.07em" }}>Roles Tracking</div>
                  <button onClick={()=>addR(co.id)} style={{ ...actBtn, fontSize:11, padding:"4px 10px", background:C.goldLight, color:C.amber }}>+ Add Role</button>
                </div>
                {co.roles.length===0 && <div style={{ fontSize:12, color:C.muted, fontStyle:"italic" }}>No roles added yet.</div>}
                {co.roles.map(role=>(
                  <div key={role.id} style={{ background:"#FAFAF8", borderRadius:8, border:`1px solid ${C.border}`, padding:12, marginBottom:8 }}>
                    <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr auto", gap:10, marginBottom:8 }}>
                      <div><div style={{ fontSize:10, color:C.muted, marginBottom:3 }}>Role Title</div><input value={role.title} onChange={e=>updR(co.id,role.id,"title",e.target.value)} style={{ ...inp, fontSize:12 }} placeholder="e.g. Head of Operations"/></div>
                      <div><div style={{ fontSize:10, color:C.muted, marginBottom:3 }}>Job Link</div><input value={role.link} onChange={e=>updR(co.id,role.id,"link",e.target.value)} style={{ ...inp, fontSize:12 }} placeholder="URL to posting"/></div>
                      <div style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"flex-end", gap:6 }}>
                        <label style={{ display:"flex", alignItems:"center", gap:5, fontSize:11, color:C.muted, cursor:"pointer" }}>
                          <input type="checkbox" checked={role.applied} onChange={e=>updR(co.id,role.id,"applied",e.target.checked)}/>Applied
                        </label>
                        <button onClick={()=>delR(co.id,role.id)} style={{ ...actBtn, fontSize:10, padding:"2px 8px", background:C.redBg, color:C.red }}>✕</button>
                      </div>
                    </div>
                    <input value={role.notes} onChange={e=>updR(co.id,role.id,"notes",e.target.value)} style={{ ...inp, fontSize:12 }} placeholder="Notes on this role..."/>
                    {role.link && <a href={role.link} target="_blank" rel="noreferrer" style={{ fontSize:11, color:C.gold, display:"block", marginTop:6 }}>View posting ↗</a>}
                  </div>
                ))}
              </div>
              <div style={{ display:"flex", gap:10, alignItems:"center", flexWrap:"wrap", paddingTop:8, borderTop:`1px solid ${C.border}` }}>
                <div style={{ fontSize:11, color:C.muted }}>Priority:</div>
                {["High","Medium","Low"].map(p=>(
                  <button key={p} onClick={()=>upd(co.id,c=>({...c,priority:p}))} style={{ ...filtBtn, background:co.priority===p?PRI_DOT[p]:C.card, color:co.priority===p?"#fff":C.muted, fontSize:11 }}>{p}</button>
                ))}
                <button onClick={()=>setEditing(true)} style={{ ...actBtn, fontSize:11, padding:"4px 12px", background:C.goldLight, color:C.amber, marginLeft:"auto" }}>✏️ Edit Details</button>
                {co.url && <a href={co.url} target="_blank" rel="noreferrer" style={{ fontSize:11, color:C.gold }}>Visit site ↗</a>}
                <button onClick={onDelete} style={{ ...actBtn, fontSize:11, padding:"4px 10px", background:C.redBg, color:C.red }}>Remove</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function CompanyTracker({ companies, setCompanies }) {
  const [filter,   setFilter]   = useState("All");
  const [stFilter, setStFilter] = useState("All");
  const [showAdd,  setShowAdd]  = useState(false);
  const [newCo,    setNewCo]    = useState({ name:"", type:"", stage:"", track:"Both", status:"Research", priority:"Medium", url:"", notes:"" });

  const filtered = companies.filter(c => {
    const tOk = filter==="All" || c.track===filter || c.track==="Both";
    const sOk = stFilter==="All" || c.status===stFilter;
    return tOk && sOk;
  });

  const upd  = (id,fn) => setCompanies(cs => cs.map(c => c.id===id ? fn(c) : c));
  const addR = (coId) => upd(coId, c => ({ ...c, roles:[...c.roles, { id:uid(), title:"New Role", link:"", applied:false, notes:"" }] }));
  const updR = (coId,rId,field,val) => upd(coId, c => ({ ...c, roles:c.roles.map(r => r.id===rId?{...r,[field]:val}:r) }));
  const delR = (coId,rId) => upd(coId, c => ({ ...c, roles:c.roles.filter(r=>r.id!==rId) }));
  const addCo = () => {
    if(!newCo.name.trim()) return;
    setCompanies(cs=>[...cs,{...newCo,id:uid(),roles:[]}]);
    setNewCo({ name:"",type:"",stage:"",track:"Both",status:"Research",priority:"Medium",url:"",notes:"" });
    setShowAdd(false);
  };

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:20 }}>
        <div>
          <SectionHead>Companies & Roles</SectionHead>
          <Sub>{companies.length} companies · {companies.reduce((a,c)=>a+c.roles.length,0)} roles tracked</Sub>
        </div>
        <button onClick={()=>setShowAdd(!showAdd)} style={{ ...actBtn, background:C.dark, color:"#fff" }}>+ Add Company</button>
      </div>

      {showAdd && (
        <div style={{ background:C.card, borderRadius:12, border:`1px solid ${C.gold}`, padding:20, marginBottom:20 }}>
          <div style={{ fontSize:13, fontWeight:700, color:C.dark, marginBottom:14 }}>New Company</div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:12, marginBottom:12 }}>
            {[{k:"name",l:"Company Name *"},{k:"type",l:"Type (e.g. Proptech, REIT)"},{k:"stage",l:"Stage (e.g. Series B)"},{k:"url",l:"Website URL"}].map(f=>(
              <div key={f.k}><div style={{ fontSize:11, color:C.muted, marginBottom:4 }}>{f.l}</div>
              <input value={newCo[f.k]} onChange={e=>setNewCo(n=>({...n,[f.k]:e.target.value}))} style={inp} placeholder={f.l}/></div>
            ))}
            {[{k:"track",l:"Track",opts:["RE Investment","Startup Ops","Both"]},{k:"priority",l:"Priority",opts:["High","Medium","Low"]},{k:"status",l:"Status",opts:Object.keys(STATUS_CFG)}].map(f=>(
              <div key={f.k}><div style={{ fontSize:11, color:C.muted, marginBottom:4 }}>{f.l}</div>
              <select value={newCo[f.k]} onChange={e=>setNewCo(n=>({...n,[f.k]:e.target.value}))} style={inp}>{f.opts.map(o=><option key={o}>{o}</option>)}</select></div>
            ))}
          </div>
          <div style={{ marginBottom:12 }}>
            <div style={{ fontSize:11, color:C.muted, marginBottom:4 }}>Notes / Your Angle</div>
            <textarea value={newCo.notes} onChange={e=>setNewCo(n=>({...n,notes:e.target.value}))} style={{ ...inp, height:60, resize:"vertical" }} placeholder="Why this company? What's your angle?"/>
          </div>
          <div style={{ display:"flex", gap:8 }}>
            <button onClick={addCo} style={{ ...actBtn, background:C.dark, color:"#fff" }}>Save Company</button>
            <button onClick={()=>setShowAdd(false)} style={{ ...actBtn, background:"#fff", color:C.muted, border:`1px solid ${C.border}` }}>Cancel</button>
          </div>
        </div>
      )}

      <div style={{ display:"flex", gap:8, marginBottom:16, flexWrap:"wrap" }}>
        {["All","RE Investment","Startup Ops"].map(f=>(
          <button key={f} onClick={()=>setFilter(f)} style={{ ...filtBtn, background:filter===f?C.dark:C.card, color:filter===f?"#fff":C.muted }}>{f}</button>
        ))}
        <div style={{ width:1, background:C.border, margin:"0 4px" }}/>
        {["All",...Object.keys(STATUS_CFG)].map(s=>(
          <button key={s} onClick={()=>setStFilter(s)} style={{ ...filtBtn, background:stFilter===s?(STATUS_CFG[s]?.bg||C.dark):C.card, color:stFilter===s?(STATUS_CFG[s]?.color||"#fff"):C.muted }}>{s}</button>
        ))}
      </div>

      <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
        {filtered.map(co=>(
          <CompanyCard key={co.id} co={co} upd={upd} addR={addR} updR={updR} delR={delR} onDelete={()=>setCompanies(cs=>cs.filter(c=>c.id!==co.id))}/>
        ))}
        {filtered.length===0 && <div style={{ textAlign:"center", padding:"40px 20px", color:C.muted, fontSize:13 }}>No companies match this filter.</div>}
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
// TAB 3 · TRAJECTORY & COMP
// ════════════════════════════════════════════════════════════════
function Trajectory() {
  const [sel, setSel] = useState("tr1");
  const [tab, setTab] = useState("path");
  const tr = TRAJ.find(t=>t.id===sel);
  return (
    <div>
      <SectionHead>Career Trajectory & Compensation</SectionHead>
      <Sub>Base, bonus, and equity benchmarks for each path — including what to expect when JDs don't specify.</Sub>
      <div style={{ display:"flex", flexDirection:"column", gap:8, marginBottom:24 }}>
        {TRAJ.map(t=>(
          <button key={t.id} onClick={()=>setSel(t.id)} style={{ display:"flex", alignItems:"center", gap:14, padding:"14px 18px", background:sel===t.id?C.dark:C.card, border:`1px solid ${sel===t.id?C.dark:C.border}`, borderRadius:10, cursor:"pointer", fontFamily:"inherit", textAlign:"left" }}>
            <span style={{ fontSize:22 }}>{t.icon}</span>
            <div>
              <div style={{ fontSize:14, fontWeight:700, color:sel===t.id?"#fff":C.dark }}>{t.roleType}</div>
              <div style={{ fontSize:11, color:sel===t.id?"rgba(255,255,255,0.55)":C.muted, marginTop:2 }}>Entry: {t.entryTitle} · Ceiling: {t.earningCeiling}</div>
            </div>
          </button>
        ))}
      </div>
      <div style={{ display:"flex", gap:6, marginBottom:20 }}>
        {[["path","📈 Career Path"],["comp","💰 Comp Breakdown"],["benefits","✅ Benefits"],["risks","⚠️ Risks"]].map(([k,l])=>(
          <button key={k} onClick={()=>setTab(k)} style={{ ...filtBtn, background:tab===k?C.dark:C.card, color:tab===k?"#fff":C.muted, fontSize:12 }}>{l}</button>
        ))}
      </div>
      {tab==="path" && (
        <div>
          {tr.stages.map((s,i)=>(
            <div key={i} style={{ display:"flex", gap:0 }}>
              <div style={{ display:"flex", flexDirection:"column", alignItems:"center", width:40, flexShrink:0 }}>
                <div style={{ width:14, height:14, borderRadius:"50%", background:C.gold, border:`3px solid ${C.bg}`, boxShadow:`0 0 0 2px ${C.gold}`, zIndex:1, marginTop:18 }}/>
                {i<tr.stages.length-1 && <div style={{ width:2, flex:1, background:`linear-gradient(to bottom,${C.gold},${C.goldLight})`, minHeight:40 }}/>}
              </div>
              <div style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:10, padding:"16px 18px", marginBottom:12, flex:1 }}>
                <div style={{ fontSize:11, fontWeight:700, color:C.gold, textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:4 }}>{s.label}</div>
                <div style={{ fontSize:16, fontWeight:700, color:C.dark, marginBottom:8 }}>{s.title}</div>
                <div style={{ display:"flex", gap:8, marginBottom:10, flexWrap:"wrap" }}>
                  <Tag color={C.green} bg={C.greenBg}>💰 Base {s.comp}</Tag>
                  <Tag color={C.amber} bg={C.amberBg}>🎯 Bonus {s.bonus}</Tag>
                  <Tag color={C.blue}  bg={C.blueBg}>🔑 Equity {s.equity}</Tag>
                </div>
                <div style={{ fontSize:13, color:"#555", lineHeight:1.7 }}>{s.desc}</div>
              </div>
            </div>
          ))}
          <div style={{ background:C.dark, borderRadius:10, padding:20 }}>
            <div style={{ fontSize:11, color:C.gold, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:6 }}>Earning Ceiling</div>
            <div style={{ fontFamily:"'DM Serif Display',serif", fontSize:24, color:"#fff" }}>{tr.earningCeiling}</div>
          </div>
        </div>
      )}
      {tab==="comp" && (
        <div style={{ background:C.card, borderRadius:12, border:`1px solid ${C.border}`, padding:24 }}>
          <div style={{ fontFamily:"'DM Serif Display',serif", fontSize:18, color:C.dark, marginBottom:16 }}>What to Expect When JDs Don't Specify</div>
          {tr.stages.map((s,i)=>(
            <div key={i} style={{ borderRadius:10, border:`1px solid ${C.border}`, overflow:"hidden", marginBottom:12 }}>
              <div style={{ background:C.goldLight, padding:"10px 16px", fontSize:12, fontWeight:700, color:C.amber }}>{s.label} — {s.title}</div>
              <div style={{ padding:16, display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:16 }}>
                {[
                  { label:"Base Salary",    value:s.comp,   icon:"💼", note:"Negotiate to top of range — your 0→1 + product combo justifies it" },
                  { label:"Annual Bonus",   value:s.bonus,  icon:"🎯", note:"Ask explicitly if not stated. Performance-tied at most growth-stage firms" },
                  { label:"Equity / Carry", value:s.equity, icon:"🔑", note:"Request vesting schedule + cliff upfront. Acceleration clause on acquisition is worth asking for" },
                ].map(b=>(
                  <div key={b.label} style={{ background:"#FAFAF8", borderRadius:8, padding:14 }}>
                    <div style={{ fontSize:18, marginBottom:6 }}>{b.icon}</div>
                    <div style={{ fontSize:11, fontWeight:700, color:C.muted, textTransform:"uppercase", letterSpacing:"0.07em", marginBottom:4 }}>{b.label}</div>
                    <div style={{ fontSize:15, fontWeight:700, color:C.dark, marginBottom:6 }}>{b.value}</div>
                    <div style={{ fontSize:11, color:C.muted, lineHeight:1.5 }}>{b.note}</div>
                  </div>
                ))}
              </div>
            </div>
          ))}
          <div style={{ background:C.amberBg, borderRadius:10, padding:16, borderLeft:`3px solid ${C.amber}` }}>
            <div style={{ fontSize:13, fontWeight:700, color:C.amber, marginBottom:6 }}>Negotiation Anchor Points for Your Profile</div>
            <div style={{ fontSize:13, color:"#555", lineHeight:1.8 }}>Your 0.82% appraisal variance, $255M portfolio scale, and product/engineering fluency justify the top of any range. Always ask for equity acceleration on acquisition and a 90-day cliff instead of 1-year where possible.</div>
          </div>
        </div>
      )}
      {tab==="benefits" && (
        <div style={{ background:C.card, borderRadius:12, border:`1px solid ${C.border}`, padding:24 }}>
          <div style={{ fontFamily:"'DM Serif Display',serif", fontSize:18, color:C.dark, marginBottom:16 }}>Why this path works for you</div>
          {tr.benefits.map((b,i)=>(
            <div key={i} style={{ display:"flex", gap:12, padding:"10px 14px", background:C.greenBg, borderRadius:8, borderLeft:`3px solid ${C.green}`, marginBottom:8 }}>
              <span style={{ color:C.green, fontWeight:700, flexShrink:0 }}>✓</span>
              <span style={{ fontSize:13, color:"#333", lineHeight:1.6 }}>{b}</span>
            </div>
          ))}
        </div>
      )}
      {tab==="risks" && (
        <div style={{ background:C.card, borderRadius:12, border:`1px solid ${C.border}`, padding:24 }}>
          <div style={{ fontFamily:"'DM Serif Display',serif", fontSize:18, color:C.dark, marginBottom:16 }}>What to watch out for</div>
          {tr.risks.map((r,i)=>(
            <div key={i} style={{ display:"flex", gap:12, padding:"10px 14px", background:C.amberBg, borderRadius:8, borderLeft:`3px solid ${C.amber}`, marginBottom:8 }}>
              <span style={{ color:C.amber, fontWeight:700, flexShrink:0 }}>⚠</span>
              <span style={{ fontSize:13, color:"#333", lineHeight:1.6 }}>{r}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
// TAB 4 · RESUME
// ════════════════════════════════════════════════════════════════
function ResumeFeedback() {
  const [exp, setExp] = useState(null);
  return (
    <div>
      <SectionHead>Resume Feedback</SectionHead>
      <Sub>Strong foundation. These are the moves that take it from good to sharp.</Sub>
      <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
        {RESUME_FB.map((item,i)=>(
          <div key={i} style={{ background:C.card, borderRadius:10, border:`1px solid ${C.border}`, overflow:"hidden", borderLeft:`3px solid ${item.status==="strong"?"#4ade80":item.status==="trim"?C.amber:C.gold}` }}>
            <button onClick={()=>setExp(exp===i?null:i)} style={{ width:"100%", display:"flex", justifyContent:"space-between", alignItems:"center", padding:"16px 20px", background:"none", border:"none", cursor:"pointer", fontFamily:"inherit" }}>
              <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                <span style={{ fontSize:16 }}>{item.status==="strong"?"✅":item.status==="trim"?"✂️":"🔧"}</span>
                <span style={{ fontSize:14, fontWeight:600, color:C.dark }}>{item.section}</span>
              </div>
              <span style={{ color:C.muted, fontSize:10 }}>{exp===i?"▲":"▼"}</span>
            </button>
            {exp===i && (
              <div style={{ padding:"0 20px 20px" }}>
                <div style={{ fontSize:13, color:"#555", lineHeight:1.7, marginBottom:12 }}><strong style={{ color:C.dark }}>Current: </strong>{item.current}</div>
                <div style={{ background:"#F7F6F3", borderRadius:8, padding:14, fontSize:13, color:"#333", lineHeight:1.8, whiteSpace:"pre-wrap" }}><strong>Fix: </strong>{item.fix}</div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
// TAB 5 · PITCH
// ════════════════════════════════════════════════════════════════
function PitchTab() {
  const [copied, setCopied] = useState(null);
  const [expAngle, setExpAngle] = useState(null);
  const copy = (text, key) => { navigator.clipboard.writeText(text); setCopied(key); setTimeout(()=>setCopied(null),1800); };
  return (
    <div>
      <SectionHead>Your Pitch</SectionHead>
      <Sub>Three versions for different contexts. One-liner opens any cold message.</Sub>
      <div style={{ background:C.dark, borderRadius:10, padding:24, marginBottom:20 }}>
        <div style={{ fontSize:11, fontWeight:600, color:C.gold, textTransform:"uppercase", letterSpacing:"0.1em", marginBottom:10 }}>One-Liner</div>
        <div style={{ fontFamily:"'DM Serif Display',serif", fontSize:18, color:"#fff", lineHeight:1.5, marginBottom:12 }}>"{PITCH.oneLiner}"</div>
        <button onClick={()=>copy(PITCH.oneLiner,"ol")} style={{ fontSize:11, color:"#9e9d97", background:"none", border:"1px solid #444", borderRadius:6, padding:"4px 12px", cursor:"pointer", fontFamily:"inherit" }}>{copied==="ol"?"Copied ✓":"Copy"}</button>
      </div>
      {[{key:"short",label:"30-Second Version",body:PITCH.short},{key:"long",label:"Full Narrative (Call / Interview)",body:PITCH.long}].map(({key,label,body})=>(
        <div key={key} style={{ background:C.card, borderRadius:10, border:`1px solid ${C.border}`, padding:24, marginBottom:16 }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
            <div style={{ fontSize:13, fontWeight:600, color:C.dark }}>{label}</div>
            <button onClick={()=>copy(body,key)} style={{ fontSize:11, color:"#666", background:"none", border:`1px solid ${C.border}`, borderRadius:6, padding:"4px 12px", cursor:"pointer", fontFamily:"inherit" }}>{copied===key?"Copied ✓":"Copy"}</button>
          </div>
          <div style={{ fontSize:13, color:"#555", lineHeight:1.8, whiteSpace:"pre-wrap" }}>{body}</div>
        </div>
      ))}
      <div style={{ fontFamily:"'DM Serif Display',serif", fontSize:18, color:C.dark, marginBottom:14 }}>Your Angle by Track</div>
      {PITCH.angles.map((a,i)=>(
        <div key={i} style={{ background:C.card, borderRadius:10, border:`1px solid ${C.border}`, overflow:"hidden", marginBottom:10 }}>
          <button onClick={()=>setExpAngle(expAngle===i?null:i)} style={{ width:"100%", display:"flex", justifyContent:"space-between", alignItems:"center", padding:"16px 20px", background:"none", border:"none", cursor:"pointer", fontFamily:"inherit", textAlign:"left" }}>
            <div>
              <div style={{ fontSize:11, color:C.gold, fontWeight:600, textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:2 }}>{a.track}</div>
              <div style={{ fontSize:14, fontWeight:600, color:C.dark }}>{a.headline}</div>
            </div>
            <span style={{ color:C.muted, fontSize:10 }}>{expAngle===i?"▲":"▼"}</span>
          </button>
          {expAngle===i && <div style={{ padding:"0 20px 20px", fontSize:13, color:"#555", lineHeight:1.7 }}>{a.body}</div>}
        </div>
      ))}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
// TAB 6 · OUTREACH TEMPLATES
// ════════════════════════════════════════════════════════════════
function OutreachTemplates() {
  const [exp, setExp] = useState(null);
  const [copied, setCopied] = useState(null);
  const copy = (text,k) => { navigator.clipboard.writeText(text); setCopied(k); setTimeout(()=>setCopied(null),1800); };
  return (
    <div>
      <SectionHead>Outreach Templates</SectionHead>
      <Sub>Always personalise the bracketed sections. Three extra minutes always outperforms a generic send.</Sub>
      <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
        {TEMPLATES.map((t,i)=>(
          <div key={i} style={{ background:C.card, borderRadius:10, border:`1px solid ${C.border}`, overflow:"hidden" }}>
            <button onClick={()=>setExp(exp===i?null:i)} style={{ width:"100%", display:"flex", justifyContent:"space-between", alignItems:"center", padding:"16px 20px", background:"none", border:"none", cursor:"pointer", fontFamily:"inherit" }}>
              <div>
                <div style={{ fontSize:14, fontWeight:600, color:C.dark, textAlign:"left" }}>{t.label}</div>
                <div style={{ fontSize:12, color:C.muted, marginTop:2, textAlign:"left" }}>{t.context}</div>
              </div>
              <span style={{ color:C.muted, fontSize:10, flexShrink:0, marginLeft:12 }}>{exp===i?"▲":"▼"}</span>
            </button>
            {exp===i && (
              <div style={{ padding:"0 20px 20px" }}>
                {t.subject && <div style={{ background:"#F7F6F3", borderRadius:6, padding:"8px 14px", marginBottom:10, fontSize:12, color:"#555" }}><strong>Subject: </strong>{t.subject}</div>}
                <div style={{ background:"#F7F6F3", borderRadius:8, padding:16, fontSize:13, color:"#333", lineHeight:1.9, whiteSpace:"pre-wrap", marginBottom:12 }}>{t.body}</div>
                <button onClick={()=>copy(t.body,`tmpl-${i}`)} style={{ ...actBtn, background:C.dark, color:"#fff", fontSize:12 }}>{copied===`tmpl-${i}`?"Copied ✓":"Copy message"}</button>
              </div>
            )}
          </div>
        ))}
      </div>
      <div style={{ background:"#FFFBF0", border:"1px solid #F0E5B8", borderRadius:10, padding:20, marginTop:24 }}>
        <div style={{ fontSize:13, fontWeight:600, color:"#92721A", marginBottom:6 }}>The Golden Rule of Outreach</div>
        <div style={{ fontSize:13, color:"#78600E", lineHeight:1.7 }}>Never send a message you couldn't defend as genuinely personal. If you can't explain in one sentence why you reached out to <em>this specific person</em> at <em>this specific company</em>, rewrite it first.</div>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
// ROOT APP — Supabase persistence
// ════════════════════════════════════════════════════════════════
const TABS = [
  { label:"Daily Tracker",     icon:"✓"  },
  { label:"Companies & Roles", icon:"🏢" },
  { label:"Trajectory & Comp", icon:"📈" },
  { label:"Resume",            icon:"📄" },
  { label:"Pitch",             icon:"🎯" },
  { label:"Outreach",          icon:"✉️" },
];

export default function App() {
  const [tab,       setTab]       = useState(0);
  const [checked,   setChecked]   = useState({});
  const [companies, setCompanies] = useState(INIT_COS);
  const [ready,     setReady]     = useState(false);
  const [saving,    setSaving]    = useState(false);
  const [saveMsg,   setSaveMsg]   = useState("");

  // ── Load from Supabase on mount ──
  useEffect(() => {
    (async () => {
      const [ch, cos] = await Promise.all([
        dbLoad("zk-checked",   {}),
        dbLoad("zk-companies", INIT_COS),
      ]);
      setChecked(ch);
      setCompanies(Array.isArray(cos) ? cos : INIT_COS);
      setReady(true);
    })();
  }, []);

  // ── Debounced save: checked ──
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(async () => {
      setSaving(true);
      await dbSave("zk-checked", checked);
      setSaveMsg("Saved ✓");
      setSaving(false);
      setTimeout(() => setSaveMsg(""), 1500);
    }, 800);
    return () => clearTimeout(t);
  }, [checked, ready]);

  // ── Debounced save: companies ──
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(async () => {
      setSaving(true);
      await dbSave("zk-companies", companies);
      setSaveMsg("Saved ✓");
      setSaving(false);
      setTimeout(() => setSaveMsg(""), 1500);
    }, 800);
    return () => clearTimeout(t);
  }, [companies, ready]);

  const handleSetChecked = useCallback((fn) => setChecked(fn), []);
  const handleSetCos = useCallback((fn) => setCompanies(prev => typeof fn==="function" ? fn(prev) : fn), []);

  if (!ready) return (
    <div style={{ fontFamily:"'DM Sans',sans-serif", background:C.bg, minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center" }}>
      <div style={{ textAlign:"center" }}>
        <div style={{ fontFamily:"'DM Serif Display',serif", fontSize:22, color:C.dark, marginBottom:8 }}>Loading your dashboard…</div>
        <div style={{ fontSize:13, color:C.muted }}>Connecting to database</div>
      </div>
    </div>
  );

  return (
    <div style={{ fontFamily:"'DM Sans',sans-serif", background:C.bg, minHeight:"100vh" }}>
      <div style={{ background:C.dark, padding:"22px 32px 0", position:"sticky", top:0, zIndex:100 }}>
        <div style={{ maxWidth:960, margin:"0 auto" }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
            <div>
              <div style={{ fontFamily:"'DM Serif Display',serif", fontSize:22, color:"#fff", letterSpacing:"-0.3px" }}>Zach Kohn — Career OS</div>
              <div style={{ fontSize:11, color:"rgba(255,255,255,0.35)", marginTop:2 }}>
                {saving ? "Saving to database…" : saveMsg ? saveMsg : "All changes saved to database · accessible from any device"}
              </div>
            </div>
            <div style={{ background:"rgba(201,168,76,0.15)", border:`1px solid ${C.gold}`, borderRadius:8, padding:"7px 14px", textAlign:"right" }}>
              <div style={{ fontSize:10, color:C.gold, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.1em" }}>Target Comp</div>
              <div style={{ fontSize:15, fontWeight:700, color:C.gold }}>$175K – $200K+</div>
            </div>
          </div>
          <div style={{ display:"flex", gap:2, overflowX:"auto" }}>
            {TABS.map((t,i)=>(
              <button key={t.label} onClick={()=>setTab(i)} style={{ display:"flex", alignItems:"center", gap:6, padding:"9px 16px", border:"none", cursor:"pointer", fontFamily:"inherit", fontSize:12, fontWeight:500, borderRadius:"7px 7px 0 0", whiteSpace:"nowrap", background:tab===i?C.bg:"transparent", color:tab===i?C.dark:"rgba(255,255,255,0.45)" }}>
                <span style={{ fontSize:13 }}>{t.icon}</span>{t.label}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div style={{ maxWidth:960, margin:"0 auto", padding:"32px 32px 80px" }}>
        {tab===0 && <DailyTracker  checked={checked}    setChecked={handleSetChecked}/>}
        {tab===1 && <CompanyTracker companies={companies} setCompanies={handleSetCos}/>}
        {tab===2 && <Trajectory/>}
        {tab===3 && <ResumeFeedback/>}
        {tab===4 && <PitchTab/>}
        {tab===5 && <OutreachTemplates/>}
      </div>
    </div>
  );
}
