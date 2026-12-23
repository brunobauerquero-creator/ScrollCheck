/* ScrollWell engine: storage, Scroll Check scoring, paths, connector data (simulated or real),
   daylight, weather, calendar files and the What to Do agent that picks the next good thing. */

/* ------------------------------------------------------------ helpers */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const pad2 = (n) => String(n).padStart(2, "0");
const ymd = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const hm = (d) => `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
const toMin = (s) => { const [h, m] = String(s).split(":").map(Number); return h * 60 + (m || 0); };
const fromMin = (m) => { m = ((Math.round(m) % 1440) + 1440) % 1440; return `${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`; };
const cap = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
const fmtMin = (m) => { m = Math.round(m); const h = Math.floor(m / 60), r = m % 60; return h ? (r ? `${h} h ${r} min` : `${h} h`) : `${r} min`; };
const plural = (n, one, many) => `${n} ${n === 1 ? one : (many || one + "s")}`;
const DAYS = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const fmtDate = (s) => { const d = s instanceof Date ? s : new Date(String(s).slice(0, 10) + "T12:00:00"); return isNaN(d) ? String(s) : `${d.getDate()} ${MONTHS[d.getMonth()]}`; };
const longDate = (d) => `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
const seeded = (s) => (hashStr(s) % 1000) / 1000;
const daysAgo = (n, base = now()) => { const d = new Date(base); d.setDate(d.getDate() - n); return d; };
function isoWeek(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return `${t.getUTCFullYear()}-W${pad2(Math.ceil(((t - y0) / 864e5 + 1) / 7))}`;
}

/* ------------------------------------------------------------ app runtime */
const APP = { mode:"own", state:null, demoTime:null, sheet:null, lastAsk:null, agentLog:[], deck:null, deckI:0, deckOpen:null, deckNew:false };

/* The clock: real by default; demos and tests can pin a time of day with ?time=HH:MM or the demo tools. */
function now() {
  const d = new Date();
  if (APP.demoDay != null) d.setDate(d.getDate() + (APP.demoDay - d.getDay() + 7) % 7);
  if (APP.demoTime) { const [h, m] = APP.demoTime.split(":").map(Number); d.setHours(h, m, 0, 0); }
  return d;
}

/* ------------------------------------------------------------ storage (this device only) */
const KEY_OWN = "scrollwell.app.v3", KEY_V2 = "scrollwell.check.v2", KEY_MODE = "scrollwell.mode";
const keyFor = (mode) => mode === "own" ? KEY_OWN : `scrollwell.sample.${mode}`;
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};
function save() { store.set(keyFor(APP.mode), APP.state); }

function blankState() {
  return { v:3, created:ymd(now()),
    user:{ name:"", age:"", stage:"", city:"", future:{ y5:"", y10:"", y20:"" }, interests:[], customInterests:[], mentors:[], custom:[], more:[], moments:[], rhythm:{ wake:"07:30", sleep:"23:30" }, look:null },
    onboard:{ done:false, step:0 },
    check:{ result:null, plan:null, checkins:[], news:null },
    paths:[], conn:{}, ics:null, added:[], log:[], skips:{}, ls:[], catches:{}, ctx:{ minutes:null, energy:null, where:null },
    doing:null, weather:null, catcherSet:false, place:null, rest:null, seen:null, prefs:{}, awake:0, sawFeed:false, voice:null, voiceOk:null, voiceLang:null,
    study:{ subjects:[], focus:25, rest:5, no:[] }, letters:[], projects:[], trips:{}, money:null };
}

/* People who used the first Scroll Check on this device keep their result and plan. */
function migrateV2() {
  const old = store.get(KEY_V2);
  if (!old || !old.result || old.result.example) return null;
  const s = blankState();
  s.check.result = old.result; s.check.plan = old.plan || null; s.check.checkins = old.checkins || []; s.check.news = old.news || null;
  if (s.check.plan && !s.check.plan.start) s.check.plan.start = old.result.date;
  s.migrated = true;
  return s;
}

