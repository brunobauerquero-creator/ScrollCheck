/* ScrollWell interface: shell, navigation, shared pieces, sheets, toasts and one event system for the whole app. */

const ACTS = {};     // click handlers by data-act
const INS = {};      // input handlers by data-in
const FORMS = {};    // submit handlers by data-form
const TABS = [
  { v:"now", l:"Now", ic:"zap" }, { v:"paths", l:"Paths", ic:"route" }, { v:"day", l:"Day", ic:"calendar-days" },
  { v:"check", l:"Check", ic:"heart-pulse" }, { v:"you", l:"You", ic:"circle-user-round" },
];

/* ------------------------------------------------------------ small building blocks */
const tile = (ic, tone = "t-sky", size = "") => `<span class="tile ${tone} ${size}">${icon(ic)}</span>`;
const btn = (label, act, cls = "btn-primary", extra = "") => `<button class="btn ${cls}" data-act="${act}" ${extra}>${label}</button>`;
const chip = (label, on, act, val, ic) => `<button class="pick" data-act="${act}" data-v="${esc(val)}" aria-pressed="${!!on}">${on ? icon("check", 16) : ic ? icon(ic, 16) : ""}${esc(label)}</button>`;
const seg = (opts, cur, act, extra = "") => `<div class="segc" role="group">${opts.map(([v, l]) => `<button data-act="${act}" ${extra} data-v="${v}" aria-pressed="${String(cur) === String(v)}">${l}</button>`).join("")}</div>`;
const eyebrow = (t) => `<span class="eyebrow">${t}</span>`;
const firstName = () => APP.state.user.name || "";
const greet = (ctx) => {
  if (ctx.awake) return firstName() ? `Hello, ${esc(firstName())}` : "Hello";
  const w = { early:"Good morning", morning:"Good morning", midday:"Hello", afternoon:"Good afternoon", evening:"Good evening", late:"Good evening", night:"Hello" }[ctx.T];
  return firstName() ? `${w}, ${esc(firstName())}` : w;
};
const LOGO = `<svg viewBox="0 0 200 200" aria-hidden="true"><defs><clipPath id="mk"><rect x="16" y="24" width="120" height="96" rx="40"/></clipPath></defs><path d="M40 108 L26 148 L74 116 Z" fill="#FF6F59"/><rect x="16" y="24" width="120" height="96" rx="40" fill="#FF6F59"/><path d="M160 148 L174 188 L126 156 Z" fill="#FEC601"/><rect x="64" y="64" width="120" height="96" rx="40" fill="#FEC601"/><g clip-path="url(#mk)"><rect x="64" y="64" width="120" height="96" rx="40" fill="#66C7F4"/></g><circle cx="88" cy="86" r="5" fill="#1F2A44"/><circle cx="112" cy="86" r="5" fill="#1F2A44"/><path d="M86 100 Q100 113 114 100" fill="none" stroke="#1F2A44" stroke-width="5" stroke-linecap="round"/></svg>`;
const agentSays = (html) => `<div class="agent"><span class="agent-av">${LOGO}</span><div class="agent-b">${html}</div></div>`;

