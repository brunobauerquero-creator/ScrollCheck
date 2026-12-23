/* Welcome, onboarding (five short chapters with the Scroll Check inside) and the Scroll Check quiz. */

/* ------------------------------------------------------------ welcome */
function viewWelcome() {
  const st = APP.state;
  const resume = st.onboard.step > 0;
  return `<section class="welcome">
    <div class="w-sky"><div class="lockup-lg">${LOGO}<span class="wm">scroll<span>well</span></span></div>
      <h1>Less scrolling,<br>more living.</h1></div>
    <div class="place-window" data-place data-place-window></div>
    <div class="now-side"><article class="hero-card">
      <p class="hc-d big-d">Tell me who you want to become. Whenever you reach for your phone, I have the next good thing ready.</p>
      ${st.migrated ? `<p class="note">${icon("circle-check", 16)} Welcome back. Your Scroll Check result from ${esc(fmtDate(st.check.result.date))} is still here.</p>` : ""}
      ${btn(resume ? "Continue setting up" : "Make it mine", "start-setup")}
      <p class="small muted center">About 6 minutes. Everything stays on this device.</p></article>
    <div class="shore">
      <h2 class="sec">This small island becomes yours</h2>
      <p class="muted">Each good thing you do puts something on it that stays: a tree for a walk, a house with the light on for a call. It grows with time, not with visits. So the best thing you can do for it is put the phone down.</p>
      <h2 class="sec">The idea in 38 seconds</h2>
      <div data-mod="film" data-key="film-instead" data-opts='{"film":"instead"}'></div>
      <h2 class="sec">Or look through someone else's eyes</h2>
      <p class="muted small">Five sample people with sample data.</p>
      ${personaCards()}
    </div></div>
  </section>`;
}
ACTS["start-setup"] = () => { if (APP.mode !== "own") loadMode("own"); go(`setup/${APP.state.onboard.step || 0}`); };

/* ------------------------------------------------------------ onboarding */
const CHAPTERS = ["You","Scrolling","Future","Week","Apps"];
const SETUP = [
  { id:"name", ch:0 }, { id:"stage", ch:0 }, { id:"city", ch:0 },
  { id:"check", ch:1 },
  { id:"future", ch:2 }, { id:"learn", ch:2 }, { id:"mentors", ch:2, optional:true },
  { id:"more", ch:3 }, { id:"rhythm", ch:3 }, { id:"moments", ch:3 },
  { id:"connect", ch:4 },
  { id:"build", ch:5 },
];
const SETUP_UI = { icat:"all", search:"" };

function setupBar(i) {
  const ch = SETUP[i].ch;
  const segs = CHAPTERS.map((c, k) => {
    const steps = SETUP.filter(s => s.ch === k), idx = SETUP.indexOf(steps[0]);
    const done = k < ch ? 1 : k > ch ? 0 : (i - idx) / steps.length;
    return `<div class="seg"><i style="width:${Math.round(done * 100)}%"></i></div>`;
  }).join("");
  return `<div class="sbar">
    <button class="iconbtn" data-act="setup-back" aria-label="Back">${icon("chevron-left")}</button>
    <div class="sbar-m"><div class="segs5" aria-hidden="true">${segs}</div>
      <div class="segl5" aria-hidden="true">${CHAPTERS.map((c, k) => `<span class="${k === ch ? "on" : ""}">${c}</span>`).join("")}</div></div>
    ${APP.editing ? `<button class="linkbtn" data-act="setup-done-edit">Done</button>` : `<span class="sstep">${i + 1}/${SETUP.length}</span>`}
  </div>`;
}
function viewSetup(i) {
  const st = APP.state, u = st.user;
  i = clamp(i, 0, SETUP.length - 1);
  if (!APP.editing) { st.onboard.step = i; save(); }
  const step = SETUP[i];
  const body = SETUP_VIEWS[step.id](u, st);
  if (step.id === "build") return body;
  const cta = APP.editing ? "Save" : (SETUP_CTA[step.id]?.(u, st) || "Continue");
  const quiet = step.id === "check" && !st.check.result && !APP.editing;
  return `<section class="setup">${setupBar(i)}
    <div class="sbody">${body}</div>
    <div class="snav">${btn(cta, "setup-next", quiet ? "btn-ghost" : "btn-primary", SETUP_OK[step.id] && !SETUP_OK[step.id](u, st) ? "disabled" : "")}
      ${step.optional && !APP.editing ? `<button class="linkbtn center" data-act="setup-skip">Skip for now</button>` : ""}</div></section>`;
}
const SETUP_OK = { name:(u) => u.name.trim().length > 0 && !!u.age, stage:(u) => !!u.stage, city:(u) => !!u.city, learn:(u) => u.interests.length + u.customInterests.length > 0 };
const SETUP_CTA = { check:(u, st) => st.check.result ? "Continue" : "Skip for now", connect:(u, st) => Object.values(st.conn).some(c => c.on) ? "Build my plan" : "Continue without apps" };