function loadMode(mode) {
  APP.mode = mode;
  store.set(KEY_MODE, mode);
  if (mode === "own") APP.state = store.get(KEY_OWN) || migrateV2() || blankState();
  else {
    const p = PERSONAS.find(x => x.id === mode);
    if (!p) return loadMode("own");
    APP.state = store.get(keyFor(mode)) || personaState(p);
  }
  normaliseState(APP.state);
  save();
}
function normaliseState(s) {
  const b = blankState(); if (s.persona && s.letters === undefined) sampleDesk(s, s.persona);
  for (const k of Object.keys(b)) if (s[k] === undefined) s[k] = b[k];
    tidyState(s, b);
  // everything done before the place existed is on it too
  if (!s.place) s.place = s.persona ? personaState(PERSONAS.find(p => p.id === s.persona)).place.filter(x => !s.log.some(l => l.id === x.id)).concat(placeFromLog(s.log)).sort((a, z) => a.at < z.at ? -1 : 1) : placeFromLog(s.log);
}
/* saved or imported data is not trusted: every branch is rebuilt from known shapes, and what doesn't fit is dropped */
function tidyState(s, b) {
  const obj = (v) => v && typeof v === "object" && !Array.isArray(v) ? v : {}, arr = (v) => (Array.isArray(v) ? v : []).filter(x => x !== null && x !== undefined), str = (v, n = 200) => typeof v === "string" ? v.slice(0, n) : "", num = (v, or = 0) => Number.isFinite(v) ? v : or;
  const time = (v, or = "") => /^\d{1,2}:\d{2}$/.test(v) ? v : or, date = (v) => typeof v === "string" && !isNaN(new Date(v)), day = (v, or = "") => /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : or, strs = (v, n = 80) => arr(v).filter(x => typeof x === "string").map(x => x.slice(0, n));
  const CATS_OK = Object.keys(CAT_LABEL), pic = (v) => ICONS[v] ? v : "check", dates = (o) => Object.fromEntries(Object.entries(obj(o)).filter(([, v]) => day(v)));
  const had = obj(s.user).look, u = s.user = { ...b.user, ...obj(s.user) }; u.look = had === undefined && s.persona ? tidyLook(PERSONAS.find(p => p.id === s.persona)?.look) : tidyLook(had);
  Object.assign(u, { name:str(u.name, 30), age:str(u.age, 20), stage:str(u.stage, 20), city:CITIES[u.city] ? u.city : "", future:Object.fromEntries(["y5", "y10", "y20"].map(k => [k, str(obj(u.future)[k], 140)])), interests:strs(u.interests).filter(id => INTERESTS.some(i => i.id === id)), mentors:strs(u.mentors), more:strs(u.more), moments:strs(u.moments),
    custom:arr(u.custom).map(c => ({ name:str(c.name, 30), qualities:strs(c.qualities) })), customInterests:arr(u.customInterests).filter(i => ARCHETYPES[i.arch]).map(i => ({ ...i, id:str(i.id, 60), label:str(i.label, 80), x:str(i.x, 80), goal:str(i.goal, 120), ic:pic(i.ic) })), rhythm:{ wake:time(obj(u.rhythm).wake, b.user.rhythm.wake), sleep:time(obj(u.rhythm).sleep, b.user.rhythm.sleep) } });
  s.onboard = { done:!!obj(s.onboard).done, step:num(obj(s.onboard).step) };
  // the check: answers are kept if they are numbers in range, and the scores are worked out again from them
  const c = obj(s.check), r = obj(c.result), an = obj(r.answers), need = ["TIME", "BED", "MORNING", "LS", "PULL1", "PULL2", "PULL3", "PULL4", "COMP1", "COMP2", "COMP3", "COMP4"], plan = obj(c.plan), news = obj(c.news), known = (l) => strs(l).filter(id => ACT[id]);
  s.check = { result:need.every(k => Number.isFinite(an[k])) ? { answers:{ ...Object.fromEntries(need.map(k => [k, an[k]])), PASSIVE:num(an.PASSIVE, 3), APPS:strs(an.APPS).filter(a => APPS.includes(a)), TRIGGER:TRIGGER_LABEL[an.TRIGGER] ? an.TRIGGER : "habit", GOAL:str(an.GOAL, 20) }, scores:score(an), date:day(r.date, ymd(now())), example:!!r.example, prev:Number.isFinite(r.prev) ? r.prev : undefined } : null,
    plan:Array.isArray(plan.weeks) ? { weeks:[0, 1, 2, 3].map(w => known(plan.weeks[w])), done:Object.fromEntries(Object.keys(obj(plan.done)).filter(id => ACT[id] && plan.done[id]).map(id => [id, true])), start:day(plan.start, ymd(now())) } : null,
    checkins:strs(c.checkins).filter(d => day(d)), news:c.news ? { date:day(news.date), seen:strs(news.seen), smiles:strs(news.smiles), days:strs(news.days).filter(d => day(d)) } : null };
  s.paths = arr(s.paths).filter(p => Array.isArray(p.steps) && p.steps.length && ARCHETYPES[p.arch]).map(p => { const steps = arr(p.steps).map(t => ({ t:str(t.t), d:str(t.d), micro:arr(t.micro).map(m => ({ id:str(m.id, 120), t:str(m.t), min:num(m.min, 10), e:num(m.e, 1), where:str(m.where, 10) })) })); return { id:/^[\w-]{1,60}$/.test(p.id || "") ? p.id : "c_" + hashStr(str(p.id, 200) + str(p.label, 80)).toString(36), label:str(p.label, 80), ic:pic(p.ic), cat:CATS_OK.includes(p.cat) ? p.cat : "learn", arch:p.arch, goal:str(p.goal, 120), steps, cur:clamp(Math.floor(num(p.cur)), 0, steps.length), started:day(p.started, ymd(now())), log:dates(p.log), paused:p.paused === "user" ? "user" : !!p.paused }; });
  s.conn = Object.fromEntries(Object.entries(obj(s.conn)).filter(([k]) => CONNECTORS.some(x => x.id === k)).map(([k, v]) => [k, { on:!!obj(v).on, at:day(obj(v).at) }]));
  s.ics = Array.isArray(obj(s.ics).events) ? { name:str(s.ics.name, 40), exams:arr(s.ics.exams).filter(e => day(e.date)).map(e => ({ t:str(e.t, 80), date:e.date })), events:arr(s.ics.events).filter(e => date(e.start) && date(e.end)).map(e => ({ t:str(e.t, 80), w:str(e.w, 80), start:e.start, end:e.end, rrule:str(e.rrule) })) } : null;
  s.added = arr(s.added).filter(a => day(a.date) && time(a.s) && time(a.e)).map(a => ({ date:a.date, s:a.s, e:a.e, t:str(a.t, 80), w:str(a.w, 80) }));
  s.log = arr(s.log).filter(l => date(l.at) && CATS_OK.includes(l.cat)).map(l => ({ id:str(l.id, 120), cid:str(l.cid, 120), t:str(l.t), cat:l.cat, min:num(l.min), at:l.at, date:day(l.date, ymd(new Date(l.at))), src:str(l.src, 20), path:str(l.path, 60) || null, golden:!!l.golden }));
  if (s.place) s.place = arr(s.place).filter(p => date(p.at) && CATS_OK.includes(p.cat)).map(p => ({ id:str(p.id, 120), cat:p.cat, t:str(p.t), at:p.at, ...(["boat", "paperboat"].includes(p.kind) ? { kind:p.kind } : {}), ...(p.note ? { note:str(p.note, 1200) } : {}), ...(p.where ? { where:str(p.where, 60) } : {}), ...(arr(p.photos).some(Photos.valid) ? { photos:arr(p.photos).filter(Photos.valid).slice(0, 6).map(v => ({ id:v.id, w:v.w, h:v.h })) } : {}), ...(arr(p.voice).some(Clips.valid) ? { voice:arr(p.voice).filter(Clips.valid).slice(0, 6).map(v => ({ id:v.id, sec:v.sec })) } : {}), ...(/^data:image\/(webp|png);base64,[\w+/=]+$/.test(p.art || "") ? { art:p.art } : {}) }));
  s.skips = Object.fromEntries(Object.entries(obj(s.skips)).filter(([k]) => day(k)).map(([k, v]) => [k, strs(v, 120)])); s.catches = Object.fromEntries(Object.entries(obj(s.catches)).filter(([k, v]) => day(k) && Number.isFinite(v)));
  Study.tidy(s); Post.tidy(s); Goals.tidy(s);
  s.voice = ["write", "keep"].includes(s.voice) ? s.voice : null; s.voiceOk = ["local", "remote"].includes(s.voiceOk) ? s.voiceOk : null; s.voiceLang = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8}){0,2}$/.test(s.voiceLang || "") ? s.voiceLang : null;
  s.ls = arr(s.ls).filter(x => /^\d{4}-W\d{2}$/.test(x.wk) && Number.isFinite(x.v) && x.v >= 0 && x.v <= 10).map(x => ({ wk:x.wk, v:x.v }));
  const x = obj(s.ctx); s.ctx = { minutes:Number.isFinite(x.minutes) ? x.minutes : null, energy:Number.isFinite(x.energy) ? x.energy : null, where:["home", "any", "commute", "out"].includes(x.where) ? x.where : null };
  const d = obj(s.doing); s.doing = Number.isFinite(d.start) && CATS_OK.includes(d.cat) ? { id:str(d.id, 120), t:str(d.t), d:str(d.d, 300), cat:d.cat, min:num(d.min, 10), ic:pic(d.ic), kind:str(d.kind, 20), path:str(d.path, 60) || null, planId:ACT[d.planId] ? d.planId : null, golden:!!d.golden, where:str(d.where, 10) || null, start:d.start, runs:Number.isFinite(d.runs) ? d.runs : null, mod:str(d.mod, 20) || null } : null;
  const w = obj(s.weather); if (Number.isFinite(w.temp) && Number.isFinite(w.code)) { const [label, ic, wet] = WCODE(w.code); s.weather = { temp:w.temp, code:w.code, wind:num(w.wind), live:!!w.live, city:str(w.city, 20), at:num(w.at), label, ic, wet }; } else s.weather = null;
  const q = obj(s.rest); s.rest = Number.isFinite(q.until) ? { until:q.until, id:str(q.id, 120), night:!!q.night } : null; s.seen = day(s.seen) || null; s.prefs = { sound:!!obj(s.prefs).sound }; s.created = day(s.created, ymd(now())); s.catcherSet = !!s.catcherSet; s.awake = num(s.awake); s.sawFeed = !!s.sawFeed;
}
/* how the small person looks: only known choices get through, nothing chosen stays nothing */
const LOOK_WORDS = { hair:["short","buzz","waves","curls","afro","bob","tail","bun","scarf","none"], top:["tee","long","tank"], legs:["long","shorts"] }, LOOK_NUMBERS = { skin:8, hairColor:8, beard:3, build:3, topColor:8, legsColor:8 };
function tidyLook(l) {
  if (!l || typeof l !== "object") return null; const out = { glasses:l.glasses === true };
  for (const [k, n] of Object.entries(LOOK_NUMBERS)) if (Number.isInteger(l[k]) && l[k] >= 0 && l[k] < n) out[k] = l[k];
  for (const [k, list] of Object.entries(LOOK_WORDS)) if (list.includes(l[k])) out[k] = l[k];
  return out;
}
const persona = () => APP.mode === "own" ? null : PERSONAS.find(p => p.id === APP.mode);

/* ------------------------------------------------------------ Scroll Check: scoring and the 4-week plan */
const ACT = Object.fromEntries(ACTIONS.map(a => [a.id, a]));
function score(a) {
  const pull = +mean([1,2,3,4].map(i => a[`PULL${i}`])).toFixed(1);
  const comp = +mean([1,2,3,4].map(i => a[`COMP${i}`])).toFixed(1);
  // split above the scale midpoint, as in the survey analysis (n = 51: 45% Overloaded, 29% Autopilot, 16% Intentional, 10% Comparer)
  const hiP = pull > 3, hiC = comp > 3;
  const profile = hiP ? (hiC ? "overloaded" : "autopilot") : (hiC ? "comparer" : "intentional");
  return { pull, comp, ls:a.LS, time:a.TIME, profile };
}
const band = (v) => v >= 4 ? "High" : v > 3 ? "Medium" : "Low";

function recommend(a, s) {
  const zP = (s.pull - 1) / 4, zC = (s.comp - 1) / 4, zL = 1 - s.ls / 10;
  const boost = { M01:a.TRIGGER === "fomo", M02:a.TIME >= 180, M03:a.BED >= 3.5, M08:a.BED >= 1.5, M06:a.MORNING === 1,
    M05:a.TRIGGER === "habit", A01:["boredom","habit"].includes(a.TRIGGER), M09:a.TRIGGER === "stress", A05:a.TRIGGER === "lonely",
    A02:(a.APPS || []).some(p => ["TikTok","Instagram","X"].includes(p)), A03:(a.APPS || []).includes("Instagram"), M10:a.TIME >= 240, M07:a.TIME >= 240,
    A07:a.MORNING === 1, A08:s.pull > 3 };
  const ranked = ACTIONS.map(x => ({ id:x.id, e:x.e,
    sc:1.5 * (x.w[0] * zP + x.w[1] * zC + x.w[2] * zL) + (boost[x.id] ? .35 : 0) + (x.goal.includes(a.GOAL) ? .5 : 0) + .8 * ((x.yes ?? 45) / 100) }))
    .sort((p, q) => q.sc - p.sc);
  if (s.ls <= 4) { const i = ranked.findIndex(x => x.id === "A06"); ranked.unshift(...ranked.splice(i, 1)); }
  const slots = [{ n:3, ok:e => e === 1 }, { n:3, ok:e => e <= 2 }, { n:2, ok:e => e >= 1 }, { n:2, ok:e => e >= 2 }];
  const used = new Set(), weeks = [[], [], [], []];
  slots.forEach((slot, w) => {
    const pick = (strict) => { for (const c of ranked) {
      if (weeks[w].length >= slot.n) return;
      if (used.has(c.id) || (c.id === "A06" && s.ls > 4)) continue;
      if (strict && !slot.ok(c.e)) continue;
      weeks[w].push(c.id); used.add(c.id);
    } };
    pick(true); pick(false);
  });
  return { weeks, done:{}, start:ymd(now()) };
}
function planWeek() {
  const p = APP.state.check.plan; if (!p) return 0;
  const start = new Date((p.start || ymd(now())) + "T12:00:00");
  return clamp(Math.floor((now() - start) / (7 * 864e5)), 0, 3);
}
function insights(a) {
  const out = [];
  out.push({ ic:"clock", t:"t-sky", b:`${fmtMin(a.TIME)} a day`, s:`That is about ${Math.round(a.TIME * 7 / 60)} hours a week on social media.` });
  if (a.BED >= 3.5) out.push({ ic:"moon", t:"t-coral", b:"Scrolling before sleep", s:`On about ${Math.round(a.BED)} nights a week. Sleep is the easiest place to win time back.` });
  else if (a.MORNING === 1) out.push({ ic:"sunrise", t:"t-coral", b:"Phone first thing", s:"You check social media within 10 minutes of waking up." });
  const trig = TRIGGER_LABEL[a.TRIGGER];
  if (trig) out.push({ ic:"circle-help", t:"t-sun", b:`Main trigger: ${trig.toLowerCase()}`, s:"Your next good things are picked to answer exactly this moment." });
  return out.slice(0, 3);
}
function todaysNews() {
  const day = Math.floor(now() / 864e5), start = (day * NEWS_PER_DAY) % NEWS.length;
  return Array.from({ length:NEWS_PER_DAY }, (_, i) => NEWS[(start + i) % NEWS.length]);
}

