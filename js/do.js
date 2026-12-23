/* Doing something, from "Do it" to putting the phone away:
   the right player for the activity, then press and hold to set the new thing down in your place, then goodbye. */

const LOOKS = {
  walk:[["Something yellow", "A sound you like", "The oldest thing on the street"], ["A window with a light on", "Someone smiling", "A smell that takes you somewhere"], ["Three different greens", "A door you'd like to open", "The highest thing you can see"], ["A dog with a plan", "Something handmade", "Where the light falls right now"]],
  water:[["How the water moves", "Something floating", "The furthest point you can see"], ["The colour of the water", "A bird with somewhere to be", "The sound under the other sounds"]],
};
const lookFor = (c) => { const l = c.place && ["water", "view"].includes(c.place.k) ? LOOKS.water : LOOKS.walk; return l[hashStr(c.id + ymd(now())) % l.length]; };

/* which player helps with this? Falls back to phone-down mode, which fits everything */
const has = (id) => Stage.ids().includes(id);
function playerFor(c) {
  const t = c.t.toLowerCase(), timer = (x = {}) => ({ mod:"timer", o:{ title:c.t, line:c.d && c.kind !== "path" ? c.d : "", min:Math.max(5, c.min), ...x } });
  const s = skyNow().s, write = (lines, x = {}) => ({ mod:"write", o:{ lines, night:s > 1.03 && s < 1.96, ...x } });
  const byId = {
    g_breathe:() => ({ mod:"breathe", o:{ min:2, night:["late", "night"].includes(getContext().T) } }),
    g_mind:() => write(["What's on your mind? Everything. Nobody reads this."], { letgo:true, big:true }),
    g_aurelius:() => write(["What went well today?", "What would you do differently?", "What are you grateful for?"]),
    g_franklin_am:() => write(["What good will you do today?"]), g_franklin_pm:() => write(["What good did you do today?"]), g_grat:() => write(["One thing from today you're glad about"]),
    g_davinci:() => write(["Something you want to understand", "And another one", "And a strange one"]), g_week:() => write(["The one thing that matters most this week", "A second one", "And something just for you"]),
    g_letter:() => write(["Who would smile if they got a card from you?", "What would you tell them?"], { ph:"Then copy it onto paper" }),
    g_call:() => ({ mod:"call", o:{ way:"call", mood:"missed" } }), g_thanks:() => ({ mod:"call", o:{ way:"message", mood:"thanks" } }), g_plan_we:() => ({ mod:"call", o:{ way:"message", mood:"invite" } }),
    g_stretch:() => has("moves") && ({ mod:"moves", o:{ set:"stretch", min:c.min } }), g_workout:() => has("moves") && ({ mod:"moves", o:{ set:"strong" } }), g_dance:() => has("moves") && ({ mod:"moves", o:{ set:"dance" } }),
    g_sketch:() => has("sketch") && ({ mod:"sketch", o:{ min:c.min } }),
  };
  const hit = byId[c.id]?.(); if (hit) return hit;
  if (c.kind === "revise") { const s = Study.find(c.subj), n = s && Study.next(s); if (n?.kind === "list") return write([`Topics of ${s.name}, one per line`], { big:true, ph:"Open your notes or the reading list" }); if (n) return { mod:"study", o:{ blocks:Study.session(n, c.min) } }; }
  if (c.kind === "lecture") return write([c.t], { big:true, ph:"What was it about? Without looking" });
  if (c.kind === "project") return write([c.t], { ph:"The next small step" });
  if (c.kind === "letter") return timer({ line:"", first:c.d || "", go:"Start", during:"Only this one thing. The rest of the pile can wait." });
  if (c.kind === "mail") { const who = c.t.replace(/^(Call|Send|Reply to)\s+/, "").replace(/\s+back$/, ""); if (/^Call/.test(c.t)) return { mod:"call", o:{ way:"call", mood:"promise", who } }; if (/^Reply/.test(c.t)) return { mod:"call", o:{ way:"message", mood:"reply", who } }; }
  if (c.kind === "friend") return { mod:"call", o:{ way:"message", mood:"missed", who:c.t.replace(/^Message\s+/, "") } };
  if (c.kind === "path") { const p = APP.state.paths.find(x => x.id === c.path), s = p && pathPlayer(c, p, t); if (s) return s; }
  if (c.cat === "outside" || c.where === "out" && c.cat === "move") return timer({ look:c.cat === "outside" ? lookFor(c) : null, go:"Start, then pocket the phone", during:c.cat === "outside" ? "Phone in your pocket. Eyes up." : "Phone away. Enjoy it." });
  return timer({ first:FIRST[c.id] || "" });
}
const FIRST = {
  g_read:"Get the book. Sit where the light is good. Read the first sentence twice.", g_tidy:"Pick one drawer. Take everything out. Only what belongs goes back.", g_cook:"Choose the recipe before you open the fridge. Put everything on the counter first.",
  g_avoid:"Open it. Write down the very next thing it needs, however small. Do only that.", g_dishes:"Hot water, one podcast, start with the glasses.", g_coffee:"Just the cup and the window.", g_nap:"Lie down. Phone across the room. The light here goes down with you.",
};
function pathPlayer(c, p, t) {
  const it = interestById(p.id) || {};
  if (p.arch === "language" && has("cards") && /word|flashcard|ordering|introduce|order your|order |question|say them/.test(t)) return { mod:"cards", o:{ lang:it.x || p.label, deck:/order|coffee/.test(t) ? "food" : /introduce|question/.test(t) ? "meet" : p.cur > 1 ? "day" : "first" } };
  if (p.arch === "travel" && has("cards") && /words|out loud/.test(t)) return null;
  if (p.arch === "instrument" && has("beat") && !/choose|invite|ask|find|watch|record/.test(t)) return { mod:"beat", o:{ inst:p.id, title:c.t, min:c.min } };
  if (has("moves") && /mobility|stretch|roll out/.test(t)) return { mod:"moves", o:{ set:"stretch", min:c.min } };
  if (has("moves") && p.id === "yoga" && /session|practise/.test(t)) return { mod:"moves", o:{ set:"flow", min:c.min } };
  if (has("sketch") && /draw|paint|sketch/.test(`${p.id} ${p.label}`.toLowerCase()) && !/show|ask|find|study|write|choose|tell|plan|note/.test(t)) return { mod:"sketch", o:{ min:c.min } };
  if (/^(message|text) |^invite|^ask (a|one|someone)|^suggest|^send|^tell|^check in/.test(t)) return { mod:"call", o:{ way:"message", mood:/invite|suggest/.test(t) ? "invite" : /thank/.test(t) ? "thanks" : "missed" } };
  if (/^call /.test(t)) return { mod:"call", o:{ way:"call", mood:"missed" } };
  if (/^(write|list|note|name|pick|decide|plan|set |sketch the route|mark|what |give your|estimate|track|log|choose)/.test(t) && c.min <= 20) return { mod:"write", o:{ lines:[c.t], big:true, ph:"Start with the first thing that comes to mind" } };
  return null;
}

