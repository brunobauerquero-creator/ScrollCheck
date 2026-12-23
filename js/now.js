/* Now: your place and the next good thing for this moment, plain-language asking,
   and the scroll catcher that shows up when you open a social app. Doing it happens in js/do.js. */

/* one quiet line about this moment; tapping it tunes the suggestions */
function ctxLine(ctx) {
  const w = ctx.weather, free = ctx.awake ? "Awake for a reason" : ctx.T === "night" ? "Quiet hours" : ctx.cur ? `${esc(ctx.cur.t)} until ${esc(ctx.cur.e)}` : `Free until ${ctx.next && ctx.untilNext < 600 ? esc(ctx.next.s) : fromMin(toMin(APP.state.user.rhythm.sleep) - 30)}`;
  return `<p class="ctxline">${free}<span>${w.temp}°${w.live ? "" : ` <small>(sample)</small>`}</span><span>${ctx.at < ctx.sun.rise ? `Sunrise ${hm(ctx.sun.rise)}` : `Sunset ${hm(ctx.sun.set)}`}</span></p>`;
}

/* one idea on a card. Closed: what it is for, what it is, the best thing about it, and "Do it". Open: everything you get and which goals it serves.
   The buttons stay where they are, so opening a card never moves what the thumb is about to press. */
function ideaCard(c, ctx, o = {}) {
  const tip = mentorTip(c), gains = gainsOf(c, ctx), goals = servesOf(c), open = APP.deckOpen === c.id, H = o.h || "h2", fold = `fold-${hashStr(c.id).toString(36)}`;
  const from = c.tag && c.kind !== "path" ? (c.src?.some(s => ["mail", "maps", "contacts", "events", "tasks", "study", "health"].includes(s)) ? `from ${c.tag}` : c.tag) : "";
  const meta = [["clock", c.kind === "event" ? `at ${c.ev.at}` : fmtMin(c.min)], [CAT_IC[c.cat], CAT_LABEL[c.cat]]];
  const links = [c.kind !== "off" && `<button class="linkbtn" data-act="why" data-v="${esc(c.id)}">Why right now?</button>`, c.place && `<a class="linkbtn" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.place.n + ", " + ctx.city.name)}" target="_blank" rel="noopener">Open in Maps</a>`].filter(Boolean);
  const main = o.main || (c.kind === "event" ? btn(`${icon("calendar-plus", 18)}Add to my day`, "add-event", "btn-primary", `data-v="${esc(c.id)}"`)
    : c.link === "news" ? btn("Read today's five", "nav", "btn-primary", 'data-v="check/news"')
    : c.link === "catcher" ? btn("Set it up", "sheet-catcher", "btn-primary")
    : btn("Do it", "do", "btn-primary", `data-v="${esc(c.id)}"`));
  return `<article class="hero-card idea ${open ? "open" : ""}" data-key="hero:${esc(c.id)}">
    <div class="idea-top" data-act="idea-flip" data-v="${esc(c.id)}">
      <p class="idea-for"><span class="sr">Good for </span>${goals.slice(0, 2).map(g => `<span>${icon(g.ic, 15)}${esc(g.t)}</span>`).join("")}</p>
      <${H} class="hc-title">${esc(c.t)}</${H}>
      <p class="idea-lead">${esc(gains[0])}</p>
      <p class="hc-meta">${meta.map(([i, m]) => `<span>${icon(i, 15)}${esc(m)}</span>`).join("")}</p>
    </div>
    <div class="hc-btns">${main}${btn(`<span>${open ? "Less" : "More"}</span>${icon("chevron-right", 18)}`, "idea-flip", "btn-ghost idea-more", `data-v="${esc(c.id)}" aria-expanded="${open}" aria-controls="${fold}" aria-label="${open ? "Less" : "More"} about: ${esc(c.t)}"`)}</div>
    ${o.links ? `<div class="hc-links center">${o.links}</div>` : ""}
    <div class="idea-fold" id="${fold}" ${open ? "" : "inert"}><div>
      <p class="hc-d">${esc(c.d)}${from ? ` <span class="idea-from">${esc(cap(from))}.</span>` : ""}</p>
      <h3>You also get</h3><ul class="gains">${gains.slice(1).map(g => `<li>${icon("check", 18)}<span>${esc(g)}</span></li>`).join("")}</ul>
      <h3>What it's good for</h3><ul class="goals">${goals.map(g => `<li>${tile(g.ic, "t-sky", "sm")}<span><b>${esc(g.t)}</b>${g.d ? `<span>${esc(g.d)}</span>` : ""}</span></li>`).join("")}</ul>
      ${tip ? `<p class="tipbox">${icon("lightbulb", 16)}<span>${esc(tip)}</span></p>` : ""}
      ${links.length ? `<div class="hc-links">${links.join("")}</div>` : ""}
    </div></div>
  </article>`;
}