/* ------------------------------------------------------------ paths: any goal, one step at a time */
const interestById = (id) => INTERESTS.find(i => i.id === id) || (APP.state?.user.customInterests || []).find(i => i.id === id) || null;
const ARCH_CAT = { language:"lang", instrument:"music", endurance:"body", body:"body", craft:"make", creative:"create", habit:"mind", skill:"mind", tech:"career", job:"career", business:"career", study:"career", social:"people", community:"people", money:"money", travel:"adventure", generic:"mind" };
const ARCH_IC = { language:"languages", instrument:"music", endurance:"footprints", body:"dumbbell", craft:"scissors", creative:"palette", habit:"sprout", skill:"target", tech:"code", job:"briefcase", business:"store", study:"graduation-cap", social:"users", community:"hand-heart", money:"piggy-bank", travel:"plane", generic:"flag" };
function classify(text) { for (const [re, arch] of CLASSIFY) if (re.test(text)) return arch; return "generic"; }
const VERBS = /^(run|make|write|cook|build|start|get|learn|play|speak|read|travel|visit|save|find|become|open|launch|climb|swim|ride|bake|paint|draw|sing|dance|sail|surf|fix|grow|plant|finish|pass|move|quit|lose|gain|meet|try|create|design|knit|sew|brew|fly|drive|teach|organise|organize|host|study|walk|hike|cycle|lift|code|program|record|publish|sell|plan|camp|ski|dive|skate|meditate|journal|volunteer|apply)$/i;
function gerund(phrase) {
  const p = phrase.replace(/^(i want to|i'd like to|learn how to|learn to|how to|be able to|start to|to)\s+/i, "").trim();
  const [w, ...rest] = p.split(" ");
  if (!VERBS.test(w)) return p;
  let g = w.toLowerCase();
  if (/ie$/.test(g)) g = g.slice(0, -2) + "ying";
  else if (/[^aeiou]e$/.test(g) && g !== "be") g = g.slice(0, -1) + "ing";
  else if (/^[^aeiou]*[aeiou][^aeiouwxy]$/.test(g)) g = g + g.slice(-1) + "ing";
  else g = g + "ing";
  return [g, ...rest].join(" ");
}
function customInterest(text) {
  const clean = text.trim().replace(/\s+/g, " ").slice(0, 60);
  const arch = classify(clean);
  let x = clean;
  if (arch === "language") { const m = clean.match(/(portuguese|spanish|french|italian|german|english|japanese|korean|mandarin|chinese|arabic|dutch|swedish|polish|hungarian|greek|russian|turkish|danish|norwegian|finnish|czech)/i); if (m) x = cap(m[1].toLowerCase()); }
  const label = arch === "language" && x !== clean ? x : cap(clean);
  return { id:"c_" + hashStr(clean.toLowerCase()).toString(36), label, cat:ARCH_CAT[arch], ic:ARCH_IC[arch], arch, x:arch === "language" ? x : gerund(clean.charAt(0).toLowerCase() + clean.slice(1)),
    goal:arch === "language" ? `Speak ${x} with confidence` : cap(clean), custom:true, unit:"session" };
}
function fillT(str, ctx) {
  return String(str).replace(/\{(\w+)\}/g, (_, k) => {
    if (k.endsWith("cap")) return cap(ctx[k.slice(0, -3)] ?? "");
    return ctx[k] ?? "";
  });
}
function pathCtx(it, user) {
  const city = CITIES[user.city] || CITIES.other;
  const D = ARCH_DEFAULTS[it.arch] || {};
  const ctx = { x:it.x, unit:it.unit || "session", city:city.name, goal:it.goal,
    m1:it.m1 || D.m1 || "the basics", m2:it.m2 || D.m2 || "a first real milestone", m3:it.m3 || D.m3 || "a bigger project", m4:it.m4 || D.m4 || it.goal.toLowerCase() };
  if (it.arch === "language") {
    const local = city.lang && city.lang === it.x;
    ctx.useit = local ? `Live it in ${city.name}` : `Use ${it.x} for real`;
    ctx.useitd = local ? `Order, ask and chat around ${city.name} in ${it.x}.` : `A trip, a film night or a call, all in ${it.x}.`;
  }
  return ctx;
}
const ARCH_DEFAULTS = {
  craft:{ m1:"one simple first attempt", m2:"ten basics", m3:"one for a special occasion", m4:"your own version" },
  creative:{ m1:"a little every day", m2:"one small finished piece", m3:"a series of five", m4:"share it with people" },
  instrument:{ m1:"the first basics", m2:"keeping time", m3:"a harder technique", m4:"playing with others" },
  endurance:{ m1:"a first short distance without stopping", m2:"twice that", m3:"most of the way", m4:"your goal distance" },
  body:{ m1:"good technique", m2:"a first real milestone", m4:"your goal" },
  habit:{ m1:"a tiny daily version", m2:"a slightly bigger version", m3:"a fixed time and place", m4:"a habit that sticks" },
  skill:{ m1:"a first lesson", m2:"a first real milestone", m4:"your goal" },
  tech:{ m1:"the basics", m2:"a tiny project", m3:"a project for someone", m4:"using it for work" },
  social:{ m1:"a list of people", m2:"a fixed plan", m3:"a small get-together", m4:"people you see often" },
  money:{ m3:"a named savings pot", m4:"reaching your goal" },
};
function makePath(it, user) {
  const A = ARCHETYPES[it.arch] || ARCHETYPES.generic, ctx = pathCtx(it, user);
  const steps = A.steps.map((st, i) => ({ t:cap(fillT(st.t, ctx)), d:fillT(st.d, ctx),
    micro:st.micro.map((m, j) => ({ id:`${it.id}:${i}:${j}`, t:cap(fillT(m[0], ctx)), min:m[1], e:m[2], where:m[3] })) }));
  return { id:it.id, label:it.label, ic:it.ic, cat:A.cat, arch:it.arch, goal:it.goal, steps, cur:0, started:ymd(now()), log:{}, paused:false };
}
function todayMicro(path, d = now(), skip = new Set()) {
  if (path.cur >= path.steps.length) return null;
  const st = path.steps[path.cur], dayIdx = Math.floor((d - new Date(2026, 0, 1)) / 864e5);
  const undone = st.micro.filter(m => !path.log[m.id] && !skip.has(m.id));
  if (undone.length) return undone[0];
  const pool = st.micro.filter(m => !skip.has(m.id));
  return pool.length ? pool[(dayIdx + hashStr(path.id)) % pool.length] : null;
}
const microDoneCount = (path) => path.cur < path.steps.length ? path.steps[path.cur].micro.filter(m => path.log[m.id]).length : 0;
const pathPct = (p) => Math.round((Math.min(p.cur, p.steps.length) + (p.cur < p.steps.length ? microDoneCount(p) / (p.steps[p.cur].micro.length + 1) : 0)) / p.steps.length * 100);

/* ------------------------------------------------------------ sample profiles */
function personaState(p) {
  const s = blankState(), u = s.user;
  Object.assign(u, { name:p.name, age:p.age, stage:p.stage, city:p.city, future:{ ...p.future }, interests:[...p.interests], mentors:[...p.mentors],
    custom:p.custom.map(c => ({ ...c })), more:[...p.more], moments:[...p.moments], rhythm:{ ...p.rhythm }, look:{ ...p.look } });
  s.onboard.done = true; s.persona = p.id; sampleDesk(s, p.id);
  const sc = score(p.check);
  s.check.result = { answers:{ ...p.check }, scores:sc, date:ymd(daysAgo(17)), example:false };
  s.check.plan = recommend(p.check, sc); s.check.plan.start = ymd(daysAgo(10));
  s.check.plan.weeks[0].slice(0, 2).forEach(id => s.check.plan.done[id] = true);
  s.check.checkins = [1, 2, 4, 5, 8].map(n => ymd(daysAgo(n)));
  s.paths = p.interests.map(id => {
    const path = makePath(interestById(id), u), done = p.prog[id] || 0;
    path.cur = done; path.started = ymd(daysAgo(30));
    for (let i = 0; i < done; i++) path.steps[i].micro.forEach((m, j) => path.log[m.id] = ymd(daysAgo(20 - i * 4 - j)));
    return path;
  });
  p.conn.forEach(c => s.conn[c] = { on:true, at:ymd(daysAgo(17)) });
  s.ls = p.lsHist.map((v, i) => ({ wk:isoWeek(daysAgo((p.lsHist.length - i) * 7)), v }));
  s.log = p.done.map(([id, ago]) => {
    const a = ACTIVITIES.find(x => x.id === id), path = s.paths.find(x => x.id === id), act = ACT[id];
    const t = a ? a.t : path ? `${path.label}: ${path.steps[Math.max(0, path.cur - 1)].micro[0].t}` : act ? act.title : "A good thing";
    const d = daysAgo(ago); d.setHours(18, 0, 0, 0);
    return { id:id + ":" + ago, t:fillT(t, { city:CITIES[p.city].name }), cat:a?.cat || path?.cat || "calm", min:a?.min || 15, at:d.toISOString(), date:ymd(d), src:path ? "path" : "act" };
  });
  s.catches = { [ymd(daysAgo(1))]:3, [ymd(daysAgo(2))]:2 };
  s.catcherSet = true;
  s.place = [...samplePast(p, s), ...placeFromLog(s.log)].sort((a, z) => a.at < z.at ? -1 : 1);
  return s;
}

/* sample people have been here for a while: about ten weeks of good things that fit who they are (sample data, like the rest of them) */
function samplePast(p, s) {
  const mine = ACTIVITIES.filter(a => !a.link && (!a.m || p.mentors.includes(a.m)) && (a.v || []).some(v => p.more.includes(v))), out = [], n = 13 + hashStr(p.id) % 6;
  for (let i = 0; i < n; i++) {
    const ago = Math.round(68 - i * (60 / n) - seeded(p.id + i) * 3), d = daysAgo(ago); d.setHours(8 + hashStr(p.id + i) % 12, 0, 0, 0);
    const path = i % 3 === 1 && s.paths[i % s.paths.length], a = mine[(hashStr(p.id) + i * 5) % mine.length], m = path && path.steps[Math.min(i % 2, path.steps.length - 1)].micro[i % 3];
    out.push({ id:`past:${i}`, cat:path ? path.cat : a.cat, t:path ? m.t : fillT(a.t, { city:CITIES[p.city].name }), at:d.toISOString() });
  }
  return out;
}

/* ------------------------------------------------------------ connections */
const CONN = Object.fromEntries(CONNECTORS.map(c => [c.id, c]));
const isOn = (id) => !!APP.state.conn[id]?.on;
const hasKind = (k) => CONNECTORS.some(c => c.kind.split(" ").includes(k) && isOn(c.id));
const kindSource = (k) => CONNECTORS.find(c => c.kind.split(" ").includes(k) && isOn(c.id));

/* Sample data for anyone who connects a simulated source: built from their life stage, city and paths. */
const STAGE_CAL = {
  study:[{ s:"09:30", e:"11:00", t:"Lecture", w:"Main building", days:[1,2,3,4,5] }, { s:"14:00", e:"15:30", t:"Seminar", w:"Room 1.12", days:[1,3] }, { s:"16:00", e:"17:30", t:"Study group", w:"Library", days:[2,4] }, { s:"11:00", e:"12:30", t:"Brunch with friends", w:"Café nearby", days:[6] }],
  work:[{ s:"09:30", e:"09:45", t:"Team check-in", w:"Video call", days:[1,2,3,4,5] }, { s:"10:00", e:"12:00", t:"Focus time", w:"Office", days:[1,2,3,4,5] }, { s:"12:30", e:"13:15", t:"Lunch", w:"Canteen", days:[1,2,3,4,5] }, { s:"15:00", e:"16:00", t:"Project meeting", w:"Room 2", days:[1,3] }],
  studywork:[{ s:"10:00", e:"12:00", t:"Lecture", w:"Main building", days:[1,3] }, { s:"09:00", e:"15:00", t:"Work", w:"Office", days:[2,4,5] }, { s:"17:00", e:"18:30", t:"Study group", w:"Library", days:[1] }],
  apprentice:[{ s:"07:00", e:"15:30", t:"Workshop", w:"On site", days:[1,3,5] }, { s:"08:00", e:"14:00", t:"Vocational school", w:"School", days:[2,4] }],
  shifts:[{ s:"07:00", e:"15:00", t:"Early shift", w:"Work", days:[1,2] }, { s:"15:00", e:"23:00", t:"Late shift", w:"Work", days:[4,5] }],
  parent:[{ s:"08:20", e:"08:40", t:"School drop-off", w:"School", days:[1,2,3,4,5] }, { s:"09:00", e:"14:00", t:"Work", w:"Office", days:[1,2,4] }, { s:"16:30", e:"16:45", t:"Pickup", w:"School", days:[1,2,3,4,5] }, { s:"19:00", e:"20:00", t:"Family dinner", w:"Home", days:[0,1,2,3,4,5,6] }],
  between:[{ s:"11:00", e:"12:00", t:"Coffee with a friend", w:"Café nearby", days:[2] }, { s:"10:00", e:"12:00", t:"Career fair", w:"Congress centre", days:[4] }, { s:"17:00", e:"18:00", t:"Gym", w:"Gym", days:[1,3] }],
};
function sampleData() {
  const st = APP.state, u = st.user, p = persona(), city = CITIES[u.city] || CITIES.other;
  if (p) return { cal:p.cal, mail:p.mail || [], friends:p.friends || [], study:p.study || [], tasks:p.tasks || [], notes:p.notes || [], sport:p.sport || null, health:p.health || null, music:p.music || [], events:p.events || [] };
  const ev = [];
  const paths = st.paths;
  paths.forEach((path, i) => {
    const it = interestById(path.id) || {};
    if (path.arch === "language") ev.push({ t:`${it.x || path.label} conversation evening`, day:i % 2, at:"19:30", where:`a café in ${city.hood}`, cat:"social", min:90, fits:path.id });
    else if (path.arch === "endurance") ev.push({ t:`${cap(it.x || path.label)} club, beginners welcome`, day:1, at:"18:30", where:city.places[2]?.n || "the riverside", cat:"move", min:60, fits:path.id });
    else if (path.arch === "body") ev.push({ t:`Beginner ${it.x || path.label} class`, day:1, at:"19:00", where:`a studio in ${city.hood}`, cat:"move", min:60, fits:path.id });
    else if (["craft","creative","instrument"].includes(path.arch)) ev.push({ t:`Open ${it.x || path.label} session`, day:2, at:"11:00", where:`a community space in ${city.hood}`, cat:"create", min:120, fits:path.id });
    else if (["social","community"].includes(path.arch)) ev.push({ t:"Board game night", day:0, at:"20:00", where:`a café in ${city.hood}`, cat:"social", min:120, fits:path.id });
    else if (["tech","job","business"].includes(path.arch)) ev.push({ t:`Meetup: ${path.label}`, day:1, at:"19:00", where:`a co-working space in ${city.hood}`, cat:"social", min:120, fits:path.id });
  });
  ev.push({ t:"Live music, free entry", day:0, at:"21:30", where:city.hood, cat:"culture", min:120, fits:"" });
  ev.push({ t:"Museum late opening", day:2, at:"18:00", where:"the city centre", cat:"culture", min:90, fits:"" });
  const stage = u.stage || "work";
  return {
    cal:STAGE_CAL[stage] || STAGE_CAL.work,
    mail:[{ k:"call", who:"Mum", quote:"I'll call you this weekend!", ago:3 }, { k:"reply", who:stage === "study" ? "your tutor" : "Sam", about:stage === "study" ? "the group project" : "next week's plans", ago:2 }],
    friends:[{ name:"an old friend from school", weeks:6 }, { name:"your cousin", weeks:4 }],
    study:stage === "study" || stage === "studywork" ? [{ subject:"Your next exam", task:"Review chapter 3", due:4 }] : [],
    tasks:["Reply to the landlord","Book a haircut"], notes:[],
    sport:{ week:"1 session this week" }, health:{ sleep:"6 h 50 min", steps:5200 }, music:["Morning walk","Focus","Wind down"], events:ev.slice(0, 5),
  };
}

/* ------------------------------------------------------------ calendar: simulated, imported (.ics) or added from suggestions */
function calendarFor(date) {
  const st = APP.state, out = [], dow = date.getDay(), day = ymd(date);
  if (st.ics?.events && isOn("ics")) out.push(...icsEventsOn(st.ics.events, date));
  if (isOn("gcal") || isOn("outlook")) {
    const src = isOn("gcal") ? "gcal" : "outlook";
    sampleData().cal.filter(e => e.days.includes(dow)).forEach(e => out.push({ s:e.s, e:e.e, t:e.t, w:e.w, src, sample:true }));
  }
  (st.added || []).filter(a => a.date === day).forEach(a => out.push({ ...a, src:"added" }));
  return out.sort((a, b) => toMin(a.s) - toMin(b.s));
}

/* .ics import: one-off events plus simple weekly or daily repeats. Read on this device only. */
function parseICS(text) {
  const lines = text.replace(/\r?\n[ \t]/g, "").split(/\r?\n/), events = [];
  let cur = null;
  const unesc = (v) => v.replace(/\\n/gi, " ").replace(/\\([,;\\])/g, "$1");
  for (const line of lines) {
    if (line === "BEGIN:VEVENT") cur = {};
    else if (line === "END:VEVENT") { if (cur?.start && !cur.allDay) events.push(cur); cur = null; }
    else if (cur) {
      const i = line.indexOf(":"); if (i < 0) continue;
      const [key] = line.slice(0, i).split(";"), val = line.slice(i + 1);
      if (key === "SUMMARY") cur.t = unesc(val).slice(0, 80);
      else if (key === "LOCATION") cur.w = unesc(val).slice(0, 80);
      else if (key === "DTSTART") { cur.start = icsDate(val); cur.allDay = /^\d{8}$/.test(val); }
      else if (key === "DTEND") cur.end = icsDate(val);
      else if (key === "RRULE") cur.rrule = val;
    }
    if (events.length > 3000) break;
  }
  return events.map(e => ({ t:e.t || "Busy", w:e.w || "", start:e.start.toISOString(), end:(e.end || new Date(+e.start + 36e5)).toISOString(), rrule:e.rrule || "" }));
}
/* exams in a calendar file, also the ones that are entered as whole days */
function icsExams(text) { const out = [], today = ymd(now()); for (const ev of text.replace(/\r?\n[ \t]/g, "").split("BEGIN:VEVENT").slice(1)) { const t = ev.match(/^SUMMARY[^:]*:(.*)$/m)?.[1]?.trim(), d = ev.match(/^DTSTART[^:]*:(\d{4})(\d{2})(\d{2})/m); if (t && d && EXAM.test(t) && `${d[1]}-${d[2]}-${d[3]}` >= today) out.push({ t:t.replace(/\\(.)/g, "$1").slice(0, 80), date:`${d[1]}-${d[2]}-${d[3]}` }); } return out.slice(0, 20); }
function icsDate(v) {
  const m = v.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?/);
  if (!m) return null;
  if (m[4] === undefined) return new Date(+m[1], +m[2] - 1, +m[3]);
  if (m[7]) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0)));
  return new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0)); // TZID times are read as local time
}
function icsEventsOn(events, date) {
  const d0 = new Date(date); d0.setHours(0, 0, 0, 0);
  const d1 = new Date(+d0 + 864e5), out = [], codes = ["SU","MO","TU","WE","TH","FR","SA"];
  for (const e of events) {
    const s = new Date(e.start), en = new Date(e.end), dur = Math.max(15, (en - s) / 6e4);
    let hit = s >= d0 && s < d1;
    if (!hit && e.rrule && s < d1) {
      const r = Object.fromEntries(e.rrule.split(";").map(p => p.split("=")));
      const until = r.UNTIL ? icsDate(r.UNTIL) : null, iv = +(r.INTERVAL || 1);
      if (!until || d0 <= until) {
        const sDay = new Date(s); sDay.setHours(0, 0, 0, 0);
        const daysBetween = Math.round((d0 - sDay) / 864e5);
        if (r.FREQ === "DAILY") hit = daysBetween % iv === 0;
        if (r.FREQ === "WEEKLY") {
          const by = r.BYDAY ? r.BYDAY.split(",").map(x => x.slice(-2)) : [codes[s.getDay()]];
          hit = by.includes(codes[d0.getDay()]) && Math.floor(daysBetween / 7) % iv === 0;
        }
      }
    }
    if (hit) out.push({ s:hm(s), e:fromMin(toMin(hm(s)) + dur), t:e.t, w:e.w, src:"ics" });
  }
  return out;
}
/* .ics export: put any suggestion, or the whole day, into the calendar app the person already uses. */
function downloadICS(items, filename = "scrollwell.ics") {
  items = items.map(it => ({ ...it, title:String(it.title).replace(/[\r\n]+/g, " ") })); // a title stays one line, or it could add lines of its own to the calendar
  const f = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const lines = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//ScrollWell//What to Do//EN","CALSCALE:GREGORIAN"];
  items.forEach((it, i) => lines.push("BEGIN:VEVENT", `UID:${Date.now()}-${i}@scrollwell`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(it.start)}`, `DTEND:${f(it.end)}`,
    `SUMMARY:${it.title.replace(/[,;]/g, "\\$&")}`, `DESCRIPTION:${(it.desc || "").replace(/[,;]/g, "\\$&").replace(/\n/g, "\\n")}`, ...(it.alarms || []).flatMap(d => ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${it.title.replace(/[,;]/g, "\\$&")}`, `TRIGGER:-P${d}D`, "END:VALARM"]), "END:VEVENT"));
  lines.push("END:VCALENDAR");
  const blob = new Blob([lines.join("\r\n")], { type:"text/calendar" }), a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

