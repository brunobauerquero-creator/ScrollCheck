/* Now: the What to Do agent. The next good thing for this moment, a timer when you do it,
   plain-language asking, and the scroll catcher that shows up when you open a social app. */

function ctxChips(ctx) {
  const st = APP.state, chips = [];
  if (ctx.T === "night") chips.push(`${icon("moon", 16)}Past your bedtime`);
  else if (ctx.cur) chips.push(`${icon("calendar-days", 16)}${esc(ctx.cur.t)} until ${ctx.cur.e}`);
  else if (ctx.next && ctx.untilNext < 600) chips.push(`${icon("clock", 16)}Free until ${ctx.next.s}`);
  else chips.push(`${icon("clock", 16)}Free until ${fromMin(toMin(st.user.rhythm.sleep) - 30)}`);
  const w = ctx.weather;
  chips.push(`${icon(w.ic, 16)}${w.temp}°${w.live ? "" : `<small>sample</small>`}`);
  chips.push(ctx.at < ctx.sun.rise ? `${icon("sunrise", 16)}Sunrise ${hm(ctx.sun.rise)}` : `${icon("sunset", 16)}Sunset ${hm(ctx.sun.set)}`);
  return `<div class="ctxrow">${chips.map(c => `<span class="cx">${c}</span>`).join("")}<button class="cx tune" data-act="sheet-tune" aria-label="Tune suggestions">${icon("sliders-horizontal", 16)}Tune</button></div>`;
}

function heroCard(c, ctx, label = "Your next good thing") {
  const tone = CAT_TONE[c.cat] || "t-sky", tip = mentorTip(c);
  const meta = [`${icon("clock", 14)}${c.kind === "event" ? `at ${c.ev.at}` : fmtMin(c.min)}`, `${icon(CAT_IC[c.cat], 14)}${CAT_LABEL[c.cat]}`];
  if (c.where === "out" && c.cat !== "outside") meta.push(`${icon("map-pin", 14)}Outside`);
  const extra = [];
  extra.push(`<button class="linkbtn" data-act="why" data-v="${esc(c.id)}">Why this?</button>`);
  if (c.place) extra.push(`<a class="linkbtn" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.place.n + ", " + ctx.city.name)}" target="_blank" rel="noopener">Open in Maps</a>`);
  if (c.kind !== "sleep") extra.push(`<button class="linkbtn" data-act="ics-one" data-v="${esc(c.id)}">Add to calendar</button>`);
  const main = c.kind === "event" ? btn(`${icon("calendar-plus", 18)}Add to my day`, "add-event", "btn-primary", `data-v="${esc(c.id)}"`)
    : c.link === "news" ? btn(`${icon("newspaper", 18)}Read today's five`, "nav", "btn-primary", 'data-v="check/news"')
    : c.link === "catcher" ? btn(`${icon("zap", 18)}Set it up`, "sheet-catcher", "btn-primary")
    : btn(`${icon("play", 18)}Do it`, "do", "btn-primary", `data-v="${esc(c.id)}"`);
  return `<article class="hero-card" data-cat="${c.cat}">
    <div class="hc-top">${tile(c.ic || CAT_IC[c.cat], tone)}<div><span class="eyebrow">${label}</span>${c.tag ? `<span class="srcchip">${esc(c.tag)}</span>` : ""}</div></div>
    <h2 class="hc-title">${esc(c.t)}</h2>
    <p class="hc-d">${esc(c.d)}</p>
    <div class="hc-meta">${meta.map(m => `<span>${m}</span>`).join("")}</div>
    ${tip ? `<p class="tipbox">${icon("lightbulb", 16)}<span>${esc(tip)}</span></p>` : ""}
    <div class="hc-btns">${main}${btn("Something else", "other", "btn-ghost", `data-v="${esc(c.id)}"`)}</div>
    <div class="hc-links">${extra.join("")}</div>
  </article>`;
}
function mentorTip(c) {
  const u = APP.state.user;
  if (c.src?.includes("mentor") || c.kind === "sleep" || c.kind === "event") return "";
  if (c.kind !== "path" && !["learn","create","focus","move"].includes(c.cat)) return "";
  const ms = MENTORS.filter(m => u.mentors.includes(m.id));
  if (ms.length) return ms[hashStr(c.id + ymd(now())) % ms.length].tip;
  const cu = u.custom[0];
  if (cu) return `What would ${cu.name} do first?${cu.qualities[0] ? ` Bring a little of their ${cu.qualities[0].toLowerCase()}.` : ""}`;
  return "";
}