const SETUP_VIEWS = {
  name:(u) => `${agentSays("Hi, I'm your ScrollWell agent. I'll find you something better to do than the feed. First, a little about you.")}
    <h1 class="sq">What should I call you?</h1>
    <label class="lbl" for="in-name">Your first name</label>
    <input id="in-name" class="field" data-in="name" value="${esc(u.name)}" autocomplete="given-name" placeholder="Your name" maxlength="30">
    <p class="lbl">Your age</p>
    <div class="chips">${AGES.map(a => chip(a, u.age === a, "pick-age", a)).join("")}</div>`,
  stage:(u) => `<h1 class="sq">What does your week mostly look like?</h1><p class="muted">So I know when you have time, and what kind of help fits.</p>
    <div class="cards1">${LIFE_STAGES.map(s => `<button class="opt big" data-act="pick-stage" data-v="${s.id}" aria-pressed="${u.stage === s.id}">${tile(s.ic, u.stage === s.id ? "t-coral" : "t-sky")}<span><b>${s.label}</b><span>${s.sub}</span></span></button>`).join("")}</div>`,
  city:(u) => `<h1 class="sq">Where do you live?</h1><p class="muted">For real sunrise and sunset times, the weather and places near you.</p>
    <div class="chips">${Object.entries(CITIES).map(([k, c]) => chip(c.name, u.city === k, "pick-city", k, "map-pin")).join("")}</div>
    ${u.city ? `<p class="note">${icon("sunset", 16)} In ${esc(CITIES[u.city].name)} the sun sets at <b>${hm(sunLocal(now(), CITIES[u.city]).set)}</b> today.</p>` : ""}`,
  check:(u, st) => st.check.result ? checkMini(st) : `<span class="tile t-coral xl">${icon("heart-pulse")}</span>
    <h1 class="sq">First, how is scrolling treating you?</h1>
    <p class="muted">The Scroll Check: 16 quick taps, about 3 minutes. Built on our survey of young Europeans. You get one of four profiles, and I learn which moments to look out for.</p>
    <div class="btn-row">${btn("Start the Scroll Check", "quiz-start", "btn-primary", 'data-from="setup"')}</div>
    <p class="privacy">${icon("shield-check", 18)} Only your own answers. No ranking against anyone.</p>`,
  future:(u) => `<h1 class="sq">Picture your life in 5, 10 and 20 years.</h1><p class="muted">Rough is fine. I'll turn it into steps you can start today. Tap an idea to borrow it.</p>
    ${["y5","y10","y20"].map((k, n) => `<label class="lbl" for="in-${k}">In ${[5, 10, 20][n]} years</label>
      <textarea id="in-${k}" class="field" rows="2" data-in="future" data-k="${k}" maxlength="140" placeholder="${["Where, doing what, with whom?","What would make you proud?","What matters most by then?"][n]}">${esc(u.future[k])}</textarea>
      <div class="ideas">${FUTURE_IDEAS[k].slice(0, 4).map(t => `<button data-act="idea" data-k="${k}" data-v="${esc(t)}">${icon("plus", 14)}${esc(t)}</button>`).join("")}</div>`).join("")}`,
  learn:(u) => {
    const sel = [...u.interests.map(interestById).filter(Boolean), ...u.customInterests];
    const list = INTERESTS.filter(i => (SETUP_UI.icat === "all" || i.cat === SETUP_UI.icat) && (!SETUP_UI.search || i.label.toLowerCase().includes(SETUP_UI.search.toLowerCase())));
    return `<h1 class="sq">What do you want to learn, do or get better at?</h1><p class="muted">Anything. Each one becomes a path of small steps. Pick up to five.</p>
      ${sel.length ? `<div class="picked">${sel.map(i => `<button class="pchip" data-act="toggle-interest" data-v="${esc(i.id)}" aria-label="Remove ${esc(i.label)}">${icon(i.ic, 16)}${esc(i.label)}${icon("x", 14)}</button>`).join("")}</div>` : ""}
      <form class="addrow" data-form="custom-interest"><label class="sr" for="in-ci">Add your own</label>
        <input id="in-ci" class="field" name="ci" placeholder="Or type your own: learn to sail, get a job in Berlin…" maxlength="60" autocomplete="off">
        <button class="btn btn-ink" type="submit">${icon("plus", 18)}Add</button></form>
      <div class="filt" role="group" aria-label="Categories">${[["all","All"], ...ICATS.map(c => [c.id, c.label])].map(([k, l]) => `<button data-act="icat" data-v="${k}" aria-pressed="${SETUP_UI.icat === k}">${l}</button>`).join("")}</div>
      <div class="chips">${list.map(i => chip(i.label, u.interests.includes(i.id), "toggle-interest", i.id, i.ic)).join("")}</div>`;
  },
  mentors:(u) => `<h1 class="sq">Anyone you admire?</h1><p class="muted">Optional. I'll borrow their methods for your plan. I'll never rank you against them.</p>
    <div class="cards1">${MENTORS.map(m => `<button class="opt big mentor" data-act="toggle-mentor" data-v="${m.id}" aria-pressed="${u.mentors.includes(m.id)}">
      <span class="ini">${m.name.split(" ").filter(w => /^[A-Z]/.test(w)).map(w => w[0]).join("").slice(0, 2)}</span><span><b>${m.name}</b><span>${m.method}</span></span></button>`).join("")}</div>
    <div class="card"><b>Someone you know</b><p class="small muted">A grandparent, a teacher, a friend. Pick what you admire about them.</p>
      <form class="addrow" data-form="custom-mentor"><label class="sr" for="in-cm">Their name</label><input id="in-cm" class="field" name="cm" placeholder="e.g. my grandmother" maxlength="30" autocomplete="off"><button class="btn btn-ink" type="submit">${icon("plus", 18)}Add</button></form>
      <div class="chips">${QUALITIES.map(q => chip(q, (APP.qual || []).includes(q), "toggle-quality", q)).join("")}</div>
      ${u.custom.length ? `<div class="picked">${u.custom.map((c, i) => `<button class="pchip" data-act="rm-custom-mentor" data-v="${i}">${esc(c.name)}${c.qualities.length ? `: ${esc(c.qualities.join(", ").toLowerCase())}` : ""}${icon("x", 14)}</button>`).join("")}</div>` : ""}</div>`,
  more:(u) => `<h1 class="sq">What do you want more of in a normal week?</h1><p class="muted">This is what I'll look for whenever you have a free moment.</p>
    <div class="grid2">${VALUES.map(v => `<button class="opt tilebtn" data-act="toggle-value" data-v="${v.id}" aria-pressed="${u.more.includes(v.id)}">${icon(v.ic)}<span>${v.label}</span></button>`).join("")}</div>`,
  rhythm:(u) => `<h1 class="sq">When does your day start and end?</h1><p class="muted">I won't suggest a 10 km run at midnight. And after bedtime, the next good thing is sleep.</p>
    <div class="twin"><label class="card timecard">${icon("sunrise")}<span>Wake up</span><input type="time" class="field" data-in="wake" value="${esc(u.rhythm.wake)}"></label>
      <label class="card timecard">${icon("moon")}<span>Lights out</span><input type="time" class="field" data-in="sleep" value="${esc(u.rhythm.sleep)}"></label></div>`,
  moments:(u, st) => `<h1 class="sq">When do you usually open social media?</h1><p class="muted">That's exactly when I'll show up, with something better. No blocking, no guilt.${st.check.result ? " I pre-selected what your Scroll Check showed." : ""}</p>
    <div class="grid2">${MOMENTS.map(m => `<button class="opt tilebtn" data-act="toggle-moment" data-v="${m.id}" aria-pressed="${u.moments.includes(m.id)}">${icon(m.ic)}<span>${m.label}</span></button>`).join("")}</div>`,
  connect:(u, st) => `<h1 class="sq">Connect the apps that know your day.</h1><p class="muted">The more I see, the better my timing. Everything is read on your phone. Nothing is sold or posted.</p>
    <p class="note">${icon("info", 16)} In this prototype, most connections use realistic sample data. Weather, daylight and calendar files are real.</p>
    ${btn(`${icon("plug", 18)}Connect the usual five`, "conn-usual", "btn-ghost")}
    ${connList()}`,
  build:(u, st) => viewBuild(st),
};