const NOWIS = { outside:"That time outside is a tree now.", social:"That conversation is a house now.", create:"What you made is a kite now.", calm:"That quiet moment is a boat now.", rest:"That rest is a sheep now.", practical:"One thing sorted. It's a flower bed now.", learn:"What you learned is a lantern now.",
  focus:"That focus is a stack of stones now.", culture:"That visit is a pavilion now.", move:"That effort is a windmill now.", boat:"Your drawing is a sail now." };

/* ------------------------------------------------------------ the player: a full screen that holds one living part */
const Player = (() => {
  const root = () => $("#player"); let cur = null;
  const open = () => !root().hidden;
  function screen(kind, html) {
    const r = root(); if (r.hidden) { r.hidden = false; document.body.classList.add("playing"); $(".app").inert = true; $("#tabs").inert = true; }
    const s = skyNow().s; r.className = `player pl-${kind}${s > 1.06 && s < 1.94 ? " dark" : ""}`; const old = r.querySelector("[data-pl-host]"); if (old) Stage.unmount(old);
    r.innerHTML = html; Edges.update(); return r.querySelector("[data-pl-host]");
  }
  function close() {
    const r = root(); if (r.hidden) return; Voice.quit(); const h = r.querySelector("[data-pl-host]"); if (h) Stage.unmount(h);
    r.hidden = true; r.replaceChildren(); document.body.classList.remove("playing"); $(".app").inert = false; $("#tabs").inert = false; cur = null; Stage.awake(false);
    Place.api?.breathe(null); Place.api?.clock(null); Place.api?.dim(0); Place.api?.mark(null); document.body.style.removeProperty("--dim"); Edges.update();
  }
  const bar = (c, solid) => `<div class="pl-top"><button class="iconbtn" data-act="pl-stop" aria-label="Stop, nothing is logged">${icon("x")}</button><span class="pl-title">${solid ? esc(c.t) : ""}</span><button class="iconbtn" data-act="pl-sound" aria-pressed="${Stage.Sound.on}" aria-label="Sound">${icon(Stage.Sound.on ? "volume-2" : "volume-x")}</button></div>`;
  /* start doing something */
  async function start(c, was) {
    if (cur) close();
    const spec = was?.spec || playerFor(c), light = spec.mod === "timer", beach = ["moves", "breathe", "study"].includes(spec.mod) && !!Place.api, o = { ...spec.o }; if (["moves", "study"].includes(spec.mod)) o.look = APP.state.user.look;
    cur = { c, spec, at:was?.start || Date.now(), light };
    if (light) { o.sky = "place"; o.offset = now() - Date.now(); if (was?.start) o.start = was.start; if (was?.min) o.min = was.min; Place.show(was?.start ? "low" : "high"); } else if (beach) { Place.hide(); o.place = { things:placeThings().map(({ art, ...t }) => t), sky:skyNow() }; } else if (spec.mod === "breathe") Place.hide(); else { Place.show("peek"); Place.then(a => a?.view("peek", 900)); }
    const host = screen(light ? "light" : `${spec.mod}${beach ? " pl-beach" : spec.mod === "breathe" ? "" : " pl-sheet"}`, `${bar(c, !light)}<div class="pl-host mod-${spec.mod}" data-pl-host></div>${light || ["call", "write", "sketch"].includes(spec.mod) ? "" : `<div class="pl-bottom"><button class="btn btn-quiet" data-act="pl-done">I'm done</button></div>`}`);
    if (!light) { APP.state.doing = slim(c, spec, Date.now()); save(); Stage.awake(true); }
    await Stage.mount(host, spec.mod, o); host.tabIndex = -1; host.focus({ preventScroll:true });
  }
  const slim = (c, spec, start, min) => ({ id:c.id, t:c.t, d:c.d || "", cat:c.cat, min:c.min, ic:c.ic, kind:c.kind, path:c.path || null, planId:c.planId || null, golden:!!c.golden, where:c.where || null, subj:c.subj || null, letter:c.letter || null, project:c.project || null, start, runs:min || null, mod:spec.mod });

  /* the finish: hold, it lands, goodbye */
  function finish(result = {}) {
    if (result.letgo) return released(result);
    const { c, at } = cur, mins = Math.max(1, Math.round((Date.now() - at) / 6e4)), w = result.art ? { a:"a sail" } : THING[c.cat] || THING.outside; Stage.awake(false);
    Place.show("full"); Place.then(a => { a?.clock(null); a?.view("full", 900); });
    const host = screen("finish", `<div class="pl-top"><span></span><button class="linkbtn on-sky" data-act="pl-skip-hold">Skip</button></div><div class="fin-t"><p>${result.tried ? "You tried, and that counts" : "That's done"}</p><h2>${esc(c.t)}</h2></div><div class="pl-host fin-h" data-pl-host></div>`);
    cur.result = result; cur.mins = Math.min(mins, Math.max(c.min * 2, 5));
    Stage.mount(host, "hold", { thing:w.a, label:`Press and hold. It becomes ${w.a}.` });
  }
  /* a worry that was let go leaves nothing behind that looks like it: no hold, no keepsake, only goodbye */
  function released() {
    const l = logDone({ ...cur.c, t:"A quiet moment on paper" }, 5); APP.state.doing = null; APP.state.rest = { until:Date.now() + 45 * 6e4, id:l.id }; save(); Stage.awake(false);
    Place.show("full"); Place.sync(); const host = screen("bye", `<div class="pl-host" data-pl-host></div>`), T = getContext().T; Stage.mount(host, "bye", { line:`You let it go for ${["evening", "late", "night"].includes(T) ? "tonight" : "now"}.`, sub:"It doesn't need you right now.", out:"Now put the phone down." }); back = false;
  }
  function land() {
    if (!cur || cur.landed) return; const { c, result = {}, mins } = cur; cur.landed = true;
    const extra = { ...(result.note ? { note:result.note.slice(0, 1200) } : {}), ...(result.voice?.length ? { voice:result.voice.slice(0, 6) } : {}), ...(result.art ? { art:result.art, kind:"boat" } : {}) };
    if (c.kind === "revise" && result.note) { const s = Study.find(c.subj); if (s && !s.topics.length) result.note.split("\n").map(x => x.trim()).filter(Boolean).slice(0, 80).forEach(t => s.topics.push({ id:Study.uid("t"), t:t.slice(0, 80), lv:null, last:null, n:0 })); }
    const l = logDone(c, mins, extra), it = APP.state.place.at(-1), st = APP.state; st.doing = null; st.rest = { until:Date.now() + 45 * 6e4, id:l.id }; save();
    const h = $("[data-pl-host]", root()); if (h) Stage.unmount(h);
    root().className = "player pl-land"; root().replaceChildren();
    const word = thingWord(it), th = placeThings().at(-1);
    Place.then(a => { if (!a) return bye(it, word); a.plant(th, () => { a.settle(); if (cur) bye(it, word); }, () => { Stage.Sound.land(); Stage.buzz([12, 30, 20]); }); });
  }
  function bye(it, word) {
    const T = getContext().T, out = { early:"Have a good start to the day.", morning:"Have a good morning.", midday:"Enjoy your day.", afternoon:"Enjoy the rest of your afternoon.", evening:"Have a good evening.", late:"Sleep well later.", night:"Sleep well." }[T];
    const host = screen("bye", `<div class="pl-host" data-pl-host></div>`);
    Stage.mount(host, "bye", { line:NOWIS[it.kind || it.cat] || NOWIS.outside, sub:"It stays. You don't have to look after it.", out:`Now put the phone down. ${out}` }); back = false;
  }
  let back = false;
  document.addEventListener("visibilitychange", () => { if (document.hidden) { back = true; return; } if (back && root().classList.contains("pl-bye")) home(); back = false; });
  function home() { close(); history.replaceState(null, "", location.pathname + location.search + "#/now"); render(true); }
  function stop() { APP.state.doing = null; save(); home(); }
  const slept = () => { logDone({ id:"sleep", t:"Went to sleep instead of scrolling", cat:"rest", min:1, kind:"sleep" }); APP.state.rest = { until:Date.now() + 5 * 36e5, id:APP.state.place.at(-1).id, night:true }; save(); };
  function goodNight() {
    slept();
    cur = { c:{ t:"Sleep" } }; Place.show("low"); Place.sync();
    const host = screen("bye", `<div class="pl-host" data-pl-host></div>`); Stage.mount(host, "bye", { line:`Good night${firstName() ? `, ${firstName()}` : ""}.`, sub:"Tomorrow is ready. You don't have to be.", out:"Phone out of reach, eyes closed.", quick:true, stay:"Not yet" });
  }
  /* a sleepless night: your own lighthouse breathes with you, and the screen goes dark on its own */
  async function lamp() {
    if (cur) close(); cur = { c:{ t:"Sleep" }, light:true }; Place.show("light"); Place.then(a => a?.view("light", 1600));
    const host = screen("lamp", `<div class="pl-top"><button class="iconbtn" data-act="pl-stop" aria-label="Close">${icon("x")}</button><span></span></div><div class="pl-host" data-pl-host></div>`), a = await Stage.mount(host, "lamp", Place.api ? { sky:"place" } : {});
    Place.then(p => p && a && p.breathe(() => a.phase()));
  }
  /* the week as a short film, from Sunday afternoon on */
  function week() {
    const list = weekThings(); if (!list.length) return; if (cur) close(); cur = { c:{ t:"Your week" }, film:true }; Place.hide();
    const host = screen("week", `<div class="pl-top"><button class="iconbtn" data-act="pl-stop" aria-label="Close">${icon("x")}</button><span></span><button class="iconbtn" data-act="pl-sound" aria-pressed="${Stage.Sound.on}" aria-label="Sound">${icon(Stage.Sound.on ? "volume-2" : "volume-x")}</button></div><div class="pl-host" data-pl-host></div>`);
    Stage.mount(host, "week", { title:[0, 1].includes(now().getDay()) ? "Your week" : "The last seven days", whole:[0, 1].includes(now().getDay()), month:now().getMonth(), things:placeThings(), items:list });
  }
  document.addEventListener("mod:clock", (e) => { if (!cur?.light || !e.detail.running) return; const real = skyNow().s, night = real > 1.1 && real < 1.9; Place.then(a => a?.clock(night ? 1.25 + e.detail.p * .5 : e.detail.p < .85 ? .955 + e.detail.p / .85 * .05 : 1.005 + (e.detail.p - .85) / .15 * .125)); });
  document.addEventListener("mod:begin", (e) => { if (!cur) return; cur.at = e.detail.start; APP.state.doing = slim(cur.c, cur.spec, e.detail.start, e.detail.min); save(); Place.api?.view("low", 1400); });
  document.addEventListener("mod:dim", (e) => { document.body.style.setProperty("--dim", e.detail.d.toFixed(3)); Place.api?.dim(e.detail.d); });
  document.addEventListener("mod:done", (e) => {
    if (!cur || !root().contains(e.target)) return; const { id, result } = e.detail;
    if (id === "hold") return land(); if (id === "bye") return home(); if (id === "lamp") { slept(); return; } if (id === "week") { Place.show("full"); const h = screen("bye", `<div class="pl-host" data-pl-host></div>`); Stage.mount(h, "bye", { line:"See you out there.", sub:"", out:"Now put the phone down.", quick:true }); APP.state.rest = { until:Date.now() + 30 * 6e4, id:APP.state.place.at(-1).id, film:true }; save(); back = false; return; }
    if (id === "timer") { if (result?.early) return finish(); root().insertAdjacentHTML("beforeend", `<div class="pl-bottom">${btn("I did it", "pl-done", "btn-primary")}</div>`); return; }
    finish(result || {});
  });
  document.addEventListener("mod:sound", () => { const b = $("[data-act=pl-sound]", root()); if (b) { b.setAttribute("aria-pressed", "true"); b.innerHTML = icon("volume-2"); } });
  document.addEventListener("mod:failed", (e) => { if (cur && root().contains(e.target)) { toast("That didn't load. You can still do it, and I'll keep the time."); const c = cur.c; cur = null; start(c, { spec:{ mod:"timer", o:{ title:c.t, min:Math.max(5, c.min) } } }); } });
  return { week, lamp, start, finish, land, close, stop, home, goodNight, open, get cur() { return cur; } };
})();
ACTS["pl-stop"] = () => Player.stop();
ACTS["pl-done"] = () => Player.finish(Stage.api($("[data-pl-host]", $("#player")))?.result?.() || {});
ACTS["pl-skip-hold"] = () => Player.land();
ACTS["pl-sound"] = (el) => { const on = Stage.Sound.set(!Stage.Sound.on); el.setAttribute("aria-pressed", String(on)); el.innerHTML = icon(on ? "volume-2" : "volume-x"); if (on) Stage.Sound.soft(); };
ACTS.do = (el) => { const c = findCand(el.dataset.v); if (!c) return; passedOver(c.id); APP.lastAsk = null; closeSheet(); if (route().view !== "now") history.replaceState(null, "", location.pathname + "#/now"); render(true); Player.start(c); };
ACTS["doing-open"] = () => { const d = APP.state.doing; if (d) Player.start(d, !d.mod || d.mod === "timer" ? { spec:{ mod:"timer", o:{ title:d.t, min:d.min } }, start:d.start, min:d.runs || d.min } : {}); };
ACTS["doing-stop"] = () => { APP.state.doing = null; save(); refresh(); };
ACTS["rest-more"] = () => { APP.state.rest = null; save(); refresh(); };
/* what this week put on the island: seven days back, newest last */
function weekThings() { const from = daysAgo(6); from.setHours(0, 0, 0, 0); return APP.state.place.filter(p => new Date(p.at) >= from && p.t !== "Went to sleep instead of scrolling").map(p => ({ id:p.id, cat:p.cat, t:p.t, days:Math.round(daysSince(p.at) * 2) / 2, day:DAYS[new Date(p.at).getDay()], ...(p.kind ? { kind:p.kind } : {}), ...(p.art ? { art:p.art } : {}) })); }
ACTS["week-film"] = () => Player.week();
ACTS["good-night"] = () => Player.goodNight();
