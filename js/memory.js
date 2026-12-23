/* Your place, remembered: every house, boat and tree stands for something you did. When, where, your words, your voice, your photos.
   And the whole way in one line: what is behind you, today, and what is ahead. Only for you, nothing here is ever compared or shared. */
function memory(it) {
  const w = thingWord(it), d = new Date(it.at), n = Math.round((new Date(ymd(now()) + "T12:00") - new Date(ymd(d) + "T12:00")) / 864e5);
  const when = n < 1 ? "Today" : n < 2 ? "Yesterday" : n < 7 ? DAYS[d.getDay()] : `${d.getDate()} ${MONTHS[d.getMonth()]}`;
  return { title:it.t, line:`${when}${it.where ? `, ${it.where}` : ""}. ${cap(w.a)}${n >= 2 ? `, growing for ${n} days` : ""}.`, note:it.note || "", voice:it.voice || [], photos:it.photos || [] };
}
/* what was here from the start can be asked too */
const LANDMARKS = {
  home:() => { const st = APP.state, f = st.place[0]; return { t:"Your house", d:`Here it began${st.created ? `, on ${fmtDate(f && f.at < st.created ? f.at : st.created + "T12:00")}` : ""}. The light in the window is always on.`, b:["Walk back through everything", "nav", "journey"] }; },
  lh:() => ({ t:"The lighthouse", d:"It breathes with you on nights when you can't sleep, until the screen is dark.", b:["Breathe with it", "night-lamp", ""] }),
  jetty:() => ({ t:"The jetty", d:"Boats are quiet moments. A sail with a drawing on it is one you drew yourself.", b:["Two quiet minutes", "place-breathe", ""] }),
  post:() => { const n = Post.due().length, all = Post.open().length; return { t:"The post office", d:n ? `${plural(n, "letter")} would like an answer soon.` : all ? `${plural(all, "letter")} waiting, none of them in a hurry.` : "Everything with a date: doctor, car, applications, your own projects.", b:["Go in", "nav", "post"] }; },
};
/* the landscape that fits a goal: sport is a mountain, learning a staircase, people a village, saving a field that ripens */
const FORM = { language:"lanterns", instrument:"stage", endurance:"mountain", body:"mountain", craft:"workshop", creative:"workshop", habit:"grove", skill:"stairs", tech:"town", study:"stairs", job:"town", business:"town", money:"terraces", travel:"harbour", social:"village", community:"village" };
const isleOf = (p) => { const n = p.steps.length, all = p.cur < n ? p.steps[p.cur].micro.length + 1 : 1; return { id:p.id, label:p.label, form:FORM[p.arch] || "grove", n, cur:p.cur, part:p.cur < n ? microDoneCount(p) / all : 0, ...(p.arch === "travel" ? { extra:!!APP.state.trips[p.id]?.start } : {}) }; };
/* up to six: your paths first, then the exam that comes next, then what you are saving for */
function isles() {
  const out = APP.state.paths.filter(p => !p.paused).slice(0, 5).map(isleOf), s = Study.subjects().filter(x => Study.live(x) && x.exam && x.topics.length).sort((a, b) => a.exam.localeCompare(b.exam))[0], g = Goals.road().find(x => x.rest > 0 && !x.trip);
  if (s && out.length < 6) { const n = Math.min(8, s.topics.length), up = Study.sat(s) * n; out.push({ id:"study:" + s.id, label:s.name, form:"stairs", n, cur:Math.floor(up), part:up % 1 }); }
  if (g && out.length < 6) { const up = g.have / g.sum * 4; out.push({ id:"money", label:g.t, form:"terraces", n:4, cur:Math.floor(up), part:up % 1 }); } return out;
}