/* ------------------------------------------------------------ routing: #/view/param */
function route() {
  const h = location.hash.replace(/^#\/?/, "");
  const [view, ...params] = h.split("/").map(decodeURIComponent);
  return { view:view || "", params };
}
function go(path) {
  const target = "#/" + path;
  if (location.hash === target) render(true); else location.hash = target;
}
let lastView = null;
function render(fromNav = false) {
  const r = route(), st = APP.state;
  let v = r.view;
  if (v === "catch") { paint("catch", viewCatch(r.params[0]), fromNav); lastView = v; return; } APP.catch = null;
  if (!st.onboard.done && !["welcome","setup","quiz","look"].includes(v)) v = "welcome";
  if (st.onboard.done && (v === "welcome" || v === "")) v = "now";
  const views = {
    welcome:viewWelcome, setup:() => viewSetup(+r.params[0] || 0), quiz:viewQuiz, now:viewNow, paths:viewPaths,
    path:() => viewPath(r.params[0]), place:viewPlace, future:viewFuture, look:viewLook, journey:viewJourney, study:viewStudy, post:viewPost, money:viewMoney, day:() => viewDay(r.params[0] || "today"), check:() => viewCheck(r.params[0] || "profile"), you:viewYou,
  };
  const html = (views[v] || viewNow)();
  const changed = v !== lastView || fromNav;
  paint(v, html, changed);
  if (changed) { window.scrollTo({ top:0 }); Voice.quit(); }
  lastView = v;
}
function paint(v, html, enter = true) {
  document.body.dataset.view = v;
  // a new screen comes in fresh; on the same screen only what differs changes, so living parts and typing survive
  const main = $("#main");
  if (enter) { main.className = "view enter"; main.innerHTML = html; } else { main.classList.remove("enter"); morph(main, html); }
  chrome(v); Stage.sync(main);
  if (v === "now" || v === "welcome" || v === "catch" && APP.catch?.phase === "still") Place.show("now"); else if (v === "place") Place.show(APP.placeAll ? "far" : "explore"); else if (v === "setup" || v === "quiz") Place.show(route().view === "setup" && SETUP[+route().params[0] || 0]?.id === "build" ? "now" : "peek"); else Place.hide();
  AFTER[v]?.(); Edges.update();
}
const AFTER = {};
/* refresh the current screen in place, keeping the scroll position */
function refresh() { const y = window.scrollY; render(false); window.scrollTo({ top:y }); }

function chrome(v) {
  const st = APP.state, p = persona();
  const tabsOn = st.onboard.done && !["welcome","setup","quiz","catch","place","future","look"].includes(v);
  document.body.classList.toggle("no-tabs", !tabsOn);
  const tabv = ["path", "journey", "study", "post", "money"].includes(v) ? "paths" : v;
  morph($("#tabs"), `<div class="tabs-in">${TABS.map(t => `<button class="tab" data-act="tab" data-v="${t.v}" ${t.v === tabv ? 'aria-current="page"' : ""}><span class="ti">${icon(t.ic)}</span>${t.l}</button>`).join("")}</div>`);
  document.body.classList.toggle("dim", !!$(".now.dim"));
  morph($("#banner"), (v === "now" ? `<button class="iconbtn place-open" data-act="place-open" aria-label="Visit your place">${icon("trees")}</button>` : "") + (p && !["catch", "place", "future", "look"].includes(v) ? `<button class="who" data-act="sheet-personas" aria-label="Sample profile: ${esc(p.name)}, ${esc(p.tag)}. Switch or leave."><span class="ini" style="background:${p.color}">${esc(p.name[0])}</span><span><b>${esc(p.name)}</b><small>Sample</small></span></button>` : ""));
}

/* ------------------------------------------------------------ sheets (bottom sheets) and toasts */
function openSheet(html, opts = {}) {
  const el = $("#sheet"); Voice.leave(el);
  el.innerHTML = `<div class="backdrop" data-act="close-sheet"></div><div class="sheet ${opts.cls || ""}" tabindex="-1" role="dialog" aria-modal="true" aria-label="${esc(opts.label || "Details")}">
    <div class="grab" aria-hidden="true"></div><button class="sheet-x" data-act="close-sheet" aria-label="Close">${icon("x", 20)}</button>${html}</div>`;
  el.classList.remove("closing"); clearTimeout(sheetTimer); el.hidden = false; document.body.classList.add("sheet-open"); Stage.sync(el);
  APP.sheet = opts.name || true;
  setTimeout(() => (el.querySelector("[autofocus]") || el.querySelector(".sheet"))?.focus({ preventScroll:true }), 60);
}
let sheetTimer = 0;
function closeSheet() {
  const el = $("#sheet"); if (el.hidden) return; Voice.leave(el);
  el.classList.add("closing"); APP.sheet = null;
  sheetTimer = setTimeout(() => { el.hidden = true; el.innerHTML = ""; Stage.sync(el); el.classList.remove("closing"); document.body.classList.remove("sheet-open"); }, 180);
}
let toastTimer = null;
function toast(msg, undo) {
  const el = $("#toast");
  el.innerHTML = `<p>${msg}</p>${undo ? `<button data-act="undo">Undo</button>` : ""}`;
  APP.undo = undo || null; el.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, undo ? 5000 : 3200);
}
ACTS.undo = () => { const u = APP.undo; APP.undo = null; $("#toast").hidden = true; if (u) { u(); save(); refresh(); } };
ACTS["close-sheet"] = closeSheet;
ACTS.tab = (el) => { closeSheet(); go(el.dataset.v); };
ACTS.nav = (el) => { closeSheet(); go(el.dataset.v); };