/* ------------------------------------------------------------ daylight (computed on the device, after SunCalc, BSD licence) */
function sunTimes(date, lat, lon) {
  const rad = Math.PI / 180, dayMs = 864e5, J1970 = 2440588, J2000 = 2451545, e = rad * 23.4397, J0 = 0.0009;
  const toDays = (d) => d.valueOf() / dayMs - 0.5 + J1970 - J2000;
  const fromJulian = (j) => new Date((j + 0.5 - J1970) * dayMs);
  const d0 = new Date(date); d0.setHours(12, 0, 0, 0);
  const lw = rad * -lon, phi = rad * lat, d = toDays(d0);
  const n = Math.round(d - J0 - lw / (2 * Math.PI)), ds = J0 + lw / (2 * Math.PI) + n;
  const M = rad * (357.5291 + 0.98560028 * ds);
  const C = rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
  const Lm = M + C + rad * 102.9372 + Math.PI;
  const dec = Math.asin(Math.sin(e) * Math.sin(Lm));
  const Jnoon = J2000 + ds + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * Lm);
  const w = Math.acos((Math.sin(-0.833 * rad) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec)));
  const Jset = J2000 + (J0 + (w + lw) / (2 * Math.PI) + n) + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * Lm);
  return { rise:fromJulian(Jnoon - (Jset - Jnoon)), set:fromJulian(Jset) };
}