/* the deck: four ideas that fit right now, then "nothing at all". It has an end, it does not start over, and it does not reshuffle while you look */
function deckList(ctx) {
  const st = APP.state, day = ymd(now()), key = [APP.mode, day, ctx.T, APP.lastAsk?.text, JSON.stringify(st.ctx), st.log.length, (st.skips[day] || []).length].join("|"), touched = APP.deckI > 0 || APP.deckOpen, old = APP.deck;
  if (old?.key === key && (touched || old.wet === ctx.weather.wet)) { const all = suggest(ctx, 99), keep = old.ids.map(id => all.find(c => c.id === id)); if (keep.every(Boolean)) return keep; }
  const list = suggest(ctx, 4); APP.deck = { key, wet:ctx.weather.wet, ids:list.map(c => c.id) }; APP.deckI = 0; APP.deckOpen = null; APP.deckNew = true; return list;
}
function deckView(cards, ctx) {
  const n = cards.length, i = Math.min(APP.deckI, n - 1);
  return `<section class="deck" data-key="deck" aria-label="Ideas for right now">
    <div class="deck-run">${cards.map(c => ideaCard(c, ctx)).join("")}</div>
    <div class="deck-nav"><button class="iconbtn" data-act="deck-go" data-v="-1" aria-label="Previous idea" ${i ? "" : "disabled"}>${icon("chevron-left")}</button><p class="deck-dots" aria-live="polite"><span class="sr">Idea ${i + 1} of ${n}: ${esc(cards[i].t)}</span>${cards.map((_, j) => `<i class="${j === i ? "on" : ""}"></i>`).join("")}</p><button class="iconbtn" data-act="deck-go" data-v="1" aria-label="Next idea" ${i < n - 1 ? "" : "disabled"}>${icon("chevron-right")}</button></div>
  </section>`;
}
const deckRun = () => $(".deck-run"), deckStep = (r) => r.children.length > 1 ? r.children[1].offsetLeft - r.children[0].offsetLeft : r.clientWidth;
/* swiping is the browser's own scrolling; this only notices where it came to rest */
let deckTimer = 0;
document.addEventListener("scroll", (e) => {
  const r = e.target; if (!r.classList?.contains("deck-run")) return;
  const i = Math.max(0, Math.min(r.children.length - 1, Math.round(r.scrollLeft / deckStep(r) + (r.scrollLeft + r.clientWidth >= r.scrollWidth - 2 ? .5 : 0))));
  clearTimeout(deckTimer); if (i === APP.deckI) return;
  deckTimer = setTimeout(() => { APP.deckI = i; if (APP.deckOpen && APP.list[i]?.id !== APP.deckOpen) APP.deckOpen = null; refresh(); }, 90);
}, { capture:true, passive:true });
ACTS["deck-go"] = (el) => { const r = deckRun(); if (r) r.scrollTo({ left:(APP.deckI + +el.dataset.v) * deckStep(r), behavior:Stage.reduced ? "auto" : "smooth" }); };
ACTS["idea-flip"] = (el) => {
  const id = el.dataset.v, open = APP.deckOpen !== id; APP.deckOpen = open ? id : null; refresh();
  if (open) setTimeout(() => $(".idea.open")?.scrollIntoView({ block:"nearest", inline:"nearest", behavior:Stage.reduced ? "auto" : "smooth" }), Stage.reduced ? 0 : 290);
};
/* choosing a later card means the ones before it didn't fit: they step back for today. Choosing rest says nothing about them */
function passedOver(id) { const st = APP.state, day = ymd(now()), at = APP.deck?.ids.indexOf(id) ?? -1; if (at > 0) { st.skips[day] = [...new Set([...(st.skips[day] || []), ...APP.deck.ids.slice(0, at)])]; Object.keys(st.skips).filter(k => k !== day).forEach(k => delete st.skips[k]); save(); } }
AFTER.now = () => { const r = deckRun(); if (r && (APP.deckNew || $("#main").classList.contains("enter"))) r.scrollLeft = APP.deckI * deckStep(r); APP.deckNew = false; };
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
    APP.ctx = actx; list = deckList(actx);
    reply = agentSays(`${esc(askReply(r, list.length))} <button class="linkbtn" data-act="ask-clear">Clear</button>`);
  } else list = deckList(ctx);
  const cards = list.length ? [...list, offCard(APP.ctx)] : []; APP.list = cards;
  const away = !d && !APP.lastAsk && APP.away >= 10 && st.place.length ? APP.away : 0, night = ctx.T === "night" && !APP.lastAsk, quiet = d || rest || away;
  const hero = d ? doingCard(d) : away ? backCard(away) : (rest && restCard(rest)) || (night ? nightCard(ctx) : cards.length ? deckView(cards, APP.ctx) : `<div class="hero-card"><h2 class="hc-title">Nothing fits this exact moment.</h2><p class="hc-d">Give me a little more time to work with.</p><div class="hc-btns">${btn("Tune it", "sheet-tune", "btn-primary")}</div></div>`);
  return `<section class="now ${quiet ? "resting" : ""} ${night ? "dim" : ""}">
    <div class="hello"><h1>${greet(ctx)}</h1>${ctxLine(ctx)}</div>
    <div class="place-window" data-place data-place-window></div>
    <div class="now-side">${hero}
    ${quiet ? "" : `<div class="shore">
      ${reply}
      <form class="askbar" data-form="ask" role="search"><label class="sr" for="in-ask">Tell me how you feel or how long you have</label>
        <input id="in-ask" name="q" placeholder="Or: how is it right now?" autocomplete="off" maxlength="120">${Voice.button("in-ask", { ask:true })}
        <button type="submit" aria-label="Ask">${icon("send", 20)}</button></form>
      <div class="askchips">${(night ? ["I can't sleep","I feel lonely"] : ["10 minutes","I'm bored","Something social","I'm tired","Get me outside","Help me study"]).map(q => `<button data-act="ask-chip" data-v="${q}">${q}</button>`).join("")}<button data-act="sheet-tune">${icon("sliders-horizontal", 15)}Tune</button></div>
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
  const ideas = catchIdeas(), list = APP.catchList = ideas.length ? [...ideas, offCard(APP.ctx)] : [], c = list[Math.min(C.i, list.length - 1)];
  if (!st.onboard.done) return `<section class="catch still"><div class="place-window" data-place data-place-window></div><article class="hero-card"><h1 class="hc-title">You opened ${esc(appLabel)}, and I got here first.</h1><p class="hc-d">Next time, I'll have something here that is better than the feed. It takes a few minutes to get to know you.</p>${btn("Make it mine", "catch-setup", "btn-primary")}<div class="hc-links center">${anyway}</div></article></section>`;
  const night = ["night", "late"].includes(getContext().T);
  return `<section class="catch still"><p class="catch-hi">You opened ${esc(appLabel)}. ${night ? "It's late. Maybe this first?" : "How about this first?"}</p><div class="place-window" data-place data-place-window></div>
    ${c ? ideaCard(c, APP.ctx, { h:"h1", main:btn(`Yes, ${fmtMin(c.min)}`, "catch-choose", "btn-primary", `data-v="${esc(c.id)}"`), links:`${C.i < list.length - 1 ? `<button class="linkbtn" data-act="catch-other">Something else</button>` : ""}${anyway}` }) : `<article class="hero-card"><h1 class="hc-title">Look up for a minute.</h1><p class="hc-d">What's outside the window?</p><div class="hc-links center">${anyway}</div></article>`}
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
document.addEventListener("mod:done", (e) => { if (e.detail.id !== "feed" || !APP.catch || route().view !== "catch") return; APP.catch.phase = "still"; APP.deckOpen = null; render(true); });
ACTS["catch-other"] = () => { APP.catch.i++; APP.deckOpen = null; refresh(); };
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