function nightCard(ctx, list) {
  const st = APP.state, tomorrow = new Date(+ctx.at + 864e5); tomorrow.setHours(...st.user.rhythm.wake.split(":").map(Number), 0, 0);
  const tctx = getContext(tomorrow, { planning:true, minutes:15, where:"home" }), first = suggest(tctx, 1)[0];
  return `<article class="hero-card night">
    <div class="hc-top"><span class="tile t-ink">${icon("moon")}</span><div><span class="eyebrow">It's ${hm(ctx.at)}</span></div></div>
    <h2 class="hc-title">Your next good thing is sleep.</h2>
    <p class="hc-d">Phone on the charger outside the bedroom, lights off. ${first ? `Tomorrow at ${st.user.rhythm.wake}: ${esc(first.t)}.` : ""}</p>
    <div class="hc-btns">${btn(`${icon("moon", 18)}Good night`, "good-night", "btn-sun")}${btn("I can't sleep", "cant-sleep", "btn-ghost-dark")}</div>
  </article>`;
}

function timerCard(d) {
  const el = Math.round(elapsedMs(d) / 1000), total = d.min * 60, left = Math.max(0, total - el), over = el >= total;
  return `<article class="hero-card doing" data-cat="${d.cat}">
    <div class="hc-top">${tile(d.ic || CAT_IC[d.cat], CAT_TONE[d.cat])}<div><span class="eyebrow">${d.paused ? "Paused" : "Doing now"}</span></div></div>
    <h2 class="hc-title">${esc(d.t)}</h2>
    <div class="clock" id="tclock" aria-live="off">${over ? "Time's up" : `${pad2(Math.floor(left / 60))}:${pad2(left % 60)}`}</div>
    <div class="track big"><i id="tbar" style="width:${Math.min(100, el / total * 100)}%"></i></div>
    <p class="hc-d">${over ? "Nice. Keep going if you're in the flow, or wrap up." : "Take your time. I'll stay quiet until you're done."}</p>
    <div class="hc-btns">${btn(`${icon("check", 18)}Done`, "timer-done", "btn-primary")}${btn(d.paused ? `${icon("play", 18)}Resume` : `${icon("pause", 18)}Pause`, "timer-pause", "btn-ghost")}</div>
    <div class="hc-links"><button class="linkbtn" data-act="timer-stop">Stop without logging</button></div>
  </article>`;
}
const elapsedMs = (d) => (d.paused ? d.pausedAt : Date.now()) - d.start - (d.pausedFor || 0);

function viewNow() {
  const st = APP.state, ctx = getContext(), d = st.doing;
  APP.ctx = ctx;
  let list, reply = "";
  if (APP.lastAsk) {
    const r = APP.lastAsk.parsed;
    const actx = getContext(now(), { ask:r, minutes:r.minutes ?? undefined, energy:r.energy ?? undefined, where:r.where ?? undefined });
    APP.ctx = actx; list = suggest(actx, 4);
    reply = agentSays(`${esc(askReply(r, list.length))} <button class="linkbtn" data-act="ask-clear">Clear</button>`);
  } else list = suggest(ctx, 5);
  APP.list = list;
  const hero = d ? timerCard(d) : ctx.T === "night" && !APP.lastAsk ? nightCard(ctx, list) : list[0] ? heroCard(list[0], APP.ctx) : `<div class="card empty">Nothing fits this exact moment. Try "Tune" and give me a little more time.</div>`;
  const alts = (d ? list.slice(0, 3) : list.slice(1, 4)).filter(c => !(d && c.id === d.id));
  const todayLog = st.log.filter(l => l.date === ymd(now()));
  return `<section class="now">
    <div class="hello">${eyebrow(longDate(ctx.at))}<h1>${greet(ctx)}</h1></div>
    ${ctxChips(ctx)}
    ${reply}
    ${hero}
    <form class="askbar" data-form="ask" role="search"><label class="sr" for="in-ask">Tell me how you feel or how long you have</label>
      <input id="in-ask" name="q" placeholder="How do you feel right now?" autocomplete="off" maxlength="120">
      <button type="submit" aria-label="Ask">${icon("send", 20)}</button></form>
    <div class="askchips">${["I have 10 minutes","I'm bored","Something social","I'm tired","Get me outside"].map(q => `<button data-act="ask-chip" data-v="${q}">${q}</button>`).join("")}</div>
    ${alts.length ? `<h2 class="sec">Also fits right now</h2><div class="alts">${alts.map(c => `<button class="alt" data-act="pick-alt" data-v="${esc(c.id)}">${tile(c.ic || CAT_IC[c.cat], CAT_TONE[c.cat], "sm")}<span><b>${esc(c.t)}</b><span>${c.kind === "event" ? `at ${c.ev.at}` : fmtMin(c.min)}${c.tag ? `, ${esc(c.tag)}` : ""}</span></span>${icon("chevron-right", 18)}</button>`).join("")}</div>` : ""}
    ${todayCards(ctx)}
    ${todayLog.length ? `<div class="card"><div class="meter-top"><b>Instead of scrolling today</b><small>${plural(todayLog.length, "thing")}, ${fmtMin(todayLog.reduce((a, l) => a + l.min, 0))}</small></div>
      <ul class="donelist">${todayLog.slice(0, 5).map(l => `<li>${icon("circle-check", 18)}<span>${esc(l.t)}</span><small>${hm(new Date(l.at))}</small></li>`).join("")}</ul></div>` : ""}
  </section>`;
}