function wallClock(d, tz) {
  if (!tz) return d;
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone:tz, hour:"2-digit", minute:"2-digit", hourCycle:"h23" }).formatToParts(d).map(x => [x.type, x.value]));
    const out = new Date(d); out.setHours(+p.hour, +p.minute, 0, 0); return out;
  } catch { return d; }
}
function sunLocal(date, city) {
  const s = sunTimes(date, city.lat, city.lon);
  const base = new Date(date); base.setHours(12, 0, 0, 0);
  const rise = wallClock(s.rise, city.tz), set = wallClock(s.set, city.tz);
  rise.setFullYear(base.getFullYear(), base.getMonth(), base.getDate()); set.setFullYear(base.getFullYear(), base.getMonth(), base.getDate());
  return { rise, set };
}

/* ------------------------------------------------------------ weather: live from Open-Meteo when connected, otherwise a seasonal sample */
const WCODE = (c) => c === 0 ? ["Clear","sun",false] : c <= 2 ? ["Partly cloudy","cloud-sun",false] : c === 3 ? ["Cloudy","cloudy",false]
  : c <= 48 ? ["Foggy","cloudy",false] : c <= 57 ? ["Drizzle","cloud-rain",true] : c <= 67 ? ["Rain","cloud-rain",true]
  : c <= 77 ? ["Snow","snowflake",true] : c <= 82 ? ["Showers","cloud-rain",true] : c <= 86 ? ["Snow showers","snowflake",true] : ["Thunderstorm","cloud-rain",true];