/* ------------------------------------------------------------ one event system */
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-act]");
  if (!el || el.disabled) return;
  const fn = ACTS[el.dataset.act];
  if (fn) { e.preventDefault(); fn(el, e); }
});
document.addEventListener("input", (e) => { const el = e.target.closest("[data-in]"); if (el && INS[el.dataset.in]) INS[el.dataset.in](el, e); });
document.addEventListener("change", (e) => { const el = e.target.closest("[data-change]"); if (el && INS[el.dataset.change]) INS[el.dataset.change](el, e); });
document.addEventListener("submit", (e) => { const f = e.target.closest("[data-form]"); if (f) { e.preventDefault(); FORMS[f.dataset.form]?.(f, e); } });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { if (Voice.on || Voice.asking) Voice.quit(); else if (APP.sheet) closeSheet(); else if (Player.open()) Player.stop(); else if (route().view === "look") ACTS["look-done"](); else if (["place", "future"].includes(route().view)) go(route().view === "place" ? "now" : "paths"); }
  // "return" on the phone keyboard puts it away, so the button underneath can be reached
  if (e.key === "Enter" && e.target.matches?.("input") && !e.target.form && !e.isComposing) e.target.blur();
  if (!Player.open() && QUIZKEYS(e)) e.preventDefault();
});

/* ------------------------------------------------------------ sample profiles */
function personaCards(compact = false) {
  return `<div class="personas ${compact ? "compact" : ""}">${PERSONAS.map(p => {
    const prof = PROFILES[score(p.check).profile];
    return `<button class="persona" data-act="persona" data-v="${p.id}">
      <span class="ini" style="background:${p.color}">${esc(p.name[0])}</span>
      <span class="pt"><b>${esc(p.name)}</b><span>${esc(p.tag)}</span><span class="tagrow"><span class="tag">${prof.short}</span><span class="tag q">${esc(CITIES[p.city].name)}</span></span></span>
      ${icon("chevron-right", 20)}</button>`;
  }).join("")}</div>`;
}
ACTS.persona = (el) => { closeSheet(); loadMode(el.dataset.v); Place.reset(); refreshWeather().then(ok => ok && refresh()); go("now"); toast(`You're exploring ${esc(persona().name)}'s profile. Nothing here touches your own data.`); };
ACTS["exit-persona"] = () => { closeSheet(); loadMode("own"); Place.reset(); go(APP.state.onboard.done ? "now" : "welcome"); };
ACTS["sheet-personas"] = () => openSheet(`<h2>Explore a sample profile</h2><p class="muted small">Five different lives, one app. Each sample keeps its own progress on this device.${persona() ? ` You're looking at <b>${esc(persona().name)}</b>, ${esc(persona().tag)}.` : ""}</p>
  ${personaCards(true)}
  <div class="btn-row">${APP.mode !== "own" ? btn("Leave the sample", "exit-persona", "btn-primary") : ""}${APP.mode !== "own" ? btn("Reset this sample", "reset-persona", "btn-quiet") : ""}</div>`, { label:"Sample profiles" });
ACTS["reset-persona"] = () => { const id = APP.mode; store.del(keyFor(id)); loadMode(id); Place.reset(); closeSheet(); go("now"); toast("Sample profile reset."); };
