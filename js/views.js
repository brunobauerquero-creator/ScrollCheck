/* Paths, Day, Check (profile, 4-week plan, good news) and You (progress, connections, data, demo tools). */

/* ------------------------------------------------------------ PATHS */
function viewPaths() {
  const st = APP.state, u = st.user, act = st.paths.filter(p => !p.paused), paused = st.paths.filter(p => p.paused);
  const plan = st.check.plan, fut = u.future.y5 || u.future.y10 || u.future.y20;
  return `<section class="paths">
    <div class="hello"><h1>Who you're becoming</h1></div>
    <button class="futurecard" data-act="${fut ? "nav" : "edit-setup"}" data-v="${fut ? "future" : 4}"><img src="img/future.webp" alt="" width="700" height="420"><span><b>${fut ? "Walk into your future" : "Picture your future"}</b><span>${fut ? "From today's small step to twenty years from now" : "Where would you like to be in 5, 10 and 20 years?"}</span></span></button>
    ${fut ? `<dl class="futwords">${[["In 5 years", u.future.y5], ["In 10", u.future.y10], ["In 20", u.future.y20]].filter(x => x[1]).map(([k, t]) => `<div><dt>${k}</dt><dd>${esc(t)}</dd></div>`).join("")}</dl>` : ""}
    ${deskCards()}
    <h2 class="sec">Your paths</h2>
    ${act.map(p => pathCard(p)).join("")}
    ${btn(`${icon("plus", 18)}Add a path`, "sheet-addpath", "btn-ghost")}
    ${plan ? `<button class="card mini" data-act="nav" data-v="check/plan">${tile("heart-pulse", "t-coral")}<span><b>Scroll less, four weeks</b><span>${esc(WEEKS[planWeek()].name)} this week</span></span>${icon("chevron-right", 18)}</button>` : ""}
    ${paused.length ? `<h2 class="sec">Resting</h2>${paused.map(p => `<button class="card mini" data-act="open-path" data-v="${esc(p.id)}">${tile(p.ic, "t-white")}<span><b>${esc(p.label)}</b><span>Waits at "${esc(p.steps[Math.min(p.cur, p.steps.length - 1)].t)}"</span></span>${icon("chevron-right", 18)}</button>`).join("")}` : ""}
  </section>`;
}
/* four rooms behind the paths, each with one line about how it stands */
function deskCards() {
  const b = Study.best(), n = Post.due().length, all = Post.open().length, m = Goals.road().find(g => g.rest > 0), k = APP.state.place.length, card = (v, ic, tone, t, d) => `<button class="room" data-act="nav" data-v="${v}">${tile(ic, tone)}<b>${t}</b><span>${d}</span></button>`;
  return `<div class="rooms">${card("study", "graduation-cap", "t-sky", "Study", b ? `Next: ${esc(b.topic?.t || b.s.name)}` : Study.subjects().length ? "Nothing due today" : "Exams, topics, a calm screen")}${card("post", "mail", "t-sun", "Post office", n ? `${plural(n, "letter")}, time to begin` : all ? `${all} waiting, no hurry` : "Doctor, car, deadlines")}${card("money", "piggy-bank", "t-coral", "Money road", m ? `${esc(m.t)}${m.at ? `, ${monthsWord(m.months)}` : ""}` : "When is it enough?")}${card("journey", "route", "t-white", "Your journey", k ? `${plural(k, "good thing")} so far` : "Behind you and ahead")}</div>`;
}
/* where someone stands on a path, in steps, with the small tasks as parts of a step */
const climbAt = (p) => Math.round((p.cur + (p.cur < p.steps.length ? microDoneCount(p) / (p.steps[p.cur].micro.length + 1) : 0)) * 100) / 100;
/* what small steps lead to: when the top would be reached at a pace someone picks. Only a look ahead, nothing is planned or counted */
function paceLine(p) {
  const left = p.steps.slice(p.cur).reduce((a, s) => a + s.micro.length, 0) - microDoneCount(p), every = APP.pace || 3, d = new Date(now()); d.setDate(d.getDate() + Math.max(1, Math.round(left * every)));
  return `<div class="pace"><p><b>${plural(left, "small task")}</b> to the top. One of them</p>${seg([[1, "every day"], [3, "twice a week"], [7, "once a week"]], every, "pace")}<p>and you stand up there around <b>${d.getDate()} ${MONTHS[d.getMonth()]}${d.getFullYear() !== now().getFullYear() ? ` ${d.getFullYear()}` : ""}</b>.</p></div>`;
}
ACTS.pace = (el) => { APP.pace = +el.dataset.v; refresh(); };
AFTER.path = () => { const p = APP.state.paths.find(x => x.id === route().params[0]); if (p) (APP.climbed ||= {})[p.id] = climbAt(p); };
/* the path as a path: stones you stepped on, the one you stand on, and the way ahead */
function trail(p) {
  const n = p.steps.length, X = (i) => 20 + i * (320 / Math.max(1, n - 1)), Y = (i) => 40 + Math.sin(i * 1.7 + hashStr(p.id) % 6) * 13, pts = Array.from({ length:n }, (_, i) => [X(i), Y(i)]);
  const line = (a, z) => { let d = `M${pts[a][0].toFixed(1)} ${pts[a][1].toFixed(1)}`; for (let i = a; i < z; i++) { const [x, y] = pts[i], [q, w] = pts[i + 1], m = (x + q) / 2; d += ` C${m.toFixed(1)} ${y.toFixed(1)} ${m.toFixed(1)} ${w.toFixed(1)} ${q.toFixed(1)} ${w.toFixed(1)}`; } return d; };
  const c = Math.min(p.cur, n - 1), done = p.cur >= n;
  return `<svg class="trail" viewBox="0 0 360 78" role="img" aria-label="${done ? "You walked the whole path" : `You are at step ${p.cur + 1} of ${n}`}"><path class="tr-ahead" d="${line(0, n - 1)}"/>${c > 0 || done ? `<path class="tr-done" d="${line(0, done ? n - 1 : c)}"/>` : ""}
    ${pts.map(([x, y], i) => i < p.cur ? `<circle class="tr-s d" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="8"/>` : i === p.cur ? `<circle class="tr-ring" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="16"/><circle class="tr-s n" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="10"/>` : `<circle class="tr-s" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6"/>`).join("")}
    <g transform="translate(${pts[n - 1][0].toFixed(1)} ${(pts[n - 1][1] - 8).toFixed(1)})"><path d="M0 0 V-26" stroke="#1F2A44" stroke-width="3" stroke-linecap="round"/><path d="M1 -26 L18 -20 L1 -14Z" fill="#FF6F59"/></g></svg>`;
}
function pathCard(p) {
  const m = todayMicro(p), done = p.cur >= p.steps.length, doneToday = m && p.log[m.id] === ymd(now());
  return `<article class="card pathcard">
    <button class="pc-head" data-act="open-path" data-v="${esc(p.id)}"><span><b>${esc(p.label)}</b><span>${esc(p.goal)}</span></span>${icon("chevron-right", 20)}</button>
    ${trail(p)}
    <p class="pc-now">${done ? "You walked the whole path." : `You're at <b>${esc(p.steps[p.cur].t)}</b>`}</p>
    ${!done && m ? `<div class="today"><span>${doneToday ? "Done today: " : ""}${esc(m.t)}<small>${fmtMin(m.min)}</small></span>${doneToday ? icon("circle-check", 22) : `<button class="btn btn-sm" data-act="micro-do" data-p="${esc(p.id)}" data-v="${esc(m.id)}">Do it</button>`}</div>` : ""}
  </article>`;
}
/* the picture of 5, 10 and 20 years as a walk */
function viewFuture() {
  const st = APP.state, f = st.user.future, p = st.paths.find(x => !x.paused && x.cur < x.steps.length), m = p && todayMicro(p);
  const stops = [{ k:"Today", t:m ? m.t : "One small good thing", s:m ? `${fmtMin(m.min)}. You are here.` : "You are here." }, ...[["In 5 years", f.y5], ["In 10 years", f.y10], ["In 20 years", f.y20]].filter(x => x[1]).map(([k, t]) => ({ k, t }))];
  const end = { t:m ? `It's a long way, and today's part is ${fmtMin(m.min)}.` : "It's a long way, and today's part is small.", html:`<div class="btn-row">${m ? btn("Do today's step", "micro-do", "btn-primary", `data-p="${esc(p.id)}" data-v="${esc(m.id)}"`) : btn("What to do now", "nav", "btn-primary", 'data-v="now"')}${btn("Change the picture", "edit-setup", "btn-quiet", 'data-v="4"')}</div>` };
  return `<section class="futurev"><button class="iconbtn fw-x" data-act="nav" data-v="paths" aria-label="Back to your paths">${icon("chevron-left")}</button><div data-mod="future" data-key="future" data-opts="${esc(JSON.stringify({ month:now().getMonth(), stops, between:p ? p.steps.slice(p.cur + 1, p.cur + 4).map(q => q.t) : [], end }))}"><div class="fw-text"><section><div class="fw-card"><p class="fw-k">Today</p><h2>${esc(stops[0].t)}</h2><p>${esc(stops[0].s)}</p></div></section></div></div></section>`; // the first words are there at once, the landscape follows when it has loaded
}
function viewPath(id) {
  const st = APP.state, p = st.paths.find(x => x.id === id);
  if (!p) return viewPaths();
  const done = p.cur >= p.steps.length, cur = p.steps[Math.min(p.cur, p.steps.length - 1)], md = microDoneCount(p);
  const ms = MENTORS.filter(m => st.user.mentors.includes(m.id));
  const it = interestById(p.id);
  return `<section class="pathv">
    <button class="backlink" data-act="nav" data-v="paths">${icon("chevron-left", 18)}All paths</button>
    <div class="row">${tile(p.ic, "t-sky", "lg")}<div><h1>${esc(p.label)}</h1><p class="muted">${esc(p.goal)}</p></div></div>
    ${st.user.future.y5 && FUTURE_ARCH.includes(p.arch) ? `<p class="note">${icon("compass", 16)} Part of your 5-year picture: ${esc(st.user.future.y5)}</p>` : ""}
    <div class="climbv" role="img" aria-label="${done ? "You are at the top" : `You are at part ${p.cur + 1} of ${p.steps.length}`}"><div data-mod="climb" data-key="climb:${esc(p.id)}" data-opts="${esc(JSON.stringify({ kind:"mountain", n:p.steps.length, at:climbAt(p), from:APP.climbed?.[p.id] ?? climbAt(p), look:st.user.look }))}"></div></div>
    ${done ? "" : paceLine(p)}
    ${Goals.isTrip(p) ? tripCard(p) : ""}
    ${done ? `<div class="card done-card">${tile("trophy", "t-sun", "lg")}<h2>You walked the whole path.</h2><p class="muted">Pick a new goal, or go deeper on this one.</p>${btn("Add a new path", "sheet-addpath")}</div>` : `
    <div class="card stepnow">
      ${eyebrow("This step")}<h2>${esc(cur.t)}</h2><p class="muted">${esc(cur.d)}</p>
      <ul class="micros">${cur.micro.map(m => { const d = !!p.log[m.id]; return `<li class="${d ? "done" : ""}">
        <button class="tick" data-act="micro-tick" data-p="${esc(p.id)}" data-v="${esc(m.id)}" aria-pressed="${d}" aria-label="Mark ${esc(m.t)} as done">${icon("check", 18)}</button>
        <span><b>${esc(m.t)}</b><small>${fmtMin(m.min)}${m.where === "out" ? ", outside" : ""}</small></span>
        ${d ? "" : `<button class="btn btn-sm" data-act="micro-do" data-p="${esc(p.id)}" data-v="${esc(m.id)}">Start</button>`}</li>`; }).join("")}</ul>
      ${md >= 1 ? btn(`${icon("arrow-right", 18)}${p.cur + 1 < p.steps.length ? "On to the next step" : "Finish the path"}`, "step-done", "btn-primary", `data-v="${esc(p.id)}"`) : `<p class="small muted">Do one task above, and the next step opens when you're ready.</p>`}
    </div>`}
    ${ms.length || st.user.custom.length ? `<div class="card tips">${eyebrow("Borrowed methods")}${ms.slice(0, 3).map(m => `<p>${icon("lightbulb", 16)}<span>${esc(m.tip)}</span></p>`).join("")}${st.user.custom.slice(0, 2).map(c => `<p>${icon("hand-heart", 16)}<span>What would ${esc(c.name)} do first?${c.qualities[0] ? ` Bring their ${esc(c.qualities[0].toLowerCase())}.` : ""}</span></p>`).join("")}</div>` : ""}
    <h2 class="sec">The whole path</h2>
    <ol class="stepper">${p.steps.map((s, i) => `<li class="${i < p.cur ? "done" : i === p.cur ? "now" : "later"}"><i>${i < p.cur ? icon("check", 14) : i === p.cur ? i + 1 : icon("lock", 13)}</i><span><b>${esc(s.t)}</b><small>${esc(s.d)}</small></span></li>`).join("")}</ol>
    <div class="btn-row two">${btn(p.paused ? "Resume path" : "Pause path", "path-pause", "btn-ghost", `data-v="${esc(p.id)}"`)}${btn("Remove", "path-remove", "btn-quiet", `data-v="${esc(p.id)}"`)}</div>
    ${it?.custom ? `<p class="small muted center">Built from your own words with the "${ARCHETYPE_WORD[p.arch]}" template. The real agent would research this goal for you.</p>` : ""}
  </section>`;
}
ACTS["open-path"] = (el) => go(`path/${encodeURIComponent(el.dataset.v)}`);
ACTS["micro-do"] = (el) => {
  const p = APP.state.paths.find(x => x.id === el.dataset.p), m = p?.steps[p.cur]?.micro.find(x => x.id === el.dataset.v); if (!m) return;
  history.replaceState(null, "", location.pathname + "#/now"); render(true);
  Player.start({ id:m.id, t:m.t, d:"", cat:p.cat, min:m.min, ic:p.ic, where:m.where, kind:"path", path:p.id });
};
ACTS["micro-tick"] = (el) => {
  const st = APP.state, p = st.paths.find(x => x.id === el.dataset.p), m = p?.steps[p.cur]?.micro.find(x => x.id === el.dataset.v); if (!m) return;
  if (p.log[m.id]) { delete p.log[m.id]; unlogToday(m.id); save(); refresh(); return; }
  logDone({ id:m.id, t:m.t, cat:p.cat, min:m.min, kind:"path", path:p.id });
  refresh(); $(`[data-act="micro-tick"][data-v="${CSS.escape(m.id)}"]`)?.classList.add("pop");
};
ACTS["step-done"] = (el) => {
  const p = APP.state.paths.find(x => x.id === el.dataset.v); if (!p) return;
  p.cur = Math.min(p.cur + 1, p.steps.length); save(); refresh(); window.scrollTo({ top:0, behavior:"smooth" });
  toast(p.cur >= p.steps.length ? `Path complete: ${esc(p.label)}.` : `Step ${p.cur + 1} is open: ${esc(p.steps[p.cur].t)}.`);
};
ACTS["path-pause"] = (el) => { const p = APP.state.paths.find(x => x.id === el.dataset.v); p.paused = p.paused ? false : "user"; save(); refresh(); };
ACTS["path-remove"] = (el) => {
  const st = APP.state, i = st.paths.findIndex(x => x.id === el.dataset.v), p = st.paths[i], u = st.user;
  const wasI = u.interests.slice(), wasC = u.customInterests.slice();
  st.paths.splice(i, 1); u.interests = u.interests.filter(x => x !== p.id); u.customInterests = u.customInterests.filter(c => c.id !== p.id);
  save(); go("paths");
  toast(`Removed ${esc(p.label)}.`, () => { st.paths.splice(i, 0, p); u.interests = wasI; u.customInterests = wasC; });
};
ACTS["edit-setup"] = (el) => { APP.editing = true; APP.editReturn = route().view === "path" ? "paths" : (route().view || "you"); go(`setup/${el.dataset.v}`); };
ACTS["sheet-addpath"] = () => {
  const taken = new Set(APP.state.paths.map(p => p.id));
  openSheet(`<h2>Add a path</h2><p class="muted small">Pick one, or type any goal in your own words.</p>
    <form class="addrow" data-form="addpath-custom"><label class="sr" for="in-ap">Your own goal</label><div class="say"><input id="in-ap" class="field" name="g" placeholder="e.g. learn to make pasta, run 10 km" maxlength="60" autocomplete="off" autofocus>${Voice.button("in-ap")}</div><button class="btn btn-ink" type="submit">${icon("plus", 18)}Add</button></form>
    ${ICATS.map(c => `<p class="lbl">${icon(c.ic, 16)} ${c.label}</p><div class="chips">${INTERESTS.filter(i => i.cat === c.id && !taken.has(i.id)).map(i => `<button class="pick" data-act="addpath" data-v="${i.id}">${icon(i.ic, 16)}${esc(i.label)}</button>`).join("")}</div>`).join("")}`, { label:"Add a path", cls:"tall" });
};
function addPathFrom(it) {
  const st = APP.state, u = st.user;
  if (st.paths.some(p => p.id === it.id)) { closeSheet(); return go(`path/${it.id}`); }
  if (it.custom) u.customInterests.push(it); else u.interests.push(it.id);
  st.paths.push(makePath(it, u)); save(); closeSheet(); go(`path/${encodeURIComponent(it.id)}`);
  toast(`New path: ${esc(it.label)}. First step: ${esc(st.paths.at(-1).steps[0].t)}.`);
}
ACTS.addpath = (el) => addPathFrom(interestById(el.dataset.v));
FORMS["addpath-custom"] = (f) => { const v = f.g.value.trim(); if (v.length < 2) return; const known = INTERESTS.find(i => i.label.toLowerCase() === v.toLowerCase()); addPathFrom(known || customInterest(v)); };

/* ------------------------------------------------------------ DAY */
function viewDay(which) {
  const st = APP.state, base = now(), date = new Date(base); if (which === "tomorrow") date.setDate(date.getDate() + 1);
  const blocks = dayPlan(date), cal = isOn("ics") ? "your calendar file" : isOn("gcal") ? "Google Calendar" : isOn("outlook") ? "Outlook" : null;
  APP.dayList = blocks.filter(b => b.c).map(b => b.c);
  APP.dayBlocks = { date:ymd(date), blocks };
  const mNow = base.getHours() * 60 + base.getMinutes(), today = which === "today", past = (b) => today && b.m + b.len <= mNow, isNow = (b) => today && b.m <= mNow && mNow < b.m + b.len;
  const row = (b) => {
    const tag = b.kind === "cal" ? (b.src === "ics" ? "Calendar file" : b.src === "added" ? "Added" : "Calendar") : b.kind === "sug" ? "Idea" : b.kind === "wind" ? "Evening" : "Free";
    return `<li class="tl ${b.kind} ${isNow(b) ? "isnow" : ""}" data-key="${b.m}:${b.kind}"><span class="tl-t">${b.s}</span><span class="tl-dot"></span>
      <div class="tl-c"><span class="tl-k">${isNow(b) ? (b.kind === "sug" ? "Right now" : "Now") : tag}</span><b>${esc(b.t)}</b>${b.d ? `<span>${esc(b.d)}</span>` : ""}
      ${b.kind === "sug" && b.c && !past(b) ? `<div class="tl-a">${today && (isNow(b) || b.m - mNow < 90) ? `<button class="linkbtn" data-act="do" data-v="${esc(b.c.id)}">Do it now</button>` : ""}<button class="linkbtn" data-act="day-ics" data-v="${esc(b.c.id)}">Add to calendar</button></div>` : ""}</div></li>`;
  };
  // if nothing is planned for this moment, the moment itself comes first, with the same idea Now has
  if (today && !blocks.some(isNow)) {
    const ctx = getContext(), c = suggest(ctx, 1)[0], next = blocks.find(b => b.m > mNow), till = next ? next.m : mNow + 60;
    if (c) { APP.dayList.push(c); const twin = blocks.findIndex(b => b.c?.id === c.id && b.m > mNow); if (twin >= 0) blocks.splice(twin, 1); blocks.push({ m:mNow, len:till - mNow, t:c.t, d:`Free until ${fromMin(till)}. ${c.d}`, kind:"sug", c, s:fromMin(mNow), e:fromMin(till) }); blocks.sort((a, b) => a.m - b.m); }
  }
  const gone = blocks.filter(past), rest = blocks.filter(b => !past(b));
  return `<section class="day">
    <div class="hello"><h1>${today ? `The rest of your day` : `Tomorrow`}</h1><p class="ctxline">${longDate(date)}</p></div>
    ${dayArc(date, blocks, today ? mNow : null)}
    ${seg([["today", "Today"], ["tomorrow", "Tomorrow"]], which, "day-switch")}
    ${gone.length ? `<details class="earlier"><summary>${icon("chevron-right", 18)}Earlier today, ${plural(gone.length, "entry", "entries")}</summary><ol class="timeline">${gone.map(row).join("")}</ol></details>` : ""}
    <ol class="timeline">${rest.map(row).join("")}</ol>
    ${!cal ? `<button class="card mini" data-act="conn" data-v="ics">${tile("upload", "t-sky")}<span><b>Bring your real calendar</b><span>Import a .ics file from any calendar app. It stays on this device.</span></span>${icon("chevron-right", 18)}</button>` : ""}
    <p class="small muted">${cal ? `Events from ${cal}${isOn("ics") ? "" : " (sample data)"}.` : `Planned around your wake and sleep times.`} Free time stays yours: I suggest, you decide.</p>
    ${btn(`${icon("calendar-plus", 18)}Put the ideas in my calendar`, "day-ics-all", "btn-ghost")}
  </section>`;
}
/* the day as light: the sun's real path over your city, with what's planned standing on the horizon */
function dayArc(date, blocks, mNow) {
  const city = CITIES[APP.state.user.city] || CITIES.other, sun = sunLocal(date, city), m = (d) => d.getHours() * 60 + d.getMinutes(), rise = m(sun.rise), set = m(sun.set), X = (t) => 12 + t / 1440 * 376, H = 96;
  const noon = (rise + set) / 2, half = (set - rise) / 2, y = (t) => H - Math.cos((t - noon) / half * Math.PI / 2) * 66, up = (t) => t > rise && t < set, pts = Array.from({ length:41 }, (_, i) => rise + (set - rise) * i / 40).map(t => `${X(t).toFixed(1)} ${y(t).toFixed(1)}`).join(" L");
  const night = mNow != null && !up(mNow);
  return `<div class="arc ${night ? "dark" : ""}"><svg viewBox="0 0 400 128" role="img" aria-label="Sunrise ${hm(sun.rise)}, sunset ${hm(sun.set)}"><path class="arc-day" d="M${X(rise)} ${H} L${pts} L${X(set)} ${H} Z"/><path class="arc-line" d="M${pts}"/><rect class="arc-sea" x="0" y="${H}" width="400" height="32"/>
    ${mNow != null ? (up(mNow) ? `<circle class="arc-sun" cx="${X(mNow).toFixed(1)}" cy="${y(mNow).toFixed(1)}" r="12"/>` : `<circle class="arc-moon" cx="${X(mNow).toFixed(1)}" cy="${H - 34}" r="9"/>`) + `<path class="arc-now" d="M${X(mNow).toFixed(1)} ${H - 7} v14"/>` : ""}
    <text x="${X(rise)}" y="119" text-anchor="middle">${hm(sun.rise)}</text><text x="${X(set)}" y="119" text-anchor="middle">${hm(sun.set)}</text></svg></div>`;
}
ACTS["day-switch"] = (el) => go(`day/${el.dataset.v}`);
const blockStart = (b) => { const d = new Date(APP.dayBlocks.date + "T00:00:00"); d.setMinutes(b.m); return d; };
ACTS["day-ics"] = (el) => {
  const b = APP.dayBlocks.blocks.find(x => x.c?.id === el.dataset.v); if (!b) return;
  const s = blockStart(b); downloadICS([{ title:b.t, start:s, end:new Date(+s + b.len * 6e4), desc:b.d }], "scrollwell-idea.ics"); toast("Calendar file ready.");
};
ACTS["day-ics-all"] = () => {
  const items = APP.dayBlocks.blocks.filter(b => b.kind === "sug" || b.kind === "wind").map(b => { const s = blockStart(b); return { title:b.t, start:s, end:new Date(+s + b.len * 6e4), desc:b.d || "" }; });
  downloadICS(items, `scrollwell-${APP.dayBlocks.date}.ics`); toast(`${plural(items.length, "idea")} ready for your calendar.`);
};

/* ------------------------------------------------------------ CHECK: profile, 4-week plan, good news */
function viewCheck(sub) {
  const st = APP.state;
  const tabs = seg([["profile", "Your check"], ["plan", "4-week plan"], ["news", "Good news"]], sub, "check-sub");
  const body = sub === "plan" ? checkPlan() : sub === "news" ? checkNews() : checkProfile();
  return `<section class="check"><div class="hello"><h1>${sub === "news" ? "Five good things, then done" : sub === "plan" ? "Four weeks, your call" : "How scrolling treats you"}</h1></div>${tabs}${body}</section>`;
}
ACTS["check-sub"] = (el) => go(`check/${el.dataset.v}`);
function checkProfile() {
  const st = APP.state, R = st.check.result;
  if (!R) return `<div class="card">${tile("heart-pulse", "t-coral", "lg")}<h2>Take the Scroll Check</h2><p class="muted">16 quick taps, about 3 minutes. Get your profile, a 4-week plan, and smarter suggestions on Now.</p>
    <div class="btn-row">${btn("Start the check", "quiz-start", "btn-primary", 'data-from="check"')}${btn("See an example result", "check-example", "btn-ghost")}</div></div>`;
  const { scores:s, answers:a, date } = R, P = PROFILES[s.profile], concern = s.ls <= 4 || s.pull >= 4.5, path = st.paths.find(p => !p.paused), why = (TRIGGER_LABEL[a.TRIGGER] || "").toLowerCase();
  const support = concern ? `<div class="card support"><h2 class="h3">It might help to talk to someone</h2><p class="muted">Things seem heavy right now. Talking to someone you trust, a support service or a helpline can help.</p>
      <p class="small">Emergency anywhere in the EU: <span class="num">112</span>. <a href="https://www.mentalhealtheurope.org/library/youth-helplines/" target="_blank" rel="noopener">Helplines by country, for young people</a></p></div>` : "";
  const mark = (v2, lo, hi, label) => `<div class="feel"><p>${label}</p><div class="feel-l" role="img" aria-label="${v2.toFixed(1)} on a scale from 1 to 5"><i style="left:${((v2 - 1) / 4 * 100).toFixed(0)}%"></i></div><div class="ends"><span>${lo}</span><span>${hi}</span></div></div>`;
  return `${R.example ? `<p class="note"><b>Example result.</b> Made-up answers to show how it works. <button class="linkbtn" data-act="quiz-start" data-from="check">Take the real check</button></p>` : ""}
    ${support}
    ${concern ? "" : `<div data-mod="story" data-key="story" class="story-host" data-opts="${esc(JSON.stringify({ min:s.time, goal:path?.label || "", why, place:{ things:placeThings().map(({ art, ...t }) => t), sky:{ s:.3, month:now().getMonth(), cloud:.4 } } }))}"></div>`}
    <div class="card"><h2>${esc(PROFILE_SAYS[s.profile])}</h2><p class="muted">${esc(P.lede)}</p>
      ${mark(s.pull, "They let me go", "They keep me", "How strongly the apps hold you")}${mark(s.comp, "It leaves me alone", "It gets to me", "What comparing does to you")}
      <p class="small muted">From your answers on ${fmtDate(date)}. They describe a habit, not you.</p></div>
    <h2 class="sec">Why it pulls, in 37 seconds</h2>
    ${filmHost("pull")}
    <div class="btn-row">${btn("What we do about it", "check-sub", "btn-primary", 'data-v="plan"')}${btn("Take the check again", "quiz-start", "btn-ghost", 'data-from="check"')}</div>`;
}
const PROFILE_SAYS = { overloaded:"The feed pulls hard, and it doesn't leave you alone.", autopilot:"Your thumb opens it before you decide.", comparer:"It isn't the time. It's what it does to you.", intentional:"You use it more than it uses you." };
ACTS["check-example"] = () => { const st = APP.state, s = score(EXAMPLE_CHECK); st.check.result = { answers:{ ...EXAMPLE_CHECK }, scores:s, date:ymd(now()), example:true }; st.check.plan = recommend(EXAMPLE_CHECK, s); save(); refresh(); };
function actHTML(a, done, inPlan) {
  const effort = ["", "Easy", "Medium", "Bigger step"][a.e];
  const tags = `<div class="am"><span class="tag">${CATS[a.cat]}</span><span class="tag fit">${effort}</span>${a.yes != null ? `<span class="tag q">${a.yes}% said Yes in our survey</span>` : ""}</div>`;
  if (!inPlan) return `<li class="act"><div><div class="at">${esc(a.title)}</div><div class="ah">${esc(a.how)}</div>${tags}
    <div class="addto"><span>Add to week</span>${[1,2,3,4].map(w => `<button data-act="plan-add" data-v="${a.id}" data-w="${w - 1}" aria-label="Add to week ${w}">${w}</button>`).join("")}</div></div></li>`;
  const go2 = a.link === "news" ? `<button class="planlink" data-act="check-sub" data-v="news">Open today's good news</button>` : a.link === "catcher" && !APP.state.catcherSet ? `<button class="planlink" data-act="sheet-catcher">Set up the scroll catcher</button>` : "";
  return `<li class="act ${done ? "done" : ""}"><button class="tick" data-act="plan-tick" data-v="${a.id}" aria-pressed="${done}" aria-label="Mark ${esc(a.title)} as done">${icon("check", 18)}</button>
    <div><div class="at">${esc(a.title)}</div><div class="ah">${esc(a.how)}</div>${tags}${go2}</div>
    <button class="rm" data-act="plan-rm" data-v="${a.id}" aria-label="Remove ${esc(a.title)}">${icon("x", 16)}</button></li>`;
}
function checkPlan() {
  const st = APP.state, R = st.check.result, plan = st.check.plan;
  if (!R || !plan) return `<div class="card"><h2 class="h3">Your plan starts with the check</h2><p class="muted">Answer 16 quick questions and get about ten small actions over four weeks.</p><div class="btn-row">${btn("Start the check", "quiz-start", "btn-primary", 'data-from="check"')}</div></div>`;
  const inPlan = new Set(plan.weeks.flat()), total = inPlan.size, done = [...inPlan].filter(id => plan.done[id]).length, wk = planWeek();
  const pool = ACTIONS.filter(x => !inPlan.has(x.id) && (!APP.pcat || APP.pcat === "all" || x.cat === APP.pcat));
  return `<p class="muted">Small things, picked from your answers. This week's also show up on Now. Swap anything you like.</p>
    ${plan.weeks.map((ids, w) => `<div class="week ${w === wk ? "cur" : ""}"><div class="week-h"><h2>Week ${w + 1}: ${WEEKS[w].name}</h2><span>${w === wk ? "this week" : WEEKS[w].sub}</span></div>
      ${ids.length ? `<ul class="acts">${[...ids].sort((a, z) => !!plan.done[a] - !!plan.done[z]).map(id => actHTML(ACT[id], !!plan.done[id], true)).join("")}</ul>` : `<p class="empty">Nothing this week yet. Add one from the list below.</p>`}</div>`).join("")}
    <div class="week pool"><div class="week-h"><h2>More actions</h2><span>${ACTIONS.length - total} to choose from</span></div>
      <div class="filt" role="group" aria-label="Filter">${[["all", "All"], ...Object.entries(CATS)].map(([k, l]) => `<button data-act="plan-cat" data-v="${k}" aria-pressed="${(APP.pcat || "all") === k}">${l}</button>`).join("")}</div>
      ${pool.length ? `<ul class="acts">${pool.map(x => actHTML(x, false, false)).join("")}</ul>` : `<p class="empty">Everything here is already in your plan.</p>`}</div>
    <div class="card"><b>Keep it with you</b><p class="small muted">Copy your plan into your notes.</p>${btn("Copy plan as text", "copy-plan", "btn-ghost")}</div>`;
}
ACTS["plan-tick"] = (el) => { const plan = APP.state.check.plan, id = el.dataset.v; plan.done[id] = !plan.done[id]; if (plan.done[id]) logDone({ id:"plan:" + id, t:ACT[id].title, cat:"practical", min:5, kind:"plan", planId:id }); else unlogToday("plan:" + id); save(); refresh(); if (plan.done[id]) $(`[data-act="plan-tick"][data-v="${id}"]`)?.classList.add("pop"); };
ACTS["plan-rm"] = (el) => {
  const plan = APP.state.check.plan, id = el.dataset.v, w = plan.weeks.findIndex(ws => ws.includes(id)), i = plan.weeks[w].indexOf(id), was = !!plan.done[id];
  plan.weeks[w].splice(i, 1); delete plan.done[id]; save(); refresh();
  toast(`Removed "${esc(ACT[id].title)}"`, () => { plan.weeks[w].splice(i, 0, id); if (was) plan.done[id] = true; });
};
ACTS["plan-add"] = (el) => { APP.state.check.plan.weeks[+el.dataset.w].push(el.dataset.v); save(); refresh(); toast(`Added to week ${+el.dataset.w + 1}.`); };
ACTS["plan-cat"] = (el) => { APP.pcat = el.dataset.v; refresh(); };
ACTS["copy-plan"] = async () => {
  const st = APP.state, plan = st.check.plan, R = st.check.result;
  const txt = ["My Scroll Check plan", "", ...plan.weeks.flatMap((ids, w) => [`Week ${w + 1}: ${WEEKS[w].name}`, ...ids.map(id => `[${plan.done[id] ? "x" : " "}] ${ACT[id].title}`), ""])].join("\n");
  try { await navigator.clipboard.writeText(txt); toast("Copied. Paste it into your notes."); }
  catch { openSheet(`<h2>Your plan as text</h2><textarea class="field fb" readonly>${esc(txt)}</textarea>`, { label:"Plan as text" }); }
};
function checkNews() {
  const st = APP.state, list = todaysNews(), t = ymd(now());
  const N = st.check.news ||= { date:t, seen:[], smiles:[], days:[] };
  if (N.date !== t) { N.date = t; N.seen = []; save(); }
  const seen = new Set(N.seen), smiles = new Set(N.smiles), nSeen = list.filter(x => seen.has(x.id)).length;
  return `<p class="muted">Short, true stories about nature, animals, science and people working together. A fixed five a day, never an endless feed.</p>
    <div class="ndots" role="img" aria-label="${nSeen} of ${list.length} read today">${list.map(x => `<i class="${seen.has(x.id) ? "on" : ""}" data-dot="${x.id}"></i>`).join("")}<span id="ncount">${nSeen} of ${list.length}</span></div>
    ${list.map(x => { const c = NEWS_CATS[x.cat]; return `<article class="card story" data-story="${x.id}">
      <div class="nh">${tile(c.ic, c.t)}<div><div class="ncat">${c.l}</div><div class="nplace">${esc(x.place)}, ${esc(x.when)}</div></div></div>
      <h2>${esc(x.title)}</h2><p class="body">${esc(x.body)}</p><div class="nwin">${icon("sun", 18)}${esc(x.win)}</div>
      <div class="nfoot"><a href="${x.url}" target="_blank" rel="noopener">Source: ${esc(x.src)}</a>
        <button class="smile" data-act="smile" data-v="${x.id}" aria-pressed="${smiles.has(x.id)}">${icon("smile", 18)}${smiles.has(x.id) ? "Made me smile" : "This made me smile"}</button></div></article>`; }).join("")}
    <div class="card done-card">${tile("circle-check", "t-white", "lg")}<h2>You're all caught up</h2><p class="muted">That's today's five. New good news tomorrow. Maybe tell someone about the one you liked best.</p>${btn("What to do now", "nav", "btn-ghost", 'data-v="now"')}</div>
    <details class="card rules"><summary>How we pick stories</summary><ul><li>Wins of many: nature, animals, science and communities working together.</li><li>No prizes, rankings, ages or rich lists, and no stories that invite you to measure yourself against one person.</li><li>No likes, no follower counts, no comments.</li><li>Every story is true and links to its source.</li><li>Five a day, then the feed ends.</li></ul></details>`;
}
ACTS.smile = (el) => { const N = APP.state.check.news, id = el.dataset.v, s = new Set(N.smiles); s.has(id) ? s.delete(id) : s.add(id); N.smiles = [...s]; save(); refresh(); };
let newsObs = null;
AFTER.check = () => {
  newsObs?.disconnect();
  if (route().params[0] !== "news" || !("IntersectionObserver" in window)) return;
  const st = APP.state, N = st.check.news, list = todaysNews(), t = ymd(now());
  newsObs = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const id = e.target.dataset.story; if (N.seen.includes(id)) return;
    N.seen.push(id); $(`[data-dot="${id}"]`)?.classList.add("on");
    const n = list.filter(x => N.seen.includes(x.id)).length; $("#ncount").textContent = `${n} of ${list.length}`;
    if (n === list.length && !N.days.includes(t)) { N.days.push(t); logDone({ id:"news:" + t, t:"Read today's good news instead of a feed", cat:"calm", min:5, kind:"act" }); }
    save();
  }), { threshold:.6 });
  $$("[data-story]").forEach(a => newsObs.observe(a));
};