function viewPlace() {
  const st = APP.state, all = APP.placeAll, list = st.place, mark = LANDMARKS[APP.picked]?.(), cur = !mark && list.find(p => p.id === APP.picked), paths = st.paths.filter(p => !p.paused).slice(0, 6);
  const top = `<div class="placev-top"><button class="iconbtn" data-act="nav" data-v="now" aria-label="Back to Now">${icon("chevron-left")}</button><h1 class="${all && APP.isle ? "sr" : ""}">${all ? "All your islands" : "Your place"}</h1><button class="iconbtn" data-act="nav" data-v="journey" aria-label="Your whole journey, everything here as a list">${icon("list-todo")}</button></div>
    <div class="placev-view" data-place tabindex="0" role="img" aria-label="${all ? `Your island and ${plural(paths.length, "goal")} around it` : `Your island with ${plural(list.length, "good thing")} on it`}. Use the buttons below to go through them."></div>`;
  const sw = seg([["one", "This island"], ["all", "All my islands"]], all ? "all" : "one", "place-all"), step = (i, n) => `<div class="placev-nav"><button class="btn btn-ghost" data-act="place-step" data-v="-1" ${i === 0 ? "disabled" : ""}>${icon("chevron-left", 18)}Earlier</button><button class="btn btn-ghost" data-act="place-step" data-v="1" ${i === n - 1 ? "disabled" : ""}>Later${icon("chevron-right", 18)}</button></div>`;
  let body;
  if (all) {
    const p = paths.find(x => x.id === APP.isle), done = p && p.cur >= p.steps.length, o = !p && isles().find(x => x.id === APP.isle), far = isles().length;
    body = o ? `<h2>${esc(o.label)}</h2><p class="muted">${o.id === "money" ? "Every field ripens with what you put aside. The tree on top grows along." : "Every step is a topic that sits. The library is on top of the hill."}</p><div class="btn-row two">${btn("Next island", "isle-next", "btn-ghost")}${btn("Have a look", "nav", "btn-primary", `data-v="${o.id === "money" ? "money" : "study"}"`)}</div>` : p ? `<h2>${esc(p.label)}</h2><p class="muted">${done ? "The bridge is finished. You walked all the way." : `${p.cur ? `${plural(p.cur, "part")} of the bridge ${p.cur === 1 ? "stands" : "stand"}` : "The posts are set"}, ${p.steps.length - p.cur} to go. Now: ${esc(p.steps[p.cur].t)}.`}</p><div class="btn-row two">${btn("Next island", "isle-next", "btn-ghost")}${btn("Open the path", "open-path", "btn-primary", `data-v="${esc(p.id)}"`)}</div>`
      : far ? `<h2>${plural(far, "island")}, all of them yours</h2><p class="muted">Every step you walk builds a part of the bridge. Nothing falls down when you take a break.</p>${btn("Look at the first one", "isle-next", "btn-ghost")}` : `<h2>Room for a goal</h2><p class="muted">Every goal becomes an island out there, and every step a part of the bridge.</p>${btn("Add a path", "sheet-addpath", "btn-primary")}`;
  } else if (mark) body = `<h2>${esc(mark.t)}</h2><p class="muted">${esc(mark.d)}</p>${btn(mark.b[0], mark.b[1], "btn-ghost", `data-v="${mark.b[2]}"`)}`;
  else if (cur) {
    const m = memory(cur), i = list.indexOf(cur), empty = !m.note && !m.photos.length && !m.voice.length;
    body = `<h2>${esc(m.title)}</h2><p class="muted">${esc(m.line)}</p>${m.photos.length ? `<div class="photos">${m.photos.map((x, j) => `<button data-act="photo-open" data-v="${esc(x.id)}" aria-label="Photo ${j + 1} of ${m.photos.length}"><img data-photo="${esc(x.id)}" src="${Photos.src(x.id)}" alt="" width="${x.w}" height="${x.h}"></button>`).join("")}</div>` : ""}${m.note ? `<p class="keepnote">${esc(m.note)}</p>` : ""}${m.voice.length ? `<div class="clips">${m.voice.map(v => Voice.clip(v)).join("")}</div>` : ""}
      <button class="linkbtn" data-act="mem-edit" data-v="${esc(cur.id)}">${empty ? "Add a note or a photo" : "Change or add something"}</button>${step(i, list.length)}`;
  } else body = list.length ? `<h2>${plural(list.length, "good thing")} since ${esc(fmtDate(list[0].at))}</h2><p class="muted">Tap a house, a boat, anything. Each one is something you did.</p>${step(-1, list.length)}` : `<h2>This is yours</h2><p class="muted">Every good thing you do puts something here that stays. It grows with time, not with visits.</p>${btn("What to do now", "nav", "btn-primary", 'data-v="now"')}`;
  return `<section class="placev">${top}<div class="placev-card card" aria-live="polite">${sw}${body}</div></section>`;
}
function pickThing(id, move = true) { APP.picked = id; refresh(); const a = Place.api; if (a) { a.mark(id); if (move) a.view("explore", 700, id || null); } }
function pickIsle(id) { APP.isle = id; refresh(); Place.api?.view("far", 800, id); }
ACTS["place-step"] = (el) => { const l = APP.state.place, i = l.findIndex(p => p.id === APP.picked), d = +el.dataset.v; pickThing(l[i < 0 ? (d < 0 ? l.length - 1 : 0) : clamp(i + d, 0, l.length - 1)].id); };
ACTS["place-all"] = (el) => { APP.placeAll = el.dataset.v === "all"; APP.picked = APP.isle = null; Place.api?.mark(null); render(false); };
ACTS["isle-next"] = () => { const l = isles(); if (l.length) pickIsle(l[(l.findIndex(p => p.id === APP.isle) + 1) % l.length].id); };
ACTS["place-pick"] = (el) => { closeSheet(); APP.placeAll = false; if (route().view !== "place") { APP.picked = el.dataset.v; go("place"); setTimeout(() => pickThing(el.dataset.v), 60); } else pickThing(el.dataset.v); };
ACTS["place-open"] = () => { APP.picked = null; APP.placeAll = false; go("place"); };
ACTS["place-breathe"] = () => { go("now"); Player.start({ id:"g_breathe", t:"Breathe slowly for 2 minutes", d:"", cat:"calm", min:2, kind:"act" }); };
document.addEventListener("mod:pick", (e) => {
  if (e.target.id !== "place") return; const { thing:id, isle } = e.detail, v = route().view;
  if (v === "place" && APP.placeAll) { if (isle) pickIsle(isle); else if (e.detail.main) ACTS["place-all"]({ dataset:{ v:"one" } }); return; }
  if (v === "place") return pickThing(id);
  if (v === "now") { APP.placeAll = false; APP.picked = id; go("place"); if (id) setTimeout(() => pickThing(id), 60); }
});