function todayCards(ctx) {
  const st = APP.state, out = [];
  const active = st.paths.filter(p => !p.paused);
  if (active.length) out.push(`<button class="card mini" data-act="nav" data-v="paths"><div class="meter-top"><b>Your paths</b>${icon("chevron-right", 18)}</div>
    ${active.slice(0, 3).map(p => `<div class="pmini">${icon(p.ic, 18)}<span>${esc(p.label)}</span><div class="track"><i style="width:${pathPct(p)}%"></i></div></div>`).join("")}</button>`);
  const news = todaysNews(), seen = new Set(st.check.news?.date === ymd(now()) ? st.check.news.seen : []);
  out.push(`<button class="card mini sunny" data-act="nav" data-v="check/news">${tile("newspaper", "t-white")}<span><b>Today's good news</b><span>${news.filter(n => seen.has(n.id)).length} of 5 read. Five true stories, then done.</span></span>${icon("chevron-right", 18)}</button>`);
  if (!st.catcherSet) out.push(`<button class="card mini skyc" data-act="sheet-catcher">${tile("zap", "t-white")}<span><b>Catch me before I scroll</b><span>When you open Instagram or TikTok, I show up first. 2 minutes to set up.</span></span>${icon("chevron-right", 18)}</button>`);
  out.push(`<button class="card mini" data-act="catch-demo">${tile("smartphone", "t-coral")}<span><b>Try it: open Instagram</b><span>See what happens when the scroll catcher kicks in.</span></span>${icon("chevron-right", 18)}</button>`);
  return `<h2 class="sec">Today</h2><div class="minis">${out.join("")}</div>`;
}

/* ------------------------------------------------------------ actions on Now */
const findCand = (id) => (APP.list || []).find(c => c.id === id) || (APP.catchList || []).find(c => c.id === id) || (APP.dayList || []).find(c => c.id === id);
ACTS.do = (el) => {
  const c = findCand(el.dataset.v); if (!c) return;
  APP.state.doing = { id:c.id, t:c.t, d:c.d, cat:c.cat, min:c.min, ic:c.ic, kind:c.kind, path:c.path || null, planId:c.planId || null, golden:!!c.golden, start:Date.now(), paused:false, pausedFor:0 };
  APP.lastAsk = null; save(); go("now"); startTick();
};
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
    ${btn("Got it", "close-sheet", "btn-ghost")}`, { label:"Why this suggestion" });
};
ACTS["good-night"] = () => {
  logDone({ id:"sleep", t:"Went to sleep instead of scrolling", cat:"rest", min:1, kind:"sleep" });
  refresh(); toast("Good night. See you in the morning.");
};
ACTS["cant-sleep"] = () => openSheet(`<h2>Can't sleep?</h2><p class="muted">The feed makes it worse. Try one of these, lights low:</p>
  <ul class="reasons">${[["leaf","Breathe in for four, out for six, for two minutes"],["notebook-pen","Write down what's on your mind, then close the notebook"],["book-open","Read a few pages of a paper book in dim light"],["glass-water","A glass of water, then back to bed"]].map(([i, t]) => `<li>${tile(i, "t-sky", "sm")}<span>${t}</span></li>`).join("")}</ul>
  <p class="small muted">If you have felt low or can't sleep for a while, talk to someone you trust. In an emergency anywhere in the EU, call <b>112</b>.</p>${btn("Okay", "close-sheet", "btn-ghost")}`, { label:"Can't sleep" });

