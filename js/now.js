/* Now: your place and the next good thing for this moment, plain-language asking,
   and the scroll catcher that shows up when you open a social app. Doing it happens in js/do.js. */

/* one quiet line about this moment; tapping it tunes the suggestions */
function ctxLine(ctx) {
  const w = ctx.weather, free = ctx.awake ? "Awake for a reason" : ctx.T === "night" ? "Quiet hours" : ctx.cur ? `${esc(ctx.cur.t)} until ${esc(ctx.cur.e)}` : `Free until ${ctx.next && ctx.untilNext < 600 ? esc(ctx.next.s) : fromMin(toMin(APP.state.user.rhythm.sleep) - 30)}`;
  return `<p class="ctxline">${free}<span>${w.temp}°${w.live ? "" : ` <small>(sample)</small>`}</span><span>${ctx.at < ctx.sun.rise ? `Sunrise ${hm(ctx.sun.rise)}` : `Sunset ${hm(ctx.sun.set)}`}</span></p>`;
}

function heroCard(c, ctx, label = "Your next good thing") {
  const tip = mentorTip(c), w = THING[c.cat] || THING.outside;
  const meta = [["clock", c.kind === "event" ? `at ${c.ev.at}` : fmtMin(c.min)], [CAT_IC[c.cat], CAT_LABEL[c.cat]], c.tag && ["info", c.src?.some(s => ["mail", "maps", "contacts", "events", "tasks", "study", "health"].includes(s)) ? `from ${c.tag}` : c.tag]].filter(Boolean);
  const extra = [`<button class="linkbtn" data-act="why" data-v="${esc(c.id)}">Why this?</button>`];
  if (c.place) extra.push(`<a class="linkbtn" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.place.n + ", " + ctx.city.name)}" target="_blank" rel="noopener">Open in Maps</a>`);
  const main = c.kind === "event" ? btn(`${icon("calendar-plus", 18)}Add to my day`, "add-event", "btn-primary", `data-v="${esc(c.id)}"`)
    : c.link === "news" ? btn(`${icon("newspaper", 18)}Read today's five`, "nav", "btn-primary", 'data-v="check/news"')
    : c.link === "catcher" ? btn(`${icon("zap", 18)}Set it up`, "sheet-catcher", "btn-primary")
    : btn("Do it", "do", "btn-primary", `data-v="${esc(c.id)}"`);
  return `<article class="hero-card" data-key="hero:${esc(c.id)}">
    <p class="hc-over">${label}</p>
    <h2 class="hc-title">${esc(c.t)}</h2>
    <p class="hc-d">${esc(c.d)}</p>
    <div class="hc-btns">${main}${btn("Something else", "other", "btn-ghost", `data-v="${esc(c.id)}"`)}</div>
    <p class="hc-meta">${meta.map(([i, m]) => `<span>${icon(i, 15)}${esc(m)}</span>`).join("")}</p>
    ${tip ? `<p class="tipbox">${icon("lightbulb", 16)}<span>${esc(tip)}</span></p>` : ""}
    <div class="hc-links">${extra.join("")}</div>
  </article>`;
}
function mentorTip(c) {
  const u = APP.state.user;
  if (c.src?.includes("mentor") || c.kind === "sleep" || c.kind === "event") return "";
  if (!["learn","create","focus"].includes(c.cat) || (c.kind === "path" && ["body", "endurance"].includes(APP.state.paths.find(p => p.id === c.path)?.arch))) return ""; // study methods belong to study
  const ms = MENTORS.filter(m => u.mentors.includes(m.id));
  if (ms.length) return ms[hashStr(c.id + ymd(now())) % ms.length].tip;
  const cu = u.custom[0];
  if (cu) return `What would ${cu.name} do first?${cu.qualities[0] ? ` Bring a little of their ${cu.qualities[0].toLowerCase()}.` : ""}`;
  return "";
}