function currentWeather() {
  const st = APP.state, city = CITIES[st.user.city] || CITIES.other;
  if (isOn("weather") && st.weather && st.weather.city === st.user.city && Date.now() - st.weather.at < 60 * 6e4) return st.weather;
  const m = now().getMonth(), warm = Math.round([7, 9, 13, 16, 20, 24, 27, 27, 23, 18, 11, 8][m] + (45 - city.lat) * 0.55);
  const code = [3, 2, 61, 1, 0, 1][(now().getDate() + m) % 6];
  const [label, ic, wet] = WCODE(code);
  return { temp:warm, code, label, ic, wet, live:false, city:st.user.city, at:Date.now() };
}
async function refreshWeather(force = false) {
  const st = APP.state, city = CITIES[st.user.city];
  if (!isOn("weather") || !city || st.user.city === "other") return false;
  if (!force && st.weather && st.weather.city === st.user.city && Date.now() - st.weather.at < 30 * 6e4) return false;
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}&current=temperature_2m,weather_code,wind_speed_10m&timezone=auto&forecast_days=1`;
    const r = await fetch(url, { cache:"no-store" });
    if (!r.ok) throw new Error(r.status);
    const j = await r.json(), code = j.current.weather_code, [label, ic, wet] = WCODE(code);
    st.weather = { temp:Math.round(j.current.temperature_2m), code, label, ic, wet, wind:Math.round(j.current.wind_speed_10m), live:true, city:st.user.city, at:Date.now() };
    save(); return true;
  } catch { return false; }
}

/* ------------------------------------------------------------ the agent: context */
function tod(d, rhythm) {
  const W = toMin(rhythm.wake); let S = toMin(rhythm.sleep); if (S <= W) S += 1440;
  const m = d.getHours() * 60 + d.getMinutes(); let t = m;
  if (m < W - 60) t = m + 1440;
  if (t >= S) return "night";
  if (t < W) return "early";
  if (t >= S - 60) return "late";
  if (t < W + 90) return "early";
  if (m < 720) return "morning";
  if (m < 840) return "midday";
  if (m < 1080) return "afternoon";
  return "evening";
}
/* after a late shift the evening starts later: bedtime moves to two hours after the last thing in the calendar */
function bedtime(at, rhythm, evs) {
  const S = toMin(rhythm.sleep), W = toMin(rhythm.wake), m = at.getHours() * 60 + at.getMinutes(), list = m < W - 60 ? calendarFor(daysAgo(1, at)) : evs, end = (e) => toMin(e.e) + (toMin(e.e) < toMin(e.s) ? 1440 : 0), last = Math.max(0, ...list.map(end)), bed = S <= W ? S + 1440 : S;
  return last > bed - 120 ? { ...rhythm, sleep:fromMin(last + 120) } : rhythm;
}
const TOD_WORD = { early:"morning", morning:"morning", midday:"day", afternoon:"afternoon", evening:"evening", late:"evening", night:"night" };
function getContext(at = now(), opts = {}) {
  const st = APP.state, u = st.user, city = CITIES[u.city] || CITIES.other;
  const evs = calendarFor(at), awake = APP.state.awake > Date.now(), T = awake ? "evening" : tod(at, bedtime(at, u.rhythm, evs)), mNow = at.getHours() * 60 + at.getMinutes();
  const cur = evs.find(e => toMin(e.s) <= mNow && mNow < toMin(e.e));
  const next = evs.find(e => toMin(e.s) > mNow);
  const W = toMin(u.rhythm.wake); let S = toMin(u.rhythm.sleep); if (S <= W) S += 1440;
  const tNow = mNow < W - 60 ? mNow + 1440 : mNow;
  const untilSleep = S - tNow, untilNext = next ? toMin(next.s) - mNow : null;
  const free = awake ? 60 : cur ? 0 : Math.max(0, Math.min(untilNext ?? 9999, untilSleep - 20));
  const health = hasKind("health") ? sampleData().health : null;
  const shortSleep = health && parseInt(health.sleep) < 6;
  const baseE = { early:2, morning:3, midday:2, afternoon:2, evening:2, late:1, night:1 }[T];
  const sun = sunLocal(at, city), weather = currentWeather();
  const ctx = {
    at, T, awake, evs, cur, next, free, untilNext, untilSleep, city, sun, weather, health, shortSleep,
    dark:at < sun.rise || at > sun.set,
    minutes:opts.minutes ?? st.ctx.minutes ?? (cur ? 5 : clamp(free, 5, APP.mode === "own" && !u.name ? 12 : 120)), // before we know each other: something small
    energy:opts.energy ?? st.ctx.energy ?? clamp(baseE - (shortSleep ? 1 : 0), 1, 3),
    where:opts.where ?? st.ctx.where ?? (["early","late","night"].includes(T) ? "home" : "any"),
    ask:opts.ask || null, planning:!!opts.planning, exclude:opts.exclude || new Set(),
  };
  return ctx;
}

/* ------------------------------------------------------------ the agent: what could you do right now? */
const CAT_IC = { learn:"lightbulb", move:"activity", outside:"trees", social:"users", create:"palette", calm:"leaf", rest:"bed", practical:"list-todo", culture:"drama", focus:"target" };
const CAT_TONE = { learn:"t-sky", move:"t-sun", outside:"t-sun", social:"t-coral", create:"t-coral", calm:"t-sky", rest:"t-sky", practical:"t-sun", culture:"t-coral", focus:"t-sky" };
const CAT_LABEL = { learn:"Learn", move:"Move", outside:"Outside", social:"People", create:"Make", calm:"Calm", rest:"Rest", practical:"Sorted", culture:"Culture", focus:"Focus" };
const doneToday = (id) => APP.state.log.some(l => l.date === ymd(now()) && (l.cid === id || l.id === id));
const skippedToday = (id) => (APP.state.skips[ymd(now())] || []).includes(id);
const mentorName = (id) => MENTORS.find(m => m.id === id)?.name || id;

const FAMILY = /^(mum|mom|mama|mother|dad|papa|father|grand\w*|gran|nan|oma|opa|aunt\w*|uncle|sister|brother|cousin)\b/i;
function candidates(ctx) {
  const st = APP.state, u = st.user, out = [], data = sampleData(), day = ctx.at.getDay();
  const add = (c) => out.push(Object.assign({ e:1, where:"any", tod:null, v:[], src:[], why:[], tools:[], urg:0 }, c));
  // 1. the next micro-step on each path
  st.paths.filter(p => !p.paused).forEach(p => {
    const m = todayMicro(p, ctx.at, ctx.exclude); if (!m) return;
    const st2 = p.steps[p.cur];
    add({ id:m.id, kind:"path", path:p.id, t:m.t, d:`Step ${p.cur + 1} of ${p.steps.length} on your ${p.label} path: ${st2.t}.`, cat:p.cat, min:m.min, e:m.e, where:m.where, ic:p.ic,
      src:["paths"], tag:p.label, why:[`Next step on your ${p.label} path`], tools:[`paths.next_step("${p.label}") → step ${p.cur + 1}: ${st2.t}`] });
  });
  // 2. this week's actions from the 4-week scroll plan
  const plan = st.check.plan;
  if (plan) {
    const w = planWeek();
    (plan.weeks[w] || []).filter(id => !plan.done[id]).slice(0, 2).forEach(id => {
      const a = ACT[id]; if (!a) return;
      add({ id:"plan:" + id, kind:"plan", planId:id, t:a.title, d:a.how, cat:a.cat === "offline" ? "outside" : a.cat === "feed" ? "calm" : "practical", min:a.e === 1 ? 2 : a.e === 2 ? 5 : 10, e:1, ic:a.ic,
        tod:a.id === "M08" || a.id === "M03" ? ["evening","late"] : a.id === "M06" ? ["early","morning"] : null,
        src:["plan"], tag:"Your 4-week plan", why:[`Week ${w + 1} of your 4-week plan`], tools:[`habits.this_week(${w + 1}) → "${a.title}"`], link:a.link });
    });
  }
  // 3. ideas and rituals (mentor rituals only for mentors you picked)
  ACTIVITIES.forEach(a => {
    if (a.m && !u.mentors.includes(a.m)) return;
    if (a.days && !a.days.includes(day)) return;
    if (a.link === "news" && st.check.news?.days?.includes(ymd(ctx.at))) return;
    add({ ...a, kind:"act", t:fillT(a.t, { city:ctx.city.name }), d:fillT(a.d, { city:ctx.city.name }), ic:CAT_IC[a.cat], v:a.v || [],
      src:a.m ? ["mentor"] : [], tag:a.m ? mentorName(a.m) : null, why:a.m ? [`${mentorName(a.m)}'s method`] : [] });
  });
  // 4. promises found in mail
  if (hasKind("mail")) {
    const src = kindSource("mail");
    data.mail.forEach((m, i) => {
      const when = m.ago === 1 ? "yesterday" : `${m.ago} days ago`;
      if (m.k === "call") add({ id:"mail:" + i, kind:"mail", t:`Call ${m.who} back`, d:`${cap(when)} you wrote: "${m.quote}"`, cat:"social", min:15, e:1, ic:"phone-call", v:[FAMILY.test(m.who) ? "family" : "friends"],
        tod:["midday","afternoon","evening"], src:["mail"], tag:src.name, urg:6 + m.ago * 2, why:["A promise you made"], tools:[`${src.mcp?.server || "mail"}.search_threads("call you") → 1 open promise to ${m.who}`] });
      else add({ id:"mail:" + i, kind:"mail", t:m.k === "send" ? `Send ${m.who} ${m.about}` : `Reply to ${m.who}`, d:m.k === "send" ? `You said you would, ${when}. Done in ten minutes.` : `About ${m.about}. A short answer is enough.`,
        cat:"practical", min:10, e:1, ic:"send", tod:["morning","midday","afternoon"], src:["mail"], tag:src.name, urg:4 + m.ago * 2, why:["Something you owe someone"], tools:[`${src.mcp?.server || "mail"}.search_threads("unanswered") → ${m.who}`] });
    });
  }
  // 5. friends you have not talked to in a while
  if (isOn("contacts")) data.friends.filter(f => f.weeks >= 3).forEach((f, i) => add({ id:"friend:" + i, kind:"friend", t:`Message ${f.name}`, d:`You haven't talked in ${f.weeks} weeks. One line is enough: "Thought of you today."`,
    cat:"social", min:3, e:1, ic:"message-circle", v:["friends","family"], src:["contacts"], tag:"Contacts", urg:f.weeks, why:[`${f.weeks} weeks since you last talked`], tools:[`contacts.recent_contacts() → ${f.name}: ${f.weeks} weeks`] }));
  // 6. events that fit your paths
  if (isOn("events")) data.events.filter(ev => ev.day === 0).forEach((ev, i) => {
    const startM = toMin(ev.at), mNow = ctx.at.getHours() * 60 + ctx.at.getMinutes();
    if (startM < mNow - 30 || startM - mNow > 240) return;
    if (ctx.evs.some(e => toMin(e.s) < startM + ev.min && toMin(e.e) > startM)) return; // never on top of something that is already in the calendar
    const fit = ev.fits && st.paths.find(p => p.id === ev.fits);
    add({ id:"event:" + ev.t, kind:"event", ev, t:ev.t, d:`Today at ${ev.at}, ${ev.where}.${fit ? ` Fits your ${fit.label} path.` : ""}`, cat:ev.cat, min:Math.min(ev.min, 15), e:2, ic:"ticket", where:"out", plan:true,
      src:["events"], tag:"Local events", urg:fit ? 14 : 6, why:[fit ? `Matches your ${fit.label} path` : "Happening near you today"], tools:[`events.search_events("${ctx.city.name}", today) → "${ev.t}" at ${ev.at}`] });
  });
  // 7. places near you, with real daylight
  if (isOn("gmaps") && ctx.city) {
    const minsToSet = (ctx.sun.set - ctx.at) / 6e4;
    ctx.city.places.forEach((pl, i) => {
      if (pl.k === "library") return add({ id:"place:" + i, kind:"place", place:pl, t:`Focus session at ${pl.n}`, d:`About ${pl.walk} minutes away. Phone in your bag, one task, one hour.`, cat:"focus", min:60, e:2, where:"out", ic:"library",
        tod:["morning","afternoon"], src:["maps"], tag:"Google Maps", why:["A quiet place near you"], tools:[`google-maps.places_nearby("library") → ${pl.n}, ${pl.walk} min walk`] });
      const sunset = (pl.k === "view" || pl.k === "water") && minsToSet > pl.walk && minsToSet < 90;
      if (!sunset && minsToSet > 0 && minsToSet < pl.walk * 2 + 5) return; // you would walk home in the dark
      add({ id:"place:" + i, kind:"place", place:pl, t:sunset ? `Sunset at ${pl.n}` : `Walk to ${pl.n}`, d:sunset ? `Sunset is at ${hm(ctx.sun.set)}, and it's about ${pl.walk} minutes on foot. ${minsToSet - pl.walk > 12 ? `Leave by ${fromMin(ctx.sun.set.getHours() * 60 + ctx.sun.set.getMinutes() - pl.walk - 5)} and you have time to sit down.` : "If you go now, you'll just catch it."}` : `About ${pl.walk} minutes on foot. Go without a plan, come back calmer.`,
        cat:"outside", min:sunset ? clamp(Math.round((minsToSet + 10) / 5) * 5, pl.walk + 10, 100) : pl.walk * 2 + 10, e:sunset ? 1 : 2, where:"out", ic:sunset ? "sunset" : "map-pin", v:["outside","adventure","calm"], tod:["morning","midday","afternoon","evening"], dayOnly:!sunset, golden:sunset,
        src:["maps"], tag:"Google Maps", urg:sunset ? 18 : 0, why:[sunset ? `Golden hour: sunset at ${hm(ctx.sun.set)}` : "A place near you"], tools:[`google-maps.places_nearby("${pl.k}") → ${pl.n}, ${pl.walk} min walk`] });
    });
  }
  // 8. study deadlines
  if (isOn("lms")) data.study.forEach((s, i) => add({ id:"study:" + i, kind:"study", t:`${s.subject}: ${s.task}`, d:`Due in ${plural(s.due, "day")}. 25 minutes now saves a stressful evening later.`, cat:"focus", min:25, e:2, ic:"graduation-cap",
    tod:["morning","midday","afternoon","evening"], src:["study"], tag:"Moodle", urg:clamp(12 - s.due * 2, 0, 12), why:[`Due in ${plural(s.due, "day")}`], tools:[`lms.list_deadlines() → ${s.subject}, ${s.task}, due in ${s.due} days`] }));
  // 9. small to-dos into small gaps
  if (hasKind("tasks")) [...data.tasks, ...(data.notes || [])].slice(0, 3).forEach((t, i) => add({ id:"task:" + i, kind:"task", t, d:"From your to-do list. Small gaps are made for small tasks.", cat:"practical", min:10, e:1, ic:"list-todo",
    tod:["morning","midday","afternoon","evening"], src:["tasks"], tag:kindSource("tasks")?.name, why:["On your to-do list"], tools:[`${kindSource("tasks")?.mcp?.server || "tasks"}.get_tasks() → "${t}"`] }));
  // 10. the study plan and the post office
  Study.cands(add); Post.cands(add);
  // 11. body signals
  if (ctx.health) {
    if (ctx.shortSleep) add({ id:"health:nap", kind:"health", t:"Take it easy today", d:`You slept ${ctx.health.sleep}. A 20 minute nap or an early night beats another coffee.`, cat:"rest", min:20, e:1, ic:"bed", where:"home", tod:["midday","afternoon","evening"],
      src:["health"], tag:"Health", urg:10, why:[`Short night: ${ctx.health.sleep}`], tools:[`health.sleep_summary(last_night) → ${ctx.health.sleep}`] });
    if (ctx.health.steps < 6000) add({ id:"health:steps", kind:"health", t:"A 15 minute walk", d:`${ctx.health.steps.toLocaleString("en")} steps so far. A short walk gets you past ${(ctx.health.steps + 1800).toLocaleString("en")}.`, cat:"outside", min:15, e:1, ic:"footprints", where:"out",
      tod:["morning","midday","afternoon","evening"], v:["outside","sport"], src:["health"], tag:"Health", why:["A slow day for your legs"], tools:[`health.steps_today() → ${ctx.health.steps}`] });
  }
  // 12. at night, the best next thing is sleep
  if (ctx.T === "night" || ctx.T === "late") {
    add({ id:"sleep", kind:"sleep", t:ctx.T === "night" ? "Sleep" : "Start winding down", d:ctx.T === "night" ? "Phone out of the bedroom, lights off. Tomorrow's first good thing is already waiting." : "Phone on the charger outside the bedroom, a few pages of a book, lights low.",
      cat:"rest", min:ctx.T === "night" ? 1 : 20, e:1, where:"home", ic:"moon", tod:["late","night"], v:["sleep","calm"], urg:ctx.T === "night" ? 50 : 12, why:[ctx.T === "night" ? "It's past your bedtime" : "Bedtime is close"] });
  }
  return out;
}