/* remembering: a few words, a place, photos, your voice. Saved while you write */
const memItem = () => APP.state.place.find(p => p.id === APP.memId);
function memSheet() {
  const it = memItem(); if (!it) return; const m = memory(it), y = window.scrollY;
  openSheet(`<h2>${esc(m.title)}</h2><p class="muted small">${esc(new Date(it.at).toLocaleDateString("en-GB", { weekday:"long", day:"numeric", month:"long", year:"numeric" }))}, ${hm(new Date(it.at))}</p>
    <label class="lbl" for="in-mem">What do you want to remember?</label><div class="say"><textarea id="in-mem" class="field" rows="4" maxlength="1200" data-in="mem" placeholder="A few words are enough">${esc(it.note || "")}</textarea>${Voice.button("in-mem", { keep:true })}</div>
    ${m.voice.length ? `<div class="clips">${m.voice.map(v => Voice.clip(v, `<button type="button" data-act="mem-unvoice" data-v="${esc(v.id)}" aria-label="Delete this recording">${icon("x", 16)}</button>`)).join("")}</div>` : ""}
    <label class="lbl" for="in-memw">Where was it?</label><input id="in-memw" class="field" data-in="memw" maxlength="60" value="${esc(it.where || "")}" placeholder="A café, a park, at home" autocomplete="off">
    <p class="lbl">Photos</p><div class="photos edit">${m.photos.map(x => `<span><img data-photo="${esc(x.id)}" src="${Photos.src(x.id)}" alt=""><button data-act="mem-unphoto" data-v="${esc(x.id)}" aria-label="Delete this photo">${icon("x", 18)}</button></span>`).join("")}${m.photos.length < 6 ? `<label class="photo-add">${icon("plus", 24)}<span>Add</span><input type="file" accept="image/*" multiple data-change="mem-photo" aria-label="Add photos"></label>` : ""}</div>
    <p class="small muted">Photos are made smaller and stay on this device. The location hidden in the file is removed.</p>${btn("Done", "close-sheet")}`, { label:"Remember this", name:"mem" }); window.scrollTo({ top:y });
}
ACTS["mem-edit"] = (el) => { APP.memId = el.dataset.v; memSheet(); };
INS.mem = (el) => { const it = memItem(); if (it) { it.note = el.value.slice(0, 1200); if (!it.note) delete it.note; save(); } };
INS.memw = (el) => { const it = memItem(); if (it) { it.where = el.value.slice(0, 60); if (!it.where) delete it.where; save(); } };
INS["mem-photo"] = async (el) => { const it = memItem(); if (!it) return; for (const f of [...el.files].slice(0, 6 - (it.photos || []).length)) { try { it.photos = [...(it.photos || []), await Photos.take(f)]; save(); } catch (err) { toast(err.name === "QuotaExceededError" ? "There's no room left on this device for more photos." : "I couldn't read that picture."); } } memSheet(); };
ACTS["mem-unphoto"] = (el) => { const it = memItem(), id = el.dataset.v; it.photos = it.photos.filter(x => x.id !== id); if (!it.photos.length) delete it.photos; save(); Photos.drop([id]); memSheet(); };
ACTS["mem-unvoice"] = (el) => { const it = memItem(), id = el.dataset.v; it.voice = it.voice.filter(x => x.id !== id); if (!it.voice.length) delete it.voice; save(); Clips.drop([id]); memSheet(); };
document.addEventListener("voice:clip", (e) => { if (e.target.id !== "in-mem") return; const it = memItem(); if (!it || (it.voice || []).length >= 6) { Clips.drop([e.detail.id]); return; } it.voice = [...(it.voice || []), e.detail]; save(); memSheet(); });
ACTS["photo-open"] = (el) => openSheet(`<img class="photo-big" data-photo="${esc(el.dataset.v)}" src="${Photos.src(el.dataset.v)}" alt="Your photo">${btn("Close", "close-sheet", "btn-ghost")}`, { label:"Photo", name:"photo" });