/* ------------------------------------------------------------ how the small person looks: always optional */
const filmHost = (id) => `<div data-mod="film" data-key="film-${id}" data-opts="${esc(JSON.stringify({ film:id, look:APP.state.user.look }))}"></div>`;
function viewLook() { // always in clear daylight, so a colour looks like the one you picked
  return `<section class="lookv"><div class="lookv-top"><button class="iconbtn" data-act="look-done" aria-label="Back">${icon("chevron-left")}</button><button class="btn btn-sm lookv-reset" data-act="look-reset">Start again</button></div>
    <h1 class="sr">Make it look like you</h1>
    <div data-mod="look" data-key="look" class="lookv-host" data-opts="${esc(JSON.stringify({ look:APP.state.user.look, place:Place.flat ? null : { things:placeThings().map(({ art, ...t }) => t), sky:{ s:.3, month:now().getMonth(), cloud:.2 } } }))}"></div>
    <div class="lookv-foot">${btn("Done", "look-done")}</div></section>`;
}
ACTS["look-open"] = () => { APP.lookFrom = location.hash.replace(/^#\/?/, "") || "you"; closeSheet(); go("look"); };
ACTS["look-done"] = () => { const to = APP.lookFrom || "you"; APP.lookFrom = null; go(to); };
ACTS["look-reset"] = () => { Stage.api($(".lookv-host"))?.reset(); };
document.addEventListener("mod:change", (e) => { if (e.detail.id !== "look") return; APP.state.user.look = tidyLook(e.detail.look); save(); });

/* ------------------------------------------------------------ YOU */
function viewYou() {
  const st = APP.state, u = st.user, wk = weekLog(), cw = isoWeek(now()), thisLS = st.ls.find(x => x.wk === cw)?.v, hist = st.ls.filter(x => x.wk !== cw).slice(-5).map(x => x.v);
  const stage = LIFE_STAGES.find(s => s.id === u.stage), city = CITIES[u.city], connected = CONNECTORS.filter(c => isOn(c.id));
  const cats = [...new Set(wk.map(l => l.cat))].map(c => ({ learn:"learning", move:"moving", outside:"time outside", social:"people", create:"making things", calm:"quiet", rest:"rest", practical:"getting things sorted", culture:"culture", focus:"focus" })[c]), and = (l) => l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} and ${l.at(-1)}`;
  return `<section class="you">
    <div class="me"><button class="me-pic" data-act="look-open" aria-label="Change how your figure looks"><span data-mod="portrait" data-key="portrait" data-opts="${esc(JSON.stringify({ look:u.look }))}"></span></button><div><h1>${esc(u.name || "You")}</h1><p class="muted">${[u.age, stage?.label, city?.name].filter(Boolean).map(esc).join(", ")}</p><button class="linkbtn" data-act="look-open">${u.look ? "Change your figure" : "Make the figure look like you"}</button></div><button class="iconbtn" data-act="sheet-profile" aria-label="Edit profile">${icon("square-pen")}</button></div>
    <div class="card"><h2 class="h3">How satisfied are you with your life these days?</h2>
      <div data-mod="mood" data-key="mood" data-opts="${esc(JSON.stringify({ hist, v:thisLS ?? null }))}"></div>
      <p class="small muted">Once a week is plenty. Of all the numbers, this is the one that matters here.</p>
      ${thisLS != null && thisLS <= 3 ? `<p class="note calmnote">That sounds like a hard week. Talking to someone you trust can help. Emergency anywhere in the EU: <b>112</b>. <a href="https://www.mentalhealtheurope.org/library/youth-helplines/" target="_blank" rel="noopener">Helplines</a></p>` : ""}</div>
    <button class="weekcard" data-act="place-open"><b>${wk.length ? `${plural(wk.length, "good thing")} this week` : "This week is still open"}</b><span>${wk.length ? `${cap(and(cats))}. It's all on your island.` : "Whenever you're ready. Your island doesn't mind."}</span></button>
    ${weekThings().length ? btn(`${icon("play", 18)}Watch the last seven days, a short film`, "week-film", "btn-ghost") : ""}

    <h2 class="sec">Connections and privacy</h2>
    <div class="card"><p class="small muted">Read on this device only. Nothing is sold, nothing is posted. ${connected.length} of ${CONNECTORS.length} connected.</p>${connList()}
      <div class="btn-row two">${btn(`${icon("zap", 18)}Scroll catcher`, "sheet-catcher", "btn-ghost")}${btn(`${icon("code", 18)}Under the hood`, "sheet-hood", "btn-ghost")}</div></div>

    <h2 class="sec">Your answers</h2>
    <div class="card list">${[["Your picture of the future", 4, "compass"], ["What you want to learn", 5, "route"], ["People you admire", 6, "users"], ["What you want more of", 7, "heart"], ["Your day's rhythm", 8, "sun-moon"], ["Your scroll moments", 9, "smartphone"]]
      .map(([l, i, ic]) => `<button class="li" data-act="edit-setup" data-v="${i}">${icon(ic, 20)}<span>${l}</span>${icon("chevron-right", 18)}</button>`).join("")}</div>

    <h2 class="sec">Your data</h2>
    <div class="card"><p class="small muted">Everything lives in this browser. Take it with you, or delete it.</p>
      <div class="btn-row two">${btn(`${icon("download", 18)}Export`, "export", "btn-ghost")}<label class="btn btn-ghost filebtn">${icon("upload", 18)}Import<input type="file" accept="application/json,.json" data-change="import"></label></div>
      ${Voice.canWrite() && Voice.canKeep() ? `<p class="lbl">When I speak instead of typing</p>${seg([["write", "Write it down"], ["keep", "Keep my voice"]], st.voice ?? "", "voice-set")}` : ""}
      ${btn(`${icon("trash-2", 18)}Delete everything`, "delete-all", "btn-quiet")}</div>

    <h2 class="sec">For demos</h2>
    <div class="card"><p class="small muted">Show how the agent changes through the day, or explore other lives.</p>
      <p class="lbl">Pretend it's</p>${seg([["", "Real time"], ["07:40", "07:40"], ["12:40", "12:40"], ["16:20", "16:20"], ["19:30", "19:30"], ["23:15", "23:15"], ["02:30", "02:30"]], APP.demoTime || "", "demo-time")}
      <div class="btn-row two">${btn(`${icon("users", 18)}Sample profiles`, "sheet-personas", "btn-ghost")}${btn(`${icon("smartphone", 18)}Open Instagram`, "catch-demo", "btn-ghost")}</div></div>

    <h2 class="sec">The film</h2>
    ${Opening.card()}

    <details class="card rules"><summary>About ScrollWell</summary><div class="prose">
      <p>ScrollWell helps you scroll less by giving you something better to do, at the moment the feed calls. It is a working prototype. <a href="media/trailer.mp4" target="_blank" rel="noopener">Watch the trailer, 35 seconds, no sound</a>.</p>
      <p><b>Real in this prototype:</b> the Scroll Check and its profiles (built on our 2026 survey of 51 young Europeans), the 4-week plan, paths for any goal, sunrise and sunset, live weather, calendar file import and export, the scroll catcher link, and everything you do and the island it builds.</p>
      <p><b>Simulated:</b> the AI agent is rule-based, and app connections use realistic sample data. The real app would connect through approved connectors (MCP) and keep processing on your phone. The film shows where this is going: its companion is the goal, not this prototype.</p>
      <p><b>Not a diagnosis.</b> Scores describe patterns, not conditions. If you are struggling, talk to someone you trust. Emergency anywhere in the EU: <span class="num">112</span>. <a href="https://www.mentalhealtheurope.org/library/youth-helplines/" target="_blank" rel="noopener">Youth helplines by country</a>.</p>
      <p class="small muted">3D by three.js (MIT). Icons by Lucide (ISC). Weather by Open-Meteo. Daylight after SunCalc. The first Scroll Check is kept at <a href="./v1/">/v1</a>. In the film: footage by Coverr, archive film from the Prelinger Archives, portraits from Wikimedia Commons (public domain and CC0), Cueva de las Manos by Hiroki Ogawa (<a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>, cropped and graded), score played with recordings from VSCO 2 and VCSL (CC0), voices, sounds and parts of the music made with ElevenLabs.</p></div></details>
  </section>`;
}
document.addEventListener("mod:answer", (ev) => { const st = APP.state, wk = isoWeek(now()), v = +ev.detail.v, e = st.ls.find(x => x.wk === wk); if (e) e.v = v; else st.ls.push({ wk, v }); st.ls = st.ls.slice(-26); save(); refresh(); });
ACTS["demo-time"] = (el) => { APP.demoTime = el.dataset.v || null; APP.lastAsk = null; refresh(); toast(APP.demoTime ? `Pretending it's ${APP.demoTime}. Open Now to see the difference.` : "Back to real time."); };
ACTS["sheet-profile"] = () => {
  const u = APP.state.user;
  openSheet(`<h2>Your profile</h2><label class="lbl" for="in-pn">Name</label><input id="in-pn" class="field" data-in="name" value="${esc(u.name)}" maxlength="30">
    <p class="lbl">Age</p><div class="chips">${AGES.map(a => chip(a, u.age === a, "pick-age-s", a)).join("")}</div>
    <p class="lbl">Life stage</p><div class="chips">${LIFE_STAGES.map(s => chip(s.label, u.stage === s.id, "pick-stage-s", s.id)).join("")}</div>
    <p class="lbl">City</p><div class="chips">${Object.entries(CITIES).map(([k, c]) => chip(c.name, u.city === k, "pick-city-s", k)).join("")}</div>
    ${btn("Done", "profile-done")}`, { label:"Edit profile", cls:"tall" });
};
const sheetPick = (k) => (el) => { APP.state.user[k] = el.dataset.v; if (k === "city") { APP.state.weather = null; refreshWeather(true).then(() => refresh()); } save(); $$(`[data-act="${el.dataset.act}"]`).forEach(b => b.setAttribute("aria-pressed", String(b === el))); };
ACTS["pick-age-s"] = sheetPick("age"); ACTS["pick-stage-s"] = sheetPick("stage"); ACTS["pick-city-s"] = sheetPick("city");
ACTS["profile-done"] = () => { closeSheet(); refresh(); };

/* connections */
function connList() {
  return CONN_GROUPS.map(g => `<p class="lbl">${g}</p><div class="conns">${CONNECTORS.filter(c => c.group === g).map(c => {
    const on = isOn(c.id);
    return `<button class="conn" data-act="conn" data-v="${c.id}" aria-label="${esc(c.name)}: ${on ? "connected" : "not connected"}">${tile(c.ic, on ? "t-sun" : "t-white", "sm")}
      <span><b>${esc(c.name)}${c.real ? ` <span class="tag real">Real</span>` : ""}</b><span>${esc(c.gives)}</span></span><span class="switch ${on ? "on" : ""}" aria-hidden="true"><i></i></span></button>`;
  }).join("")}</div>`).join("");
}
ACTS.conn = (el) => {
  const c = CONN[el.dataset.v]; if (!c) return;
  if (isOn(c.id)) return openSheet(`<div class="row">${tile(c.ic, "t-sun", "lg")}<div><h2>${esc(c.name)}</h2><p class="small muted">Connected ${esc(fmtDate(APP.state.conn[c.id].at || ymd(now())))}${c.real ? "" : ", sample data"}</p></div></div>
    <p class="muted">${esc(c.gives)}</p>${c.id === "ics" && APP.state.ics ? `<p class="note">${icon("calendar-days", 16)} ${plural(APP.state.ics.events.length, "event")} from ${esc(APP.state.ics.name)}</p>` : ""}
    ${c.id === "weather" ? `<p class="note">${icon(currentWeather().ic, 16)} ${esc(currentWeather().label)}, ${currentWeather().temp}°C in ${esc((CITIES[APP.state.user.city] || CITIES.other).name)}${currentWeather().live ? ", live" : ", sample (pick a listed city for live weather)"}</p>` : ""}
    <div class="btn-row">${btn("Disconnect", "conn-off", "btn-quiet", `data-v="${c.id}"`)}${btn("Close", "close-sheet", "btn-ghost")}</div>`, { label:c.name });
  const extra = c.id === "ics" ? `<label class="btn btn-primary filebtn">${icon("upload", 18)}Choose a .ics file<input type="file" accept=".ics,text/calendar" data-change="ics-file"></label>
      <p class="small muted">Google Calendar: Settings, Import and export, Export. Apple Calendar: File, Export. Outlook: Save calendar.</p>`
    : btn(c.real ? "Connect" : "Connect with sample data", "conn-go", "btn-primary", `data-v="${c.id}"`);
  openSheet(`<div class="row">${tile(c.ic, "t-sky", "lg")}<div><h2>${esc(c.name)}</h2><p class="small muted">${esc(c.group)}</p></div></div>
    <p class="lbl">ScrollWell would like to read</p><ul class="perm">${c.reads.map(r => `<li>${icon("check", 16)}${esc(r)}</li>`).join("")}</ul>
    <p class="lbl">It will never</p><ul class="perm no">${c.never.map(r => `<li>${icon("x", 16)}${esc(r)}</li>`).join("")}</ul>
    <p class="lbl">What you get</p><p>${esc(c.gives)}</p>
    ${c.real ? "" : `<p class="note">${icon("info", 16)} Prototype: this connection is simulated with realistic sample data. In the real app you sign in on ${esc(c.name.split(" (")[0])}'s own page, and nothing is stored on our servers.</p>`}
    <div id="conn-progress"></div><div class="btn-row">${extra}</div>`, { label:`Connect ${c.name}` });
};
ACTS["conn-go"] = (el) => {
  const c = CONN[el.dataset.v], box = $("#conn-progress"); el.disabled = true;
  const steps = c.real ? [`Looking up ${(CITIES[APP.state.user.city] || CITIES.other).name}…`, "Reading the forecast…"] : ["Asking for permission…", `Reading ${c.reads[0].toLowerCase()}…`, c.mcp ? `${c.mcp.server}.${c.mcp.tools[0]}() → ok` : "Done"];
  box.innerHTML = `<ol class="log static">${steps.map((s, i) => `<li style="--d:${i * 380}ms">${icon("circle-check", 16)}<code>${esc(s)}</code></li>`).join("")}</ol>`;
  setTimeout(async () => {
    APP.state.conn[c.id] = { on:true, at:ymd(now()) }; save();
    if (c.id === "weather") await refreshWeather(true);
    closeSheet(); refresh(); toast(`${esc(c.name)} connected.`);
  }, steps.length * 380 + 300);
};
ACTS["conn-off"] = (el) => { APP.state.conn[el.dataset.v] = { on:false }; if (el.dataset.v === "ics") APP.state.ics = null; save(); closeSheet(); refresh(); toast("Disconnected. Its data is gone from this device."); };
INS["ics-file"] = (el) => {
  const f = el.files?.[0]; if (!f) return;
  if (f.size > 5e6) { toast("That file is too big. Try exporting one calendar."); return; }
  const r = new FileReader();
  r.onload = () => {
    try {
      const events = parseICS(String(r.result));
      if (!events.length) throw new Error("none");
      APP.state.ics = { name:f.name.slice(0, 40), events:events.slice(-1500), exams:icsExams(String(r.result)) };
      APP.state.conn.ics = { on:true, at:ymd(now()) }; save(); closeSheet(); refresh();
      toast(`Imported ${plural(events.length, "event")}. Day and Now now use your real calendar.`);
    } catch { toast("I couldn't read events in that file. Is it a .ics calendar export?"); }
  };
  r.readAsText(f);
};
ACTS["sheet-hood"] = () => {
  const on = CONNECTORS.filter(c => isOn(c.id));
  const ctx = getContext(), top = suggest(ctx, 1)[0], ex = top ? explain(top, ctx) : null;
  openSheet(`<h2>Under the hood</h2><p class="muted small">How the agent would work with real connectors. Each connection is an MCP server with a small set of read-only tools you approve.</p>
    ${on.length ? on.map(c => `<div class="hood">${tile(c.ic, "t-sky", "sm")}<div><b>${esc(c.name)}</b><code>${c.mcp ? `${c.mcp.server}: ${c.mcp.tools.join(", ")}` : c.id === "weather" ? "open-meteo.com: forecast (live)" : "calendar file: parsed on this device"}</code></div></div>`).join("") : `<p class="empty">No connections yet.</p>`}
    ${ex ? `<p class="lbl">Last decision: "${esc(top.t)}"</p><ol class="log static">${ex.tools.map(t => `<li>${icon("circle-check", 16)}<code>${esc(t)}</code></li>`).join("")}</ol>` : ""}
    <p class="small muted">Scoring: fit with your free time, energy, place and weather, your paths, what you want more of, your Scroll Check trigger and profile, promises and deadlines, with variety across the day.</p>`, { label:"Under the hood", cls:"tall" });
};

/* data */
ACTS.export = async () => {
  const list = APP.state.place || [], ids = (k) => list.flatMap(p => (p[k] || []).map(x => x.id)), voices = ids("voice").length ? await Clips.pack(ids("voice")).catch(() => ({})) : {}, photos = ids("photos").length ? await Photos.pack(ids("photos")).catch(() => ({})) : {};
  const blob = new Blob([JSON.stringify({ app:"ScrollWell", v:3, exported:new Date().toISOString(), mode:APP.mode, state:APP.state, voices, photos }, null, 2)], { type:"application/json" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `scrollwell-${ymd(now())}.json`; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); toast("Here is everything, as one file.");
};
INS.import = (el) => {
  const f = el.files?.[0]; if (!f) return;
  const r = new FileReader();
  r.onload = async () => { try { const j = JSON.parse(String(r.result)); if (j.app !== "ScrollWell" || !j.state?.user) throw new Error("not an export"); const next = j.state; normaliseState(next); next.voice = next.voiceOk = null; loadMode("own"); APP.state = next; save(); Place.reset(); // checked completely before it replaces anything; a yes to the microphone is given on this device, not in a file
    go("now"); toast("Welcome back. Your data is restored."); await Promise.all([Clips.unpack(j.voices), Photos.unpack(j.photos)]).catch(() => toast("Everything is back except some photos or recordings.")); refresh(); } catch { toast("That doesn't look like a ScrollWell export."); } };
  r.readAsText(f);
};
ACTS["delete-all"] = () => openSheet(`<h2>Delete everything?</h2><p class="muted">Your profile, Scroll Check, paths, connections and logs will be removed from this device. This can't be undone.</p>
  <div class="btn-row">${btn("Yes, delete everything", "delete-yes", "btn-danger")}${btn("Keep my data", "close-sheet", "btn-ghost")}</div>`, { label:"Delete everything" });
ACTS["delete-yes"] = () => { Object.keys(localStorage).filter(k => k.startsWith("scrollwell.")).forEach(k => store.del(k)); Clips.clear().catch(() => {}); Photos.clear().catch(() => {}); Place.forget(); loadMode("own"); Place.reset(); closeSheet(); go("welcome"); toast("Everything is deleted."); };