/* ------------------------------------------------------------ onboarding actions */
INS.name = (el) => { APP.state.user.name = el.value.slice(0, 30); save(); syncNext(); };
INS.future = (el) => { APP.state.user.future[el.dataset.k] = el.value.slice(0, 140); save(); };
INS.wake = (el) => { if (el.value) APP.state.user.rhythm.wake = el.value; save(); };
INS.sleep = (el) => { if (el.value) APP.state.user.rhythm.sleep = el.value; save(); };
function syncNext() { const i = +route().params[0] || 0, ok = SETUP_OK[SETUP[i]?.id]; const b = $('.snav [data-act="setup-next"]'); if (b && ok) b.disabled = !ok(APP.state.user, APP.state); }
ACTS["pick-age"] = (el) => { APP.state.user.age = el.dataset.v; save(); refresh(); };
ACTS["pick-stage"] = (el) => { APP.state.user.stage = el.dataset.v; save(); refresh(); };
ACTS["pick-city"] = (el) => { APP.state.user.city = el.dataset.v; APP.state.weather = null; save(); refresh(); };
ACTS.idea = (el) => { const k = el.dataset.k; APP.state.user.future[k] = el.dataset.v; save(); refresh(); };
ACTS.icat = (el) => { SETUP_UI.icat = el.dataset.v; refresh(); };
ACTS["toggle-interest"] = (el) => {
  const u = APP.state.user, id = el.dataset.v;
  if (u.interests.includes(id)) u.interests = u.interests.filter(x => x !== id);
  else if (u.customInterests.some(c => c.id === id)) u.customInterests = u.customInterests.filter(c => c.id !== id);
  else if (u.interests.length + u.customInterests.length >= 5) { toast("Five is plenty to start with. Remove one to add another."); return; }
  else u.interests.push(id);
  save(); refresh();
};
FORMS["custom-interest"] = (f) => {
  const v = f.ci.value.trim(); if (v.length < 2) return;
  const u = APP.state.user;
  if (u.interests.length + u.customInterests.length >= 5) { toast("Five is plenty to start with. Remove one to add another."); return; }
  const it = customInterest(v);
  const known = INTERESTS.find(i => i.label.toLowerCase() === v.toLowerCase());
  if (known) { if (!u.interests.includes(known.id)) u.interests.push(known.id); }
  else if (!u.customInterests.some(c => c.id === it.id)) u.customInterests.push(it);
  save(); refresh(); toast(`Added "${esc(known ? known.label : it.label)}". I'll build a ${ARCHETYPE_WORD[it.arch] || "step by step"} path for it.`);
};
const ARCHETYPE_WORD = { language:"language", instrument:"music", endurance:"training", body:"training", craft:"making", creative:"creative", habit:"habit", skill:"skill", tech:"skills", job:"job search", business:"founder", study:"study", social:"people", community:"volunteering", money:"money", travel:"travel", generic:"step by step" };
ACTS["toggle-mentor"] = (el) => { const u = APP.state.user, id = el.dataset.v; u.mentors = u.mentors.includes(id) ? u.mentors.filter(x => x !== id) : [...u.mentors, id]; save(); refresh(); };
ACTS["toggle-quality"] = (el) => { const q = el.dataset.v, s = new Set(APP.qual || []); s.has(q) ? s.delete(q) : s.add(q); APP.qual = [...s].slice(0, 3); refresh(); };
FORMS["custom-mentor"] = (f) => { const v = f.cm.value.trim(); if (!v) return; APP.state.user.custom.push({ name:v.slice(0, 30), qualities:APP.qual || [] }); APP.qual = []; save(); refresh(); };
ACTS["rm-custom-mentor"] = (el) => { APP.state.user.custom.splice(+el.dataset.v, 1); save(); refresh(); };
ACTS["toggle-value"] = (el) => { const u = APP.state.user, id = el.dataset.v; u.more = u.more.includes(id) ? u.more.filter(x => x !== id) : [...u.more, id]; save(); refresh(); };
ACTS["toggle-moment"] = (el) => { const u = APP.state.user, id = el.dataset.v; u.moments = u.moments.includes(id) ? u.moments.filter(x => x !== id) : [...u.moments, id]; save(); refresh(); };
ACTS["conn-usual"] = () => {
  ["gcal","gmail","gmaps","weather","events"].forEach(id => APP.state.conn[id] = { on:true, at:ymd(now()) });
  save(); refreshWeather(true).then(() => refresh()); refresh(); toast("Connected: Google Calendar, Gmail, Google Maps, weather and local events.");
};