const TRIG_CATS = { boredom:["create","learn","outside","social","move"], habit:["calm","practical","move","outside"], lonely:["social"], stress:["calm","outside","move","focus"], fomo:["social","culture"], info:["learn","culture"] };
const TRIG_WHY = { boredom:"Boredom is your main trigger: making or learning beats the feed", habit:"Your apps open on habit: this is a better default", lonely:"When you feel alone, a real voice helps more than a feed",
  stress:"Stress is your trigger: this calms more than scrolling", fomo:"Fear of missing out is your trigger: this is the real thing", info:"You look for ideas: here's one worth your time" };
const PROF_CATS = { overloaded:["calm","outside","rest","social"], autopilot:["move","practical","outside"], comparer:["create","learn","calm"], intentional:["learn","focus","culture","move"] };

function scoreCand(c, ctx) {
  const st = APP.state, u = st.user, why = [...(c.why || [])];
  if (ctx.exclude.has(c.id) || ctx.exclude.has("cat:" + c.cat)) return null;
  if (!ctx.planning && doneToday(c.id)) return null;
  if (c.min > ctx.minutes + 2) return null;
  if (ctx.T === "night" && c.kind !== "sleep" && c.cat !== "rest" && c.cat !== "calm") return null;
  if (c.tod && !c.tod.includes(ctx.T)) return null;
  if (ctx.awake && (c.cat === "social" || c.where === "out" || c.id === "g_cook")) return null; // awake while others sleep: nothing that needs them, or the street
  if (c.dayOnly && ctx.dark) return null;
  if (ctx.where === "commute" && c.where !== "any") return null;
  if (ctx.where === "out" && c.where === "home") return null;
  let s = 40 + (c.urg || 0);
  if (c.kind === "path") s += 22;
  if (c.kind === "plan") s += 8;
  if (c.src.includes("mentor")) s += 8;
  const vm = VALUES.filter(v => u.more.includes(v.id) && (c.cat === "social" && c.v?.length ? c.v.includes(v.id) : v.cats.includes(c.cat) || (c.v || []).includes(v.id))); // Mum is family, not "time with friends"
  if (vm.length) { s += 14; why.push(`You want ${vm[0].why}`); }
  const trig = st.check.result?.answers?.TRIGGER;
  if (trig && TRIG_CATS[trig]?.includes(c.cat)) { s += 10; why.push(TRIG_WHY[trig]); }
  const prof = st.check.result?.scores?.profile;
  if (prof && PROF_CATS[prof]?.includes(c.cat)) s += 6;
  if (c.e > ctx.energy) s -= 12 * (c.e - ctx.energy); else if (c.e === ctx.energy) s += 4;
  if (ctx.energy === 1 && c.e === 1) why.push("Easy on a low-energy moment");
  if (ctx.where === "home" && c.where === "out") s -= 8;
  if (c.where === "out" && ctx.weather.wet) { s -= 22; }
  if (c.where === "out" && !ctx.weather.wet && ctx.weather.temp >= 12 && !ctx.dark) s += 6;
  if (c.golden) s += 10;
  if (c.cat === "outside" && ctx.dark && !c.golden) s -= 12;
  if (ctx.T === "early" && (c.src.includes("mentor") || ["calm","outside","rest"].includes(c.cat))) s += 18;
  if (ctx.T === "early" && c.kind === "path") s -= 8;
  if (ctx.T === "late" && ["calm","rest"].includes(c.cat)) s += 14;
  const share = c.min / Math.max(ctx.minutes, 1);
  if (share >= .25 && share <= 1) s += 6;
  if (c.tod?.includes(ctx.T)) s += 6;
  if (skippedToday(c.id)) s -= 35;
  if (!ctx.planning && st.log.some(l => l.date === ymd(now()) && l.cat === c.cat)) s -= c.golden || c.kind === "place" ? 60 : 14;
  if (ctx.ask?.cats?.length) s += ctx.ask.cats.includes(c.cat) ? 26 : -16;
  if (ctx.ask?.text && c.t.toLowerCase().includes(ctx.ask.text.toLowerCase().split(" ")[0]) && ctx.ask.text.length > 3) s += 6;
  s += seeded(c.id + ymd(ctx.at)) * 8;
  return { ...c, score:s, why:[...new Set(why)].slice(0, 3) };
}

function suggest(ctx, n = 4) {
  const scored = candidates(ctx).map(c => scoreCand(c, ctx)).filter(Boolean).sort((a, b) => b.score - a.score);
  const picked = [], cats = new Set();
  for (const c of scored) { if (picked.length >= n) break; if (cats.has(c.cat) && scored.length > n * 2) continue; picked.push(c); cats.add(c.cat); }
  for (const c of scored) { if (picked.length >= n) break; if (!picked.includes(c)) picked.push(c); }
  return picked;
}