function nightCard(ctx) {
  const st = APP.state, tomorrow = new Date(+ctx.at + (ctx.at.getHours() < 12 ? 0 : 864e5)); tomorrow.setHours(...st.user.rhythm.wake.split(":").map(Number), 0, 0);
  const tctx = getContext(tomorrow, { planning:true, minutes:15, where:"home" }), first = suggest(tctx, 1)[0];
  return `<article class="hero-card night" data-key="night">
    <p class="hc-over">It's ${hm(ctx.at)}</p>
    <h2 class="hc-title">Your next good thing is sleep.</h2>
    <p class="hc-d">${first ? `At ${esc(st.user.rhythm.wake)}: ${esc(first.t)}. Until then, nothing needs you.` : "Nothing needs you until tomorrow."} Phone on the charger, outside the bedroom if you can.</p>
    <div class="hc-btns">${btn("Good night", "good-night", "btn-sun")}${btn("I can't sleep", "cant-sleep", "btn-ghost-dark")}</div>
    <div class="hc-links"><button class="linkbtn" data-act="awake">I'm awake for a reason</button></div>
  </article>`;
}

ACTS.awake = () => { APP.state.awake = Date.now() + 5 * 36e5; save(); refresh(); toast("Got it. Ideas for being awake, for the next five hours."); };