/* timer */
let tick = null;
function startTick() {
  clearInterval(tick);
  tick = setInterval(() => {
    const d = APP.state.doing; if (!d || route().view !== "now" && route().view !== "") { if (!d) clearInterval(tick); return; }
    const el = Math.round(elapsedMs(d) / 1000), total = d.min * 60, left = Math.max(0, total - el);
    const c = $("#tclock"), b = $("#tbar");
    if (c) c.textContent = el >= total ? "Time's up" : `${pad2(Math.floor(left / 60))}:${pad2(left % 60)}`;
    if (b) b.style.width = Math.min(100, el / total * 100) + "%";
  }, 1000);
}
AFTER.now = () => { if (APP.state.doing) startTick(); };
ACTS["timer-pause"] = () => {
  const d = APP.state.doing; if (!d) return;
  if (d.paused) { d.pausedFor += Date.now() - d.pausedAt; d.paused = false; } else { d.paused = true; d.pausedAt = Date.now(); }
  save(); refresh();
};
ACTS["timer-done"] = () => {
  const st = APP.state, d = st.doing; if (!d) return;
  const minutes = Math.max(1, Math.round(elapsedMs(d) / 6e4));
  logDone({ id:d.id, t:d.t, cat:d.cat, min:Math.min(minutes, d.min * 2), kind:d.kind, path:d.path, planId:d.planId, golden:d.golden }, Math.min(minutes, d.min * 2));
  st.doing = null; save(); clearInterval(tick);
  const p = d.path && st.paths.find(x => x.id === d.path);
  refresh();
  if (p && microDoneCount(p) >= 2 && p.cur < p.steps.length) toast(`Nice. That's ${microDoneCount(p)} tasks on "${esc(p.steps[p.cur].t)}". Ready for the next step? Open your ${esc(p.label)} path.`);
  else toast(`Nice one. Logged ${fmtMin(Math.min(minutes, d.min * 2))}: ${esc(d.t)}.`);
};
ACTS["timer-stop"] = () => { APP.state.doing = null; save(); clearInterval(tick); refresh(); };