/* The reasons and the simulated tool calls behind a suggestion: what the agent looked at. */
function explain(c, ctx) {
  const st = APP.state, reasons = [], tools = [];
  const calSrc = isOn("ics") ? "your calendar file" : isOn("gcal") ? "Google Calendar" : isOn("outlook") ? "Outlook" : null;
  if (ctx.cur) reasons.push({ ic:"calendar-days", t:`You're in "${ctx.cur.t}" until ${ctx.cur.e}, so something tiny` });
  else if (ctx.next && ctx.untilNext < 600) reasons.push({ ic:"clock", t:`You're free until ${ctx.next.s}${calSrc ? ` (${calSrc})` : ""}` });
  else reasons.push({ ic:"clock", t:`About ${fmtMin(ctx.minutes)} free right now` });
  if (calSrc) tools.push(`calendar.find_free_time(today) → ${ctx.cur ? "busy now" : ctx.next ? `free until ${ctx.next.s}` : "free until bedtime"}`);
  const whyIc = (w) => /path/i.test(w) ? "route" : /^You want/.test(w) ? "heart" : /trigger|habit|alone|ideas|default/i.test(w) ? "circle-help"
    : /method/i.test(w) ? "lightbulb" : /sunset|Golden/i.test(w) ? "sunset" : /promise|owe/i.test(w) ? "mail" : /weeks since/i.test(w) ? "message-circle"
    : /Due/.test(w) ? "graduation-cap" : /Matches|Happening/.test(w) ? "ticket" : /plan/i.test(w) ? "heart-pulse" : /night|sleep|bedtime/i.test(w) ? "moon" : /energy/i.test(w) ? "zap" : c.ic || "check";
  (c.why || []).forEach(w => reasons.push({ ic:whyIc(w), t:w }));
  if (c.where === "out") {
    reasons.push({ ic:ctx.weather.ic, t:`${ctx.weather.label}, ${ctx.weather.temp}°C${ctx.weather.live ? " right now" : " (sample)"}` });
    tools.push(`weather.now("${ctx.city.name}") → ${ctx.weather.label}, ${ctx.weather.temp}°C${ctx.weather.live ? " (live)" : " (sample)"}`);
  }
  reasons.push({ ic:"zap", t:`Fits your energy: ${["", "low", "okay", "high"][ctx.energy]}` });
  tools.push(...(c.tools || []));
  if (st.check.result) tools.unshift(`profile.read() → ${PROFILES[st.check.result.scores.profile].short}, trigger: ${TRIGGER_LABEL[st.check.result.answers.TRIGGER]?.toLowerCase() || "unknown"}`);
  return { reasons:reasons.slice(0, 5), tools };
}

/* ------------------------------------------------------------ "Ask": a simulated assistant that reads time, energy, place and mood from plain words */
function parseAsk(text) {
  const t = text.toLowerCase(), r = { text, cats:[], minutes:null, energy:null, where:null, mood:null };
  const mm = t.match(/(\d+)\s*(min|minute|minutes|mins|m\b)/), hh = t.match(/(\d+(?:[.,]\d+)?)\s*(h|hr|hour|hours)\b/);
  if (mm) r.minutes = +mm[1]; else if (hh) r.minutes = Math.round(parseFloat(hh[1].replace(",", ".")) * 60);
  else if (/half an hour/.test(t)) r.minutes = 30; else if (/an hour|one hour/.test(t)) r.minutes = 60; else if (/quick|short|few minutes|a minute/.test(t)) r.minutes = 10;
  if (/tired|exhausted|sleepy|low energy|lazy|drained|knackered|no energy|sick/.test(t)) r.energy = 1;
  else if (/energ|pumped|motivated|ready|restless|fit|strong/.test(t)) r.energy = 3;
  const add = (...c) => r.cats.push(...c);
  if (/bored|boring|nothing to do/.test(t)) { add("create", "learn", "outside", "social"); r.mood = "bored"; }
  if (/lonely|alone|someone|friend|social|people|talk|call/.test(t)) { add("social"); r.mood = r.mood || "lonely"; }
  if (/outside|walk|fresh air|sun|nature|park|out of the house/.test(t)) add("outside");
  if (/learn|practi[cs]e|language|read/.test(t)) add("learn"); if (/stud(y|ying)|revise|exam|lecture/.test(t)) add("focus", "focus"); if (/organi[sz]e|sort (something|things) out|paperwork|to.?do|errand|admin/.test(t)) add("practical");
  if (/move|sport|workout|exercise|run|gym|stretch/.test(t)) add("move");
  if (/calm|stress|anxious|overwhelm|relax|breathe|worried|nervous/.test(t)) { add("calm"); r.mood = r.mood || "stressed"; }
  if (/creative|make|draw|write|cook|bake|music|play/.test(t)) add("create");
  if (/sleep|bed|can't sleep|insomnia/.test(t)) add("rest", "calm");
  if (/focus|work|deadline|exam|productive|get things done/.test(t)) add("focus", "practical");
  if (/home|inside|indoors|couch|sofa/.test(t)) r.where = "home";
  if (/train|bus|tram|metro|commute|on the way|waiting/.test(t)) r.where = "commute";
  r.cats = [...new Set(r.cats)];
  return r;
}
function askReply(r, n) {
  const bits = [];
  if (r.minutes) bits.push(`about ${fmtMin(r.minutes)}`);
  if (r.energy === 1) bits.push("low energy"); if (r.energy === 3) bits.push("lots of energy");
  if (r.where === "home") bits.push("at home"); if (r.where === "commute") bits.push("on the way");
  if (r.mood === "bored") bits.push("bored"); if (r.mood === "lonely") bits.push("in need of people"); if (r.mood === "stressed") bits.push("a bit stressed");
  const lead = bits.length ? `Got it: ${bits.join(", ")}.` : "Got it.";
  return n ? `${lead} Here ${n === 1 ? "is one idea" : `are ${n} ideas`} that fit.` : `${lead} Nothing fits that exactly, so try a little more time.`;
}

/* ------------------------------------------------------------ the day, with the gaps filled */
function dayPlan(date) {
  const st = APP.state, u = st.user, evs = calendarFor(date);
  const W = toMin(u.rhythm.wake); let S = toMin(u.rhythm.sleep); if (S <= W) S += 1440;
  const blocks = [], used = new Set();
  const at = (m) => { const d = new Date(date); d.setHours(0, 0, 0, 0); return new Date(+d + m * 6e4); };
  const pick = (m, minutes, extra = {}) => {
    const ctx = getContext(at(m), { minutes, planning:true, exclude:used, energy:null, where:null, ...extra });
    ctx.minutes = minutes;
    const c = suggest(ctx, 1)[0];
    if (c) { used.add(c.id); used.add("cat:" + c.cat); }
    return c;
  };
  const morning = pick(W + 5, 15, { where:"home", ask:{ cats:["calm","outside","rest"] } });
  if (morning) blocks.push({ m:W + 5, len:morning.min, t:morning.t, d:morning.d, kind:"sug", c:morning });
  evs.forEach(e => blocks.push({ m:toMin(e.s), len:toMin(e.e) - toMin(e.s), t:e.t, d:e.w, kind:"cal", src:e.src, sample:e.sample, ev:e }));
  const busy = evs.map(e => [toMin(e.s), toMin(e.e)]).sort((a, b) => a[0] - b[0]);
  let cursor = W + 30; const gaps = [];
  for (const [a, b] of busy) { if (a - cursor >= 30) gaps.push([cursor, a]); cursor = Math.max(cursor, b + 10); }
  if (S - 60 - cursor >= 30) gaps.push([cursor, S - 60]);
  const filled = new Set();
  [...gaps].sort((x, y) => (y[1] - y[0]) - (x[1] - x[0])).slice(0, 4).forEach(g => {
    const c = pick(g[0] + 5, Math.min(g[1] - g[0] - 10, 90));
    if (c) { blocks.push({ m:g[0] + 5, len:c.min, t:c.t, d:c.d, kind:"sug", c }); filled.add(g); }
  });
  gaps.filter(g => !filled.has(g)).forEach(g => blocks.push({ m:g[0], len:g[1] - g[0], t:"Free time", d:`${fmtMin(g[1] - g[0])} that is just yours.`, kind:"free" }));
  blocks.push({ m:S - 45, len:45, t:"Wind down", d:u.mentors.includes("franklin") ? "Franklin's evening question, then the phone charges outside the bedroom." : "Phone charging outside the bedroom, a few pages of a book, lights low.", kind:"wind" });
  return blocks.sort((a, b) => a.m - b.m).map(b => ({ ...b, s:fromMin(b.m), e:fromMin(b.m + b.len) }));
}

/* ------------------------------------------------------------ logging what you did instead of scrolling */
function logDone(c, minutes, extra = {}) {
  const st = APP.state, d = now();
  const entry = { id:c.id + ":" + Date.now(), cid:c.id, t:c.t, cat:c.cat, min:minutes ?? c.min, at:d.toISOString(), date:ymd(d), src:c.kind, path:c.path || null, golden:!!c.golden };
  st.log.unshift(entry); st.place.push({ id:entry.id, cat:entry.cat, t:entry.t, at:entry.at, ...extra });
  st.log = st.log.slice(0, 400);
  if (c.kind === "path") { const p = st.paths.find(x => x.id === c.path); if (p) p.log[c.id] = ymd(d); }
  if (c.kind === "letter") Post.worked(c.letter); if (c.kind === "lecture") { const s = Study.find(c.subj); if (s) s.gone = ymd(now()); } if (c.kind === "project") { const p = st.projects.find(x => x.id === c.project); if (p) { p.asked = ymd(now()); const t = (extra.note || "").split("\n").map(x => x.trim()).filter(Boolean)[0]; if (t) Post.add({ t, from:p.id, lead:14 }); } }
  if (c.kind === "plan" && st.check.plan) st.check.plan.done[c.planId] = true;
  save(); return entry;
}
/* taking back a tick from today also takes back what it put down */
function unlogToday(cid) {
  const st = APP.state, gone = st.log.filter(l => l.cid === cid && l.date === ymd(now())).map(l => l.id);
  st.log = st.log.filter(l => !gone.includes(l.id)); st.place = st.place.filter(p => !gone.includes(p.id));
}
function weekLog(offset = 0) {
  const d = now(), dow = (d.getDay() + 6) % 7, mon = new Date(d); mon.setDate(d.getDate() - dow - offset * 7); mon.setHours(0, 0, 0, 0);
  const sun = new Date(+mon + 7 * 864e5);
  return APP.state.log.filter(l => { const t = new Date(l.at); return t >= mon && t < sun; });
}
function weekDays() {
  const d = now(), dow = (d.getDay() + 6) % 7, mon = new Date(d); mon.setDate(d.getDate() - dow);
  return Array.from({ length:7 }, (_, i) => { const x = new Date(mon); x.setDate(mon.getDate() + i); return ymd(x); });
}