/* you are in the middle of something (after a reload, or when you came back early) */
function doingCard(d) {
  const timed = !d.mod || d.mod === "timer", end = new Date(d.start + (d.runs || d.min) * 6e4), over = timed && Date.now() > +end;
  return `<article class="hero-card doing" data-key="doing">
    <p class="hc-over">${over ? "Welcome back" : "You're in the middle of"}</p>
    <h2 class="hc-title">${esc(d.t)}</h2>
    <p class="hc-d">${over ? "Your time is up. Did you do it?" : timed ? `Until ${hm(new Date(+end + (now() - Date.now())))}. I'm quiet until then.` : "Pick it up again, or leave it. Both are fine."}</p>
    <div class="hc-btns">${over ? btn("Yes, set it down", "doing-done", "btn-primary") : btn(timed ? "Back to it" : "Continue", "doing-open", "btn-primary")}${btn(over ? "Not this time" : "Leave it", "doing-stop", "btn-ghost")}</div>
    ${over || !timed ? "" : `<div class="hc-links"><button class="linkbtn" data-act="doing-done">I'm done already</button></div>`}
  </article>`;
}
ACTS["doing-done"] = () => { const d = APP.state.doing; if (!d) return; Player.start(d, { spec:{ mod:"timer", o:{ title:d.t } }, start:d.start, min:d.runs || d.min }).then(() => Player.finish()); };

/* you just did something: no next suggestion. The app rests until you ask or the time has passed */
function restCard(r) {
  const it = APP.state.place.find(p => p.id === r.id); if (!it) return "";
  const p = it && APP.state.paths.find(x => x.cur < x.steps.length && x.steps[x.cur].micro.some(m => m.t === it.t)), n = p ? microDoneCount(p) : 0;
  return `<article class="hero-card rest" data-key="rest">
    <h2 class="hc-title">${r.night ? "Still nothing needs you." : "That's enough for now."}</h2>
    <p class="hc-d">${r.night ? "Phone down, eyes closed. Tomorrow is ready." : r.film ? "That was your film. The next part happens outside." : `You set down ${thingWord(it).a}: ${esc(it.t)}. It grows on its own.`}</p>
    ${n >= 2 ? `<p class="hc-d"><b>${plural(n, "task")} done on "${esc(p.steps[p.cur].t)}".</b> The next step is open when you want it.</p>` : ""}
    <div class="hc-links">${n >= 2 ? `<button class="linkbtn" data-act="open-path" data-v="${esc(p.id)}">Open ${esc(p.label)}</button>` : ""}<button class="linkbtn" data-act="place-open">Look at your place</button><button class="linkbtn" data-act="rest-more">I'd like one more idea</button></div>
  </article>`;
}

/* back after a while: nothing was lost, and time did its work */
function backCard(n) {
  return `<article class="hero-card rest" data-key="back"><h2 class="hc-title">Good to see you.</h2>
    <p class="hc-d">It's been ${n >= 60 ? `${Math.round(n / 30)} months` : n >= 14 ? `${Math.round(n / 7)} weeks` : `${n} days`}. I hope they were good ones. Nothing here went away, and what you planted kept growing.</p>
    <div class="hc-btns one">${btn("What's a good thing now?", "back-on", "btn-primary")}</div><div class="hc-links"><button class="linkbtn" data-act="place-open">Look at your place</button></div></article>`;
}
ACTS["back-on"] = () => { APP.away = 0; refresh(); };

function viewNow() {
  const st = APP.state, ctx = getContext(), d = st.doing, rest = !d && !APP.lastAsk && st.rest && Date.now() < st.rest.until ? st.rest : null;
  APP.ctx = ctx;
  let list, reply = "";
  if (APP.lastAsk) {
    const r = APP.lastAsk.parsed;
    const actx = getContext(now(), { ask:r, minutes:r.minutes ?? undefined, energy:r.energy ?? undefined, where:r.where ?? undefined });
    APP.ctx = actx; list = suggest(actx, 4);
    reply = agentSays(`${esc(askReply(r, list.length))} <button class="linkbtn" data-act="ask-clear">Clear</button>`);
  } else list = suggest(ctx, 5);
  APP.list = list;
  const away = !d && !APP.lastAsk && APP.away >= 10 && st.place.length ? APP.away : 0, night = ctx.T === "night" && !APP.lastAsk, quiet = d || rest || away;
  const hero = d ? doingCard(d) : away ? backCard(away) : (rest && restCard(rest)) || (night ? nightCard(ctx) : list[0] ? heroCard(list[0], APP.ctx) : `<div class="hero-card"><h2 class="hc-title">Nothing fits this exact moment.</h2><p class="hc-d">Give me a little more time to work with.</p><div class="hc-btns">${btn("Tune it", "sheet-tune", "btn-primary")}</div></div>`);
  const alts = quiet || night ? [] : list.slice(1, 4);
  return `<section class="now ${quiet ? "resting" : ""} ${night ? "dim" : ""}">
    <div class="hello"><h1>${greet(ctx)}</h1>${ctxLine(ctx)}</div>
    <div class="place-window" data-place data-place-window></div>
    <div class="now-side">${hero}
    ${quiet ? "" : `<div class="shore">
      ${reply}
      <form class="askbar" data-form="ask" role="search"><label class="sr" for="in-ask">Tell me how you feel or how long you have</label>
        <input id="in-ask" name="q" placeholder="Or tell me how it is right now" autocomplete="off" maxlength="120">
        <button type="submit" aria-label="Ask">${icon("send", 20)}</button></form>
      <div class="askchips">${(night ? ["I can't sleep","I feel lonely"] : ["10 minutes","I'm bored","Something social","I'm tired","Get me outside"]).map(q => `<button data-act="ask-chip" data-v="${q}">${q}</button>`).join("")}<button data-act="sheet-tune">${icon("sliders-horizontal", 15)}Tune</button></div>
      ${alts.length ? `<h2 class="sec">Also fits right now</h2><div class="alts">${alts.map(c => `<button class="alt" data-act="pick-alt" data-v="${esc(c.id)}">${tile(c.ic || CAT_IC[c.cat], CAT_TONE[c.cat], "sm")}<span><b>${esc(c.t)}</b><span>${c.kind === "event" ? `at ${c.ev.at}` : fmtMin(c.min)}${c.tag ? `, ${esc(c.tag)}` : ""}</span></span>${icon("chevron-right", 18)}</button>`).join("")}</div>` : ""}
      ${night ? "" : todayCards(ctx)}
      <p class="shore-end">That's everything. Nothing below here.</p>
    </div>`}</div>
  </section>`;
}
function todayCards() {
  const st = APP.state, out = [], d = now(), sunday = d.getDay() === 0 && d.getHours() >= 15 || d.getDay() === 1 && d.getHours() < 12, news = todaysNews(), seen = new Set(st.check.news?.date === ymd(now()) ? st.check.news.seen : []);
  if (sunday && weekThings().length) out.push(`<button class="weekcard" data-act="week-film"><b>Your week, twenty seconds</b><span>A short film of what you did. Then it ends.</span></button>`);
  if (!news.every(n => seen.has(n.id))) out.push(`<button class="card mini sunny" data-act="nav" data-v="check/news">${tile("newspaper", "t-white")}<span><b>Five good news stories</b><span>True ones, then it ends.</span></span>${icon("chevron-right", 18)}</button>`);
  if (APP.mode === "own" && !st.user.name) out.unshift(`<button class="card mini" data-act="start-setup">${tile("circle-user-round", "t-coral")}<span><b>Let me get to know you</b><span>What you want to learn, your city, your rhythm. Then the ideas fit.</span></span>${icon("chevron-right", 18)}</button>`);
  if (!st.catcherSet) out.push(`<button class="card mini skyc" data-act="sheet-catcher">${tile("zap", "t-white")}<span><b>Catch me before I scroll</b><span>When you open Instagram or TikTok, I show up first. 2 minutes to set up.</span></span>${icon("chevron-right", 18)}</button>`);
  return out.length ? `<div class="minis">${out.join("")}</div>` : "";
}

/* ------------------------------------------------------------ actions on Now */
const findCand = (id) => (APP.list || []).find(c => c.id === id) || (APP.catchList || []).find(c => c.id === id) || (APP.dayList || []).find(c => c.id === id);
ACTS.other = (el) => {
  const st = APP.state, day = ymd(now()), id = el.dataset.v;
  st.skips[day] = [...new Set([...(st.skips[day] || []), id])];
  Object.keys(st.skips).filter(k => k !== day).forEach(k => delete st.skips[k]);
  save(); refresh();
};
ACTS["pick-alt"] = (el) => {
  const c = findCand(el.dataset.v); if (!c) return;
  const st = APP.state, day = ymd(now()), hero = (APP.list || [])[0];
  if (hero && hero.id !== c.id && !st.doing) st.skips[day] = [...new Set([...(st.skips[day] || []), hero.id])];
  // make the chosen one rise to the top by skipping everything above it
  (APP.list || []).slice(0, APP.list.indexOf(c)).forEach(x => { if (x.id !== c.id) st.skips[day] = [...new Set([...(st.skips[day] || []), x.id])]; });
  save(); refresh(); window.scrollTo({ top:0, behavior:"smooth" });
};
ACTS["add-event"] = (el) => {
  const c = findCand(el.dataset.v); if (!c?.ev) return;
  const st = APP.state, ev = c.ev, d = new Date(now()); d.setDate(d.getDate() + (ev.day || 0));
  st.added.push({ date:ymd(d), s:ev.at, e:fromMin(toMin(ev.at) + ev.min), t:ev.t, w:ev.where });
  st.skips[ymd(now())] = [...new Set([...(st.skips[ymd(now())] || []), c.id])];
  save(); refresh(); toast(`Added to your day: ${esc(ev.t)} at ${ev.at}.`);
};
ACTS["ics-one"] = (el) => {
  const c = findCand(el.dataset.v); if (!c) return;
  const start = new Date(now()); start.setSeconds(0, 0);
  if (c.ev) { const [h, m] = c.ev.at.split(":").map(Number); start.setHours(h, m); }
  else start.setMinutes(Math.ceil(start.getMinutes() / 5) * 5);
  downloadICS([{ title:c.t, start, end:new Date(+start + (c.ev ? c.ev.min : c.min) * 6e4), desc:`${c.d}\nFrom ScrollWell: what to do instead of scrolling.` }], "scrollwell-next.ics");
  toast("Calendar file ready. Open it to add this to your calendar.");
};
ACTS.why = (el) => {
  const c = findCand(el.dataset.v); if (!c) return;
  const ex = explain(c, APP.ctx || getContext());
  openSheet(`<h2>Why this, right now</h2>
    <ul class="reasons">${ex.reasons.map(r => `<li>${tile(r.ic, "t-sky", "sm")}<span>${esc(r.t)}</span></li>`).join("")}</ul>
    <details class="card rules" open><summary>What I looked at</summary>
      <ol class="log static">${ex.tools.map(t => `<li>${icon("circle-check", 16)}<code>${esc(t)}</code></li>`).join("")}</ol>
      <p class="small muted">In this prototype the agent is rule-based and most sources are sample data. In the real app these are calls to connectors you approved (MCP), and nothing leaves your phone without asking.</p></details>
    <div class="btn-row two">${btn(`${icon("calendar-plus", 18)}To my calendar`, "ics-one", "btn-ghost", `data-v="${esc(c.id)}"`)}${btn("Got it", "close-sheet", "btn-primary")}</div>`, { label:"Why this suggestion" });
};
ACTS["cant-sleep"] = () => openSheet(`<h2>Can't sleep?</h2><p class="muted">Two quiet things. Both end by themselves.</p>
  <div class="btn-row">${btn("Breathe with the lighthouse, 5 min", "night-lamp", "btn-night")}${btn("Put down what's on your mind", "night-write", "btn-ghost-dark")}</div>
  <p class="small">Or leave the phone: a few pages of a paper book in dim light, a glass of water, back to bed.</p>
  <p class="small">If you have felt low or can't sleep for a while, talk to someone you trust. In an emergency anywhere in the EU, call <b>112</b>. <a href="https://www.mentalhealtheurope.org/library/youth-helplines/" target="_blank" rel="noopener">Helplines by country, for young people</a></p>`, { label:"Can't sleep", cls:"darksheet" });
ACTS["night-lamp"] = () => { closeSheet(); Player.lamp(); };
ACTS["night-write"] = () => { closeSheet(); Player.start({ id:"g_mind", t:"Write down what's on your mind", d:"", cat:"calm", min:5, kind:"act" }); };

/* ask: plain words in, ideas out */
FORMS.ask = (f) => { const q = f.q.value.trim(); if (!q) return; f.reset(); f.q.blur(); APP.lastAsk = { text:q, parsed:parseAsk(q) }; refresh(); };
ACTS["ask-chip"] = (el) => { APP.lastAsk = { text:el.dataset.v, parsed:parseAsk(el.dataset.v) }; refresh(); };
ACTS["ask-clear"] = () => { APP.lastAsk = null; refresh(); };

/* tune: time, energy and place */
ACTS["sheet-tune"] = () => {
  const c = APP.state.ctx;
  openSheet(`<h2>Tune what I suggest</h2><p class="muted small">Leave it on Auto and I'll read your calendar, the time of day and your sleep.</p>
    <p class="lbl">Time I have</p>${seg([["", "Auto"], [5, "5 min"], [15, "15"], [30, "30"], [60, "1 h"], [120, "2 h"]], c.minutes ?? "", "tune-min")}
    <p class="lbl">Energy</p>${seg([["", "Auto"], [1, "Low"], [2, "Okay"], [3, "High"]], c.energy ?? "", "tune-energy")}
    <p class="lbl">Where I am</p>${seg([["", "Auto"], ["home", "Home"], ["any", "Out"], ["commute", "On the way"]], c.where ?? "", "tune-where")}
    ${btn("Show ideas", "close-sheet")}`, { label:"Tune suggestions", name:"tune" });
};
const tuneSet = (k, cast) => (el) => { APP.state.ctx[k] = el.dataset.v === "" ? null : cast(el.dataset.v); save(); $$(`[data-act="${el.dataset.act}"]`).forEach(b => b.setAttribute("aria-pressed", String(b === el))); refresh(); };
ACTS["tune-min"] = tuneSet("minutes", Number); ACTS["tune-energy"] = tuneSet("energy", Number); ACTS["tune-where"] = tuneSet("where", String);

/* ------------------------------------------------------------ the scroll catcher */
function viewCatch(appName) {
  const st = APP.state, raw = (appName || "Instagram").replace(/[^a-z0-9 ]/gi, "").slice(0, 20);
  const appLabel = APPS.find(a => a.toLowerCase() === raw.toLowerCase()) || cap(raw) || "Instagram";
  if (!APP.catch) { const k = ymd(now()); st.catches[k] = (st.catches[k] || 0) + 1; save(); APP.catch = { app:appLabel, first:!st.sawFeed, phase:"pull", i:0 }; st.sawFeed = true; save(); }
  const C = APP.catch, anyway = `<button class="linkbtn catch-any" data-act="catch-skip" data-v="${esc(appLabel)}">Open ${esc(appLabel)} anyway</button>`;
  if (C.phase === "pull") return `<section class="catch pull"><div class="catch-feed" data-mod="feed" data-key="feed" data-opts='${C.first ? '{"sec":3.4}' : '{"sec":1.3,"from":0.35}'}'></div><div class="catch-foot">${anyway}</div></section>`;
  const list = APP.catchList = catchIdeas(), c = list[C.i % Math.max(1, list.length)];
  if (!st.onboard.done) return `<section class="catch still"><div class="place-window" data-place data-place-window></div><article class="hero-card"><h1 class="hc-title">You opened ${esc(appLabel)}, and I got here first.</h1><p class="hc-d">Next time, I'll have something here that is better than the feed. It takes a few minutes to get to know you.</p>${btn("Make it mine", "catch-setup", "btn-primary")}<div class="hc-links center">${anyway}</div></article></section>`;
  const night = ["night", "late"].includes(getContext().T);
  return `<section class="catch still"><p class="catch-hi">You opened ${esc(appLabel)}. ${night ? "It's late. Maybe this first?" : "How about this first?"}</p><div class="place-window" data-place data-place-window></div>
    ${c ? `<article class="hero-card" data-key="catch:${esc(c.id)}"><h1 class="hc-title">${esc(c.t)}</h1><p class="hc-d">${esc(c.d || "")}</p><div class="hc-btns one">${btn(`Yes, ${fmtMin(c.min)}`, "catch-choose", "btn-primary", `data-v="${esc(c.id)}"`)}</div><div class="hc-links center">${list.length > 1 && C.i < list.length - 1 ? `<button class="linkbtn" data-act="catch-other">Something else</button>` : ""}${anyway}</div></article>` : `<article class="hero-card"><h1 class="hc-title">Look up for a minute.</h1><p class="hc-d">What's outside the window?</p><div class="hc-links center">${anyway}</div></article>`}
  </section>`;
}
/* one good choice: short, easy, and closest to why this person opens a feed. Homework comes last. */
function catchIdeas() {
  const ctx = getContext(now(), { minutes:15, energy:1 }), T = ctx.T; APP.ctx = ctx;
  const ease = (c) => (c.min <= 5 ? 26 : c.min <= 10 ? 10 : 0) + (["calm", "move", "social", "create", "outside", "rest"].includes(c.cat) ? 16 : 0) - (c.kind === "path" && ["learn", "focus"].includes(c.cat) ? 14 : 0) - (["practical", "focus"].includes(c.cat) ? 12 : 0) - (c.kind === "plan" || /calendar|\bplan\b|\blog\b|\blist\b|^find|^pack|^track/i.test(c.t) && c.kind === "path" ? 30 : 0);
  if (T === "night") return ACTIVITIES.filter(a => ["g_breathe", "g_mind", "g_water"].includes(a.id)).map(a => ({ ...a, kind:"act", ic:CAT_IC[a.cat] }));
  const seen = new Set();
  return candidates(ctx).map(c => scoreCand(c, ctx)).filter(c => c && c.kind !== "event" && c.kind !== "sleep" && !c.link).map(c => ({ ...c, score:c.score + ease(c) })).sort((a, z) => z.score - a.score).filter(c => !seen.has(c.cat) && seen.add(c.cat)).slice(0, 3);
}
document.addEventListener("mod:done", (e) => { if (e.detail.id !== "feed" || !APP.catch || route().view !== "catch") return; APP.catch.phase = "still"; render(true); });
ACTS["catch-other"] = () => { APP.catch.i++; refresh(); };
ACTS["catch-setup"] = () => { APP.catch = null; go("welcome"); };
ACTS["catch-choose"] = (el) => {
  const c = (APP.catchList || []).find(x => x.id === el.dataset.v); APP.catch = null; if (!c) return go("now");
  history.replaceState(null, "", location.pathname + "#/now"); render(true); Player.start(c);
};
ACTS["catch-skip"] = (el) => {
  openSheet(`<h2>Okay, enjoy.</h2><p class="muted">Switch back to ${esc(el.dataset.v)} whenever you like. This was your choice, and that is the point.</p>${btn("Close", "catch-close", "btn-ghost")}`, { label:"Open anyway" });
};
ACTS["catch-close"] = () => { APP.catch = null; closeSheet(); history.replaceState(null, "", location.pathname + "#/now"); render(true); };
ACTS["catch-demo"] = () => { closeSheet(); APP.catch = null; go("catch/Instagram"); };
ACTS["sheet-catcher"] = () => {
  const url = `${location.origin}${location.pathname}?from=instagram`;
  const os = APP.catchOS ||= /android/i.test(navigator.userAgent) ? "android" : "iphone", STEPS = { iphone:["Open <b>Shortcuts</b>, go to <b>Automation</b> and tap <b>New Automation</b>.", "Choose <b>App</b>, pick Instagram or TikTok, tick <b>Is Opened</b>, and set it to <b>Run Immediately</b>.", "Add the action <b>Open URLs</b> and paste the link below."], android:["Install an automation app such as <b>MacroDroid</b> and add a macro.", "Trigger: <b>App launched</b>, then pick Instagram or TikTok.", "Action: <b>Open website</b>, and paste the link below."] };
  openSheet(`<h2>Catch me before I scroll</h2><p class="muted">When you open Instagram or TikTok, your phone opens this page first, with one better idea. No blocking, no judgement: you can always go on.</p>
    ${seg([["iphone", "iPhone"], ["android", "Android"]], os, "catch-os")}
    <div data-mod="film" data-key="film-${os}" data-opts='{"film":"${os}"}'></div>
    <details class="card rules"><summary>The steps as text</summary><ol class="steps-ol">${STEPS[os].map(s => `<li>${s}</li>`).join("")}</ol></details>
    <label class="lbl" for="in-cl">Your catcher link</label>
    <div class="addrow"><input id="in-cl" class="field" readonly value="${esc(url)}"><button class="btn btn-ink" data-act="copy-catcher" data-v="${esc(url)}">${icon("copy", 18)}Copy</button></div>
    <p class="small muted">Good to know: the phone does this every time the app opens. A native app could let you through for a few minutes after you choose.</p>
    <div class="btn-row">${btn("I've set it up", "catcher-done")}${btn("Try it now", "catch-demo", "btn-ghost")}</div>`, { label:"Scroll catcher setup" });
};
ACTS["catch-os"] = (el) => { APP.catchOS = el.dataset.v; ACTS["sheet-catcher"](); };
ACTS["copy-catcher"] = async (el) => { try { await navigator.clipboard.writeText(el.dataset.v); toast("Link copied."); } catch { $("#in-cl")?.select(); toast("Select the link and copy it."); } };
ACTS["catcher-done"] = () => { APP.state.catcherSet = true; save(); closeSheet(); refresh(); toast("Great. Next time the feed calls, I'll be there first."); };