ACTS["setup-next"] = () => {
  const i = +route().params[0] || 0, st = APP.state, step = SETUP[i];
  if (SETUP_OK[step.id] && !SETUP_OK[step.id](st.user, st)) return;
  if (step.id === "city") refreshWeather(true);
  if (APP.editing) return finishEdit();
  if (step.id === "check" && st.check.result && !st.user.moments.length) preselectMoments();
  go(`setup/${i + 1}`);
};
ACTS["setup-skip"] = () => { const i = +route().params[0] || 0; go(`setup/${i + 1}`); };
ACTS["setup-back"] = () => {
  const i = +route().params[0] || 0;
  if (APP.editing) return finishEdit();
  if (i === 0) go("welcome"); else go(`setup/${i - 1}`);
};
ACTS["setup-done-edit"] = () => finishEdit();
function finishEdit() { APP.editing = false; syncPaths(); save(); go(APP.editReturn || "you"); }
function preselectMoments() {
  const a = APP.state.check.result.answers, m = new Set(APP.state.user.moments);
  if (a.MORNING === 1) m.add("wake"); if (a.BED >= 3.5) m.add("bed");
  if (a.TRIGGER === "boredom") m.add("bored"); if (a.TRIGGER === "stress") m.add("avoid"); if (a.TRIGGER === "habit") m.add("breaks");
  APP.state.user.moments = [...m]; save();
}
/* paths follow the interests: new ones are created, removed ones are kept as paused history */
function syncPaths() {
  const st = APP.state, u = st.user, ids = [...u.interests, ...u.customInterests.map(c => c.id)];
  ids.forEach(id => { if (!st.paths.some(p => p.id === id)) { const it = interestById(id); if (it) st.paths.push(makePath(it, u)); } });
  st.paths.forEach(p => { p.paused = !ids.includes(p.id) ? true : p.paused === "user" ? "user" : false; });
  st.paths = st.paths.filter(p => ids.includes(p.id) || Object.keys(p.log).length);
}