/* ------------------------------------------------------------ the journey: one road, with today in the middle */
function ahead() {
  const st = APP.state, u = st.user, out = [], y = now().getFullYear(), add = (at, ic, t, d, act, v) => out.push({ at, ic, t, d, act, v });
  Post.open().filter(l => l.due).forEach(l => add(new Date(l.due + "T12:00"), "mail", l.t, l.from && l.from !== "life" ? Post.name(l.from) : "", "nav", "post"));
  Study.subjects().filter(s => s.exam && s.exam >= ymd(now())).forEach(s => add(new Date(s.exam + "T12:00"), "graduation-cap", `${s.name}, exam`, "", "nav", "study"));
  Goals.trips().filter(t => t.start).forEach(t => add(new Date(t.start + "T12:00"), "plane", t.to, `${t.days} days`, "open-path", t.path)); Goals.milestones().forEach(m => add(m.at, "piggy-bank", m.t, m.d, "nav", "money"));
  out.sort((a, b) => a.at - b.at);
  st.paths.filter(p => !p.paused && p.cur < p.steps.length).forEach(p => out.push({ at:null, ic:p.ic, t:p.steps[p.cur].t, d:`Next on ${p.label}, step ${p.cur + 1} of ${p.steps.length}`, act:"open-path", v:p.id }));
  [["y5", 5], ["y10", 10], ["y20", 20]].forEach(([k, n]) => { if (u.future[k]) out.push({ at:null, year:y + n, ic:"compass", t:u.future[k], d:`Your picture of ${y + n}`, act:"nav", v:"future" }); });
  return out;
}
function viewJourney() {
  const st = APP.state, list = [...st.place].reverse(), months = []; list.forEach(p => { const d = new Date(p.at), k = `${MONTHS[d.getMonth()]} ${d.getFullYear()}`; (months.at(-1)?.k === k ? months.at(-1) : months[months.push({ k, items:[] }) - 1]).items.push(p); });
  const steps = st.paths.reduce((a, p) => a + p.cur, 0), full = st.paths.filter(p => p.cur >= p.steps.length).length, row = (x) => `<li class="jr"><span class="jr-i">${icon(x.ic, 18)}</span><button data-act="${x.act}" data-v="${esc(x.v)}"><b>${esc(x.t)}</b><span>${x.at ? esc(fmtDate(x.at)) + (x.d ? ". " : "") : ""}${esc(x.d)}</span></button></li>`, A = ahead().reverse();
  return `<section class="journey"><button class="backlink" data-act="place-open">${icon("chevron-left", 18)}Your place</button><div class="hello"><h1>Your journey</h1><p class="muted">Up is ahead of you, down is what you've done.</p></div>
    <ol class="road ahead"><li class="jr-end">The rest isn't written yet.</li>${A.map(row).join("")}</ol>
    <div class="jr-today" id="jr-today"><b>Today</b><span>${longDate(now())}</span></div>
    ${list.length ? `<div class="jr-sum"><p><b>${list.length}</b> ${list.length === 1 ? "good thing" : "good things"}</p>${steps ? `<p><b>${steps}</b> ${steps === 1 ? "part of a bridge" : "parts of bridges"}</p>` : ""}${full ? `<p><b>${full}</b> ${full === 1 ? "goal reached" : "goals reached"}</p>` : ""}</div>` : ""}
    ${list.length > 2 ? `<div class="pilev" role="img" aria-label="${plural(list.length, "small thing")}, together a hill"><div data-mod="pile" data-key="pile" data-opts="${esc(JSON.stringify({ cats:[...list].reverse().slice(-400).map(p => p.cat) }))}"></div></div><p class="small muted center">One stone for each. None of them was big.</p>` : ""}
    <ol class="road past">${months.map((m, i) => `<li><details ${i ? "" : "open"}><summary>${esc(m.k)}<span>${plural(m.items.length, "good thing")}</span></summary><ol>${m.items.map(p => { const q = memory(p); return `<li class="jr done"><span class="jr-i">${icon(CAT_IC[p.cat], 18)}</span><button data-act="place-pick" data-v="${esc(p.id)}"><b>${esc(q.title)}</b><span>${esc(q.line)}${q.note ? " With a note." : ""}</span>${q.photos.length ? `<span class="jr-ph">${q.photos.slice(0, 3).map(x => `<img data-photo="${esc(x.id)}" src="${Photos.src(x.id)}" alt="">`).join("")}</span>` : ""}</button></li>`; }).join("")}</ol></details></li>`).join("")}<li class="jr-end">${list.length ? `Here it began, on ${esc(fmtDate(list.at(-1).at))}.` : "Your first good thing will stand here."}</li></ol></section>`;
}
AFTER.journey = () => { if ($("#main").classList.contains("enter") && ahead().length > 2) setTimeout(() => $("#jr-today")?.scrollIntoView({ block:"center", behavior:"instant" }), 0); };