/* ask: plain words in, ideas out */
FORMS.ask = (f) => { const q = f.q.value.trim(); if (!q) return; APP.lastAsk = { text:q, parsed:parseAsk(q) }; refresh(); };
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
  const st = APP.state, raw = decodeURIComponent(appName || "Instagram").replace(/[^a-z0-9 ]/gi, "").slice(0, 20);
  const appLabel = APPS.find(a => a.toLowerCase() === raw.toLowerCase()) || cap(raw) || "Instagram";
  if (!APP.caught) { APP.caught = true; const k = ymd(now()); st.catches[k] = (st.catches[k] || 0) + 1; save(); }
  const n = st.catches[ymd(now())] || 1;
  let list = [];
  if (st.onboard.done) { const ctx = getContext(now(), { minutes:15 }); APP.ctx = ctx; list = suggest(ctx, 8).filter(c => c.kind !== "event" && c.kind !== "sleep" && !c.link).slice(0, 3); }
  else list = ACTIVITIES.filter(a => !a.m && a.min <= 15 && !a.link).slice(0, 3).map(a => ({ ...a, kind:"act", ic:CAT_IC[a.cat], t:fillT(a.t, { city:"your city" }) }));
  APP.catchList = list;
  return `<section class="catch">
    <div class="catch-top"><span class="catch-mark">${LOGO}</span>${eyebrow("Before you scroll")}</div>
    <h1>You opened ${esc(appLabel)}. What would make the next 15 minutes better?</h1>
    <div class="catch-opts">${list.map(c => `<button class="catch-opt" data-act="catch-choose" data-v="${esc(c.id)}">${tile(c.ic || CAT_IC[c.cat], CAT_TONE[c.cat], "sm")}<span><b>${esc(c.t)}</b><span>${fmtMin(c.min)}${c.tag ? `, ${esc(c.tag)}` : ""}</span></span>${icon("arrow-right", 20)}</button>`).join("")}</div>
    <p class="catch-count">${icon("flag", 16)}Caught ${plural(n, "time")} today. Every catch counts, even when you scroll anyway.</p>
    <div class="catch-bottom">${btn(`Open ${esc(appLabel)} anyway`, "catch-skip", "btn-ghost-dark", `data-v="${esc(appLabel)}"`)}
      <p class="small">No blocking, no judgement. Your choice, every time.</p></div>
  </section>`;
}
ACTS["catch-choose"] = (el) => {
  const c = (APP.catchList || []).find(x => x.id === el.dataset.v); APP.caught = false;
  if (!APP.state.onboard.done || !c) { go(APP.state.onboard.done ? "now" : "welcome"); return; }
  APP.state.doing = { id:c.id, t:c.t, d:c.d, cat:c.cat, min:c.min, ic:c.ic, kind:c.kind, path:c.path || null, planId:c.planId || null, start:Date.now(), paused:false, pausedFor:0 };
  save(); history.replaceState(null, "", location.pathname + "#/now"); render(true); startTick();
};
ACTS["catch-skip"] = (el) => {
  APP.caught = false;
  openSheet(`<h2>Okay, enjoy.</h2><p class="muted">Switch back to ${esc(el.dataset.v)} whenever you like. I'll have something better ready next time.</p>
    <p class="note">${icon("info", 16)} Tip: set a time limit for the app, then this screen shows up when it runs out.</p>${btn("Close", "catch-close", "btn-ghost")}`, { label:"Open anyway" });
};
ACTS["catch-close"] = () => { closeSheet(); history.replaceState(null, "", location.pathname + "#/now"); render(true); };
ACTS["catch-demo"] = () => { closeSheet(); APP.caught = false; go("catch/Instagram"); };
ACTS["sheet-catcher"] = () => {
  const url = `${location.origin}${location.pathname}?from=instagram`;
  openSheet(`<h2>Catch me before I scroll</h2><p class="muted">When you open your most-used app, your phone opens this page first, with three better things for the next 15 minutes. No blocking: you can always continue.</p>
    <div class="card"><b>${icon("smartphone", 18)} iPhone (Shortcuts app)</b><ol class="steps-ol">
      <li>Open <b>Shortcuts</b>, go to <b>Automation</b> and tap <b>New Automation</b>.</li>
      <li>Choose <b>App</b>, pick Instagram (or TikTok), tick <b>Is Opened</b>, and set it to <b>Run Immediately</b>.</li>
      <li>Add the action <b>Open URLs</b> and paste the link below.</li></ol></div>
    <div class="card"><b>${icon("smartphone", 18)} Android</b><ol class="steps-ol">
      <li>Set a time limit in <b>Digital Wellbeing</b> for the app.</li>
      <li>Or use an automation app such as MacroDroid: trigger <b>App launched</b>, action <b>Open website</b> with the link below.</li></ol></div>
    <label class="lbl" for="in-cl">Your catcher link</label>
    <div class="addrow"><input id="in-cl" class="field" readonly value="${esc(url)}"><button class="btn btn-ink" data-act="copy-catcher" data-v="${esc(url)}">${icon("copy", 18)}Copy</button></div>
    <p class="small muted">Prototype note: iOS shows this every time the app opens. The native app would let you through for a few minutes after you choose.</p>
    <div class="btn-row">${btn("I've set it up", "catcher-done")}${btn("Try it now", "catch-demo", "btn-ghost")}</div>`, { label:"Scroll catcher setup" });
};
ACTS["copy-catcher"] = async (el) => { try { await navigator.clipboard.writeText(el.dataset.v); toast("Link copied."); } catch { $("#in-cl")?.select(); toast("Select the link and copy it."); } };
ACTS["catcher-done"] = () => { APP.state.catcherSet = true; save(); closeSheet(); refresh(); toast("Great. Next time the feed calls, I'll be there first."); };