/* ------------------------------------------------------------ the agent builds the plan */
function viewBuild(st) {
  const u = st.user, conns = CONNECTORS.filter(c => isOn(c.id));
  syncPaths(); save();
  const prof = st.check.result ? PROFILES[st.check.result.scores.profile] : null;
  const lines = [
    `profile.read() → ${esc(u.name)}, ${esc((LIFE_STAGES.find(s => s.id === u.stage) || {}).label || "")}, ${esc((CITIES[u.city] || CITIES.other).name)}`,
    prof ? `scroll_check.profile() → ${prof.short}, trigger: ${esc(TRIGGER_LABEL[st.check.result.answers.TRIGGER]?.toLowerCase() || "")}` : "scroll_check.profile() → not taken yet, using defaults",
    ...conns.slice(0, 5).map(c => c.mcp ? `${c.mcp.server}.${c.mcp.tools[0]}() → connected${c.real ? "" : " (sample data)"}` : `${c.id === "weather" ? "open-meteo.forecast" : "calendar_file.read"}() → live`),
    ...st.paths.slice(0, 5).map(p => `paths.create("${esc(p.label)}") → ${p.steps.length} steps, first: ${esc(p.steps[0].t)}`),
    st.check.plan ? `habits.plan() → ${st.check.plan.weeks.flat().length} actions over 4 weeks` : `habits.plan() → after the Scroll Check`,
    `agent.next_good_thing(now) → ready`,
  ];
  return `<section class="build">
    <div class="build-av">${LOGO}</div>
    <h1 class="sq center" id="b-title">Building your plan…</h1>
    <ol class="log" id="b-log">${lines.map((l, i) => `<li style="--d:${i * 260}ms">${icon("circle-check", 16)}<code>${l}</code></li>`).join("")}</ol>
    <div class="build-done" id="b-done" style="--d:${lines.length * 260 + 200}ms">
      <div class="card">
        <b class="h3">Ready${u.name ? `, ${esc(u.name)}` : ""}.</b>
        <div class="sumrow">${tile("route", "t-sky")}<span><b>${plural(st.paths.length, "path")}</b><span>${st.paths.map(p => esc(p.label)).join(", ") || "Add one any time"}</span></span></div>
        <div class="sumrow">${tile("heart-pulse", "t-coral")}<span><b>${prof ? prof.name : "Scroll Check later"}</b><span>${prof ? "Your 4-week plan is ready in Check" : "Take it any time in the Check tab"}</span></span></div>
        <div class="sumrow">${tile("plug", "t-sun")}<span><b>${plural(conns.length, "app")} connected</b><span>${conns.map(c => esc(c.name)).join(", ") || "Works without, with simpler ideas"}</span></span></div>
      </div>
      ${btn("Show me what to do now", "setup-finish")}
    </div></section>`;
}
ACTS["setup-finish"] = () => { const st = APP.state; st.onboard.done = true; st.onboard.step = 0; syncPaths(); save(); go("now"); };

/* ------------------------------------------------------------ Scroll Check quiz (used in onboarding and in the Check tab) */
const QZ = { qi:0, answers:null, from:"check", advancing:false };
function checkMini(st) {
  const s = st.check.result.scores, P = PROFILES[s.profile];
  return `<div class="pcard" style="background:${P.bg}">${eyebrow("Your Scroll Check")}<div class="row">${tile(P.ic, "t-white")}<h1>${P.name}</h1></div><p>${P.agent}</p>
    <div class="twin mini"><div><b>${s.pull.toFixed(1)}</b><span>pull of the apps, of 5</span></div><div><b>${s.comp.toFixed(1)}</b><span>comparing, of 5</span></div></div></div>
    <button class="linkbtn" data-act="quiz-start" data-from="${route().view === "setup" ? "setup" : "check"}">Retake the check</button>`;
}
ACTS["quiz-start"] = (el) => { QZ.from = el?.dataset.from || "check"; QZ.answers = { TIME:120, APPS:[] }; QZ.qi = 0; go("quiz"); };
function viewQuiz() {
  if (!QZ.answers) { QZ.answers = { TIME:120, APPS:[] }; QZ.qi = 0; }
  const q = QUESTIONS[QZ.qi], a = QZ.answers;
  const segs = BLOCKS.map(b => { const list = QUESTIONS.filter(x => x.b === b.id), done = list.filter(x => QUESTIONS.indexOf(x) < QZ.qi).length;
    return `<div class="seg"><i style="width:${done / list.length * 100}%"></i></div>`; }).join("");
  let body = "";
  if (q.type === "time") body = `<div class="timeread" id="tread" aria-live="polite">${fmtMin(a.TIME)}<small>a day</small></div>
      <input type="range" id="trange" data-in="trange" min="0" max="600" step="15" value="${a.TIME}" aria-label="Minutes per day on social media" aria-valuetext="${fmtMin(a.TIME)} a day">
      <div class="ends"><span>0</span><span>10 hours</span></div>
      <div class="presets" role="group" aria-label="Quick picks">${[60, 120, 180, 240, 300].map(m => `<button class="pick" data-act="time-preset" data-v="${m}" aria-pressed="${a.TIME === m}">${m / 60} h</button>`).join("")}</div>`;
  else if (q.type === "multi") body = `<div class="chips" role="group" aria-label="Apps">${APPS.map(p => `<button class="pick" data-act="pick-app" data-v="${esc(p)}" aria-pressed="${a.APPS.includes(p)}">${esc(p)}</button>`).join("")}</div>`;
  else if (q.type === "scale11") body = `<div class="scale11" role="group" aria-label="0 to 10">${Array.from({ length:11 }, (_, v) => `<button class="opt" data-act="quiz-opt" data-v="${v}" aria-pressed="${a.LS === v}">${v}</button>`).join("")}</div>
      <div class="ends"><span>0 Not at all satisfied</span><span>10 Completely satisfied</span></div>`;
  else body = `<div class="opts" role="group" aria-label="Answer">${q.opts.map((o, i) => `<button class="opt" data-act="quiz-opt" data-v='${esc(JSON.stringify(o.v))}' aria-pressed="${a[q.id] === o.v}"><span class="k">${i + 1}</span>${esc(o.l)}</button>`).join("")}</div>`;
  const needsNext = q.type === "time" || q.type === "multi";
  return `<section class="quiz">
    <div class="qhead"><div class="qmeta"><span>Question ${QZ.qi + 1} of ${QUESTIONS.length}</span><button class="linkbtn" data-act="quiz-exit">Exit</button></div>
      <div class="segs" aria-hidden="true">${segs}</div>
      <div class="segl" aria-hidden="true">${BLOCKS.map(b => `<span class="${b.id === q.b ? "on" : ""}">${b.label}</span>`).join("")}</div></div>
    <div data-key="q${QZ.qi}" class="qcard ${QZ.dir > 0 ? "in-fwd" : QZ.dir < 0 ? "in-back" : ""}">
      <div class="qtop">${tile(q.ic, q.b === "comp" ? "t-coral" : q.b === "you" ? "t-sun" : "t-sky")}${q.stem ? `<p class="qstem">${esc(q.stem)}</p>` : ""}</div>
      <p class="qtext">${esc(q.text)}</p>${q.hint ? `<p class="qhint">${esc(q.hint)}</p>` : ""}${body}</div>
    <div class="qnav">${btn("Back", "quiz-back", "btn-ghost", QZ.qi === 0 ? "disabled" : "")}${needsNext ? btn(q.type === "multi" && !a.APPS.length ? "None of these" : "Continue", "quiz-next", "btn-primary", 'id="qnext"') : "<span></span>"}</div>
  </section>`;
}
INS.trange = (el) => { QZ.answers.TIME = clamp(+el.value, 0, 600); $("#tread").innerHTML = `${fmtMin(QZ.answers.TIME)}<small>a day</small>`; el.setAttribute("aria-valuetext", `${fmtMin(QZ.answers.TIME)} a day`); $$('[data-act="time-preset"]').forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.v === QZ.answers.TIME))); };
ACTS["time-preset"] = (el) => { QZ.answers.TIME = +el.dataset.v; QZ.dir = 0; refresh(); };
ACTS["pick-app"] = (el) => { const p = el.dataset.v, a = QZ.answers; a.APPS = a.APPS.includes(p) ? a.APPS.filter(x => x !== p) : [...a.APPS, p]; el.setAttribute("aria-pressed", String(a.APPS.includes(p))); $("#qnext").textContent = a.APPS.length ? "Continue" : "None of these"; };
ACTS["quiz-opt"] = (el, e, viaKey) => {
  if (QZ.advancing) return;
  const q = QUESTIONS[QZ.qi]; QZ.answers[q.id] = JSON.parse(el.dataset.v);
  $$('[data-act="quiz-opt"]').forEach(x => x.setAttribute("aria-pressed", String(x === el)));
  QZ.advancing = true;
  setTimeout(() => { QZ.advancing = false; quizNext(); }, viaKey ? 0 : 180);
};
ACTS["quiz-next"] = () => quizNext();
ACTS["quiz-back"] = () => { if (QZ.qi > 0) { QZ.qi--; QZ.dir = -1; render(); } };
ACTS["quiz-exit"] = () => { QZ.dir = 0; go(QZ.from === "setup" ? "setup/3" : "check"); };
function quizNext() {
  if (QZ.qi < QUESTIONS.length - 1) { QZ.qi++; QZ.dir = 1; render(); window.scrollTo({ top:0 }); return; }
  const st = APP.state, a = { ...QZ.answers }, s = score(a);
  const prevLS = st.check.result?.scores?.ls;
  st.check.result = { answers:a, scores:s, date:ymd(now()), example:false, prev:prevLS };
  st.check.plan = recommend(a, s);
  const wk = isoWeek(now());
  if (!st.ls.some(x => x.wk === wk)) st.ls.push({ wk, v:a.LS });
  save(); QZ.answers = null; QZ.dir = 0;
  if (QZ.from === "setup") { preselectMoments(); go("setup/3"); } else go("check/profile");
}
function QUIZKEYS(e) {
  if (route().view !== "quiz" || e.metaKey || e.ctrlKey || e.altKey || !QZ.answers) return false;
  const q = QUESTIONS[QZ.qi];
  if (e.key === "ArrowLeft") { ACTS["quiz-back"](); return true; }
  if (e.key === "Enter" && (q.type === "time" || q.type === "multi") && document.activeElement?.tagName !== "BUTTON") { quizNext(); return true; }
  if (/^[0-9]$/.test(e.key) && q.type !== "time" && q.type !== "multi") {
    const opts = $$('[data-act="quiz-opt"]'), b = q.type === "scale11" ? opts[+e.key] : opts[+e.key - 1];
    if (b) { ACTS["quiz-opt"](b, e, true); return true; }
  }
  return false;
}
