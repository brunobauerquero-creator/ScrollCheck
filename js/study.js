/* Study: what is worth doing next in each subject, when there is time for it, and a session with breaks.
   Built on what is well supported: testing yourself instead of rereading, and spreading it out by how far away the exam is.
   There is no proven best rhythm for breaks, so that part is only a suggestion. The sources are in SOURCES and shown in the app. */
const SOURCES = [
  ["Test yourself, and spread it out", "A review of ten learning techniques rated these two as the most useful. Rereading and highlighting were rated low.", "Dunlosky and others, 2013", "https://doi.org/10.1177/1529100612453266"],
  ["A blank page beats reading again", "After five minutes, people who had read a text again remembered more. After two days and a week, those who had tested themselves did, although the readers felt surer.", "Roediger and Karpicke, 2006", "https://doi.org/10.1111/j.1467-9280.2006.01693.x"],
  ["How long to wait", "With more than 1,350 people, the best gap was about 20 to 40 percent of the time left when the test was a week away, and 5 to 10 percent when it was a year away. I plan in between.", "Cepeda and others, 2008", "https://doi.org/10.1111/j.1467-9280.2008.02209.x"],
  ["Breaks", "In one study with 87 students, fixed breaks went with less tiredness and better concentration than breaks taken by feeling, for the same amount done. In another with 94 students, there was no difference overall. So 25 and 5 is a start, not a rule.", "Biwer and others, 2023; Smits and others, 2025", "https://doi.org/10.1111/bjep.12593"],
  ["Short breaks do something, but not everything", "Across 22 samples, breaks of up to ten minutes made people a little less tired. They did not clearly improve performance.", "Albulescu and others, 2022", "https://doi.org/10.1371/journal.pone.0272460"],
];
const EXAM = /\b(exam|exams|midterm|final|finals|quiz|viva|klausur|prüfung|pruefung|abschlussprüfung|examen|esame|exame|egzamin|vizsga|tentamen)\b/i;
const Study = (() => {
  const LEVEL = ["Shaky", "Okay", "Solid"], S = () => APP.state.study, subjects = () => S().subjects, find = (id) => subjects().find(s => s.id === id), uid = (p) => p + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
  const between = (a, b) => Math.round((new Date(b + "T12:00") - new Date(a + "T12:00")) / 864e5), left = (s) => s.exam ? between(ymd(now()), s.exam) : null, ago = (d) => between(d, ymd(now()));
  /* the share of the remaining time to wait before the next test: .3 with a week to go, .075 with a year to go, smoothly in between */
  const share = (d) => .3 - .225 * clamp(Math.log(Math.max(d, 7) / 7) / Math.log(365 / 7), 0, 1);
  const gap = (s, t) => { const d = Math.max(1, left(s) ?? 60); return Math.max(1, Math.round(d * share(d) * [.5, 1, 1.4][t.lv ?? 1])); };
  const live = (s) => left(s) === null || left(s) >= 0;
  const isDue = (s, t) => !t.last || ago(t.last) >= gap(s, t);
  /* one thing to do in this subject now, with the reason; skip leaves out topics that are already in the session */
  function next(s, skip = []) {
    const T = s.topics.filter(t => !skip.includes(t.id)), d = left(s), when = d === null ? "" : d === 0 ? " The exam is today." : ` The exam is in ${plural(d, "day")}.`;
    if (!s.topics.length) return { kind:"list", s, t:`List the topics of ${s.name}`, how:"Open your notes or the reading list. Write one topic per line, nothing more.", why:"With a list I can tell you what to do when." };
    const late = T.filter(t => t.last && isDue(s, t)).sort((a, b) => (a.lv ?? 1) - (b.lv ?? 1) || ago(b.last) / gap(s, b) - ago(a.last) / gap(s, a)), fresh = T.filter(t => !t.last), pick = d !== null && d <= 3 ? [...late, ...T.filter(t => t.last)][0] || fresh[0] : late[0] || fresh[0];
    if (!pick) return null;
    return pick.last ? { kind:"test", s, topic:pick, t:`${s.name}: ${pick.t}`, how:"Start with a blank page. Write down everything you remember, then open your notes and check.", why:`${ago(pick.last) ? `Last time was ${plural(ago(pick.last), "day")} ago` : "You did it today already"}${pick.lv != null ? `, and it felt ${LEVEL[pick.lv].toLowerCase()}` : ""}.${when}` }
      : { kind:"first", s, topic:pick, t:`${s.name}: ${pick.t}`, how:"Read it once, slowly. Then close your notes and write down what you remember.", why:`You haven't been here yet.${when}` };
  }
  const urgency = (s) => { const d = left(s); return d === null ? 0 : clamp(26 - d, 0, 24) + 4; };
  const best = () => subjects().filter(live).map(s => next(s)).filter(Boolean).sort((a, b) => urgency(b.s) - urgency(a.s))[0] || null;
  /* a session: blocks of focus with breaks, two topics taking turns when there is enough time */
  function session(first, minutes) {
    const { focus:f, rest:r } = S(), n = Math.max(1, Math.floor((minutes + r) / (f + r))), out = [], used = []; let cur = first;
    for (let i = 0; i < n; i++) { if (i) out.push({ k:"rest", min:i % 4 ? r : r * 3 }); out.push({ k:"focus", min:minutes < f ? minutes : f, t:cur.topic?.t || cur.t, sub:cur.s.name, how:cur.how, s:cur.s.id, topic:cur.topic?.id || null }); if (cur.topic) used.push(cur.topic.id); cur = next(cur.s, used) || subjects().filter(x => live(x) && x.id !== cur.s.id).map(x => next(x, used)).filter(x => x?.topic)[0] || first; }
    return out;
  }
  const total = (b) => b.reduce((a, x) => a + x.min, 0);
  /* free time that is long enough, today or tomorrow, not in the last hour before sleep */
  function slots(need, days = 2) {
    const out = [], u = APP.state.user, end = (toMin(u.rhythm.sleep) || 1440) - 60, up = toMin(u.rhythm.wake) + 45;
    for (let i = 0; i < days && out.length < 3; i++) { const d = new Date(now()); d.setDate(d.getDate() + i); const start = i ? up : Math.max(up, d.getHours() * 60 + d.getMinutes() + 10), ev = calendarFor(d).map(e => [toMin(e.s), toMin(e.e)]).sort((a, b) => a[0] - b[0]); let t = Math.ceil(start / 15) * 15;
      for (const [a, b] of [...ev, [end < 300 ? 1380 : end, 1440]]) { if (a - t >= need + 10) { out.push({ day:i, date:ymd(d), s:fromMin(t), e:fromMin(t + need) }); if (out.length > 2) break; } t = Math.max(t, Math.ceil((b + 10) / 15) * 15); } }
    return out;
  }
  /* subjects that are in the calendar today or tomorrow: go over it while it's fresh, or have a look before */
  function lectures() {
    const out = [], m = now().getHours() * 60 + now().getMinutes(), t = new Date(now()); t.setDate(t.getDate() + 1); const has = (e, s) => e.t.toLowerCase().includes(s.name.toLowerCase().replace(/\s+(i{1,3}|iv|\d+)$/, ""));
    for (const s of subjects().filter(live)) { const did = calendarFor(now()).find(e => has(e, s) && toMin(e.e) <= m), will = calendarFor(t).find(e => has(e, s)); if (did && s.gone !== ymd(now())) out.push({ s, kind:"after", t:`Today's ${s.name}, from memory`, d:"Blank page, five minutes: what was it about? Only then look at your notes.", min:10 }); else if (will && s.gone !== ymd(now())) out.push({ s, kind:"before", t:`A first look at tomorrow's ${s.name}`, d:`It's at ${will.s}. Skim the material and write down two questions.`, min:15 }); }
    return out;
  }
  /* exams that are already in the calendar but not in the list yet */
  function found() { const st = APP.state, seen = new Set((S().no || []).concat(subjects().map(s => s.exam + s.name.toLowerCase()))), today = ymd(now()), list = [...(st.ics?.exams || []), ...(st.ics?.events || []).filter(e => !e.rrule && EXAM.test(e.t)).map(e => ({ t:e.t, date:String(e.start).slice(0, 10) }))]; return list.filter(e => e.date >= today).map(e => ({ ...e, name:cap(e.t.replace(EXAM, "").replace(/^[\s:,.()-]+|[\s:,.()-]+$/g, "") || e.t) })).filter(e => !seen.has(e.date + e.name.toLowerCase())).filter((e, i, a) => a.findIndex(x => x.date === e.date && x.name === e.name) === i).slice(0, 4); }
  function rate(sid, tid, lv) { const t = find(sid)?.topics.find(x => x.id === tid); if (!t) return; t.last = ymd(now()); t.n = (t.n || 0) + 1; if (lv != null) t.lv = lv; save(); }
  function cands(add) {
    const b = best(); if (b) add({ id:`study:${b.s.id}:${b.topic?.id || "list"}`, kind:"revise", subj:b.s.id, t:b.t, d:`${b.how} ${b.why}`, cat:"focus", min:b.kind === "list" ? 15 : S().focus, e:2, ic:"graduation-cap", tod:["morning", "midday", "afternoon", "evening"], src:["studyplan"], tag:"Your study plan", urg:urgency(b.s) + 8, why:[left(b.s) !== null ? `${b.s.name}: exam in ${plural(left(b.s), "day")}` : `Next in ${b.s.name}`], tools:[`study.next("${b.s.name}") → ${b.topic?.t || "list the topics"}`] });
    lectures().slice(0, 1).forEach(l => add({ id:`lecture:${l.s.id}:${ymd(now())}`, kind:"lecture", subj:l.s.id, t:l.t, d:l.d, cat:"focus", min:l.min, e:1, ic:"book-open", tod:["midday", "afternoon", "evening"], src:["studyplan"], tag:"Your calendar", urg:10, why:[l.kind === "after" ? "It's still fresh" : "It's tomorrow"], tools:[`calendar.lectures() → ${l.s.name}`] }));
  }
  const str = (v, n = 80) => typeof v === "string" ? v.slice(0, n) : "", day = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v || "") ? v : null, id = (v) => /^[\w-]{1,40}$/.test(v || "") ? v : uid("s");
  function tidy(s) { const x = s.study && typeof s.study === "object" ? s.study : {}, L = Array.isArray(x.subjects) ? x.subjects : []; s.study = { focus:[15, 25, 35, 50].includes(x.focus) ? x.focus : 25, rest:[3, 5, 10].includes(x.rest) ? x.rest : 5, no:(Array.isArray(x.no) ? x.no : []).map(v => str(v, 120)).filter(Boolean).slice(-40), subjects:L.filter(v => v && str(v.name)).slice(0, 12).map(v => ({ id:id(v.id), name:str(v.name, 50), exam:day(v.exam), src:str(v.src, 20), gone:day(v.gone), topics:(Array.isArray(v.topics) ? v.topics : []).filter(t => t && str(t.t)).slice(0, 80).map(t => ({ id:id(t.id), t:str(t.t), lv:[0, 1, 2].includes(t.lv) ? t.lv : null, last:day(t.last), n:Number.isInteger(t.n) ? t.n : 0 })) })) }; }
  /* how much of a subject sits, from 0 to 1: shaky counts a third, okay two thirds, solid whole */
  const sat = (s) => s.topics.length ? s.topics.reduce((a, t) => a + (t.last ? ((t.lv ?? 1) + 1) / 3 : 0), 0) / s.topics.length : 0;
  return { LEVEL, S, sat, subjects, find, uid, left, next, best, session, total, slots, lectures, found, rate, cands, tidy, gap, share, live };
})();

/* what one part a day would lead to, as a look ahead */
function reach(s) {
  const open = s.topics.reduce((a, t) => a + (t.last ? Math.max(0, 1 - (t.lv ?? 1)) : 2), 0), d = Study.left(s); if (!open) return `<p class="small muted">Every topic has been tested and sits at least okay. From here on it's keeping it warm.</p>`;
  const day = new Date(now()); day.setDate(day.getDate() + open); return `<p class="small muted">With one part a day, every topic has been read and tested by ${esc(fmtDate(day))}${d === null ? "" : d >= open ? `, ${d - open ? `${plural(d - open, "day")} before the exam` : "just in time"}` : `. The exam is earlier, so I start with what matters most`}.</p>`;
}
const inDays = (n) => n === 0 ? "today" : n === 1 ? "tomorrow" : n < 0 ? `${plural(-n, "day")} ago` : `in ${plural(n, "day")}`;
function viewStudy() {
  const st = APP.state, L = Study.subjects(), b = Study.best(), S = Study.S(), min = APP.studyMin || 60, blocks = b && b.kind !== "list" ? Study.session(b, min) : [], slot = b && Study.slots(blocks.length ? Study.total(blocks) : 15)[0], found = Study.found(), focusN = blocks.filter(x => x.k === "focus").length;
  return `<section class="studyv"><button class="backlink" data-act="nav" data-v="paths">${icon("chevron-left", 18)}Paths</button><div class="hello"><h1>Study</h1><p class="muted">One next thing per subject. I keep track of when, you only have to begin.</p></div>
    ${b ? `<article class="card nextstudy"><p class="idea-for"><span>${icon("graduation-cap", 15)}${esc(b.s.name)}</span>${b.s.exam ? `<span>${icon("hourglass", 15)}Exam ${inDays(Study.left(b.s))}</span>` : ""}</p><h2>${esc(b.topic?.t || b.t)}</h2><p>${esc(b.how)}</p><p class="muted small">${esc(b.why)}</p>
      ${b.kind === "list" ? btn("Write the list", "study-topics", "btn-primary", `data-v="${esc(b.s.id)}"`) : `${seg([[25, "25 min"], [60, "1 hour"], [120, "2 hours"]], min, "study-min")}<div class="blocks" role="img" aria-label="${plural(focusN, "block")} of ${S.focus} minutes with breaks of ${S.rest}">${blocks.map(x => `<i class="${x.k}" style="flex:${x.min}"></i>`).join("")}</div>${btn("Start", "study-go", "btn-primary")}${slot ? `<p class="small slotline">${icon("calendar-days", 16)}<span>Free ${slot.day ? "tomorrow" : "today"} from ${slot.s} to ${slot.e}.</span><button class="linkbtn" data-act="study-ics" data-v="${slot.date} ${slot.s} ${slot.e}">Put it in my calendar</button></p>` : ""}`}</article>`
      : L.length ? `<article class="card nextstudy"><h2>Nothing is due today.</h2><p>Every topic has had its turn. Waiting is part of it: the gap is what makes the next test work.</p>${btn("What else is good now?", "nav", "btn-ghost", 'data-v="now"')}</article>` : `<article class="card nextstudy"><h2>What are you studying?</h2><p>Add a subject, and the date of the exam if you know it. Then a list of topics is all I need.</p></article>`}
    ${found.map(e => `<div class="card foundx"><p><b>In your calendar: ${esc(e.t)}</b><span class="muted small">${esc(fmtDate(e.date + "T12:00"))}, ${inDays(Math.round((new Date(e.date) - new Date(ymd(now()))) / 864e5))}</span></p><div class="btn-row two">${btn("Not an exam", "study-no", "btn-ghost", `data-v="${esc(e.date + e.name.toLowerCase())}"`)}${btn("Add it", "study-found", "btn-primary", `data-v="${esc(e.name)}" data-d="${esc(e.date)}"`)}</div></div>`).join("")}
    ${L.map(s => { const d = Study.left(s), open = APP.subj === s.id; return `<article class="card subj" data-key="subj:${esc(s.id)}"><button class="subj-h" data-act="subj-open" data-v="${esc(s.id)}" aria-expanded="${open}"><span><b>${esc(s.name)}</b><span>${d === null ? "No exam date" : d < 0 ? "Exam is behind you" : `Exam ${inDays(d)}`}, ${plural(s.topics.length, "topic")}${s.src === "sample" ? ", from GoodNotes (sample)" : ""}</span></span>${icon("chevron-right", 20)}</button>
      <ul class="topics" aria-label="Topics">${s.topics.slice(0, open ? 80 : 8).map(t => `<li class="lv${t.last ? t.lv ?? 1 : "n"}">${esc(t.t)}<span class="sr">, ${t.last ? Study.LEVEL[t.lv ?? 1] : "not yet"}</span>${open ? `<button data-act="topic-del" data-v="${esc(s.id)}" data-t="${esc(t.id)}" aria-label="Remove ${esc(t.t)}">${icon("x", 14)}</button>` : ""}</li>`).join("")}${!open && s.topics.length > 8 ? `<li class="more">and ${s.topics.length - 8} more</li>` : ""}</ul>
      ${open && s.topics.length > 1 ? `<div class="climbv" role="img" aria-label="${s.topics.filter(t => t.last).length} of ${s.topics.length} topics begun"><div data-mod="climb" data-key="stairs:${esc(s.id)}" data-opts="${esc(JSON.stringify({ kind:"stairs", steps:s.topics.slice(0, 14).map(t => t.last ? t.lv ?? 1 : null), from:APP.stairs?.[s.id], look:st.user.look }))}"></div></div>${reach(s)}` : ""}
      ${open ? `<form class="addrow" data-form="topic" data-v="${esc(s.id)}"><label class="sr" for="in-tp">Add a topic</label><div class="say"><input id="in-tp" class="field" name="t" maxlength="80" placeholder="Add a topic" autocomplete="off">${Voice.button("in-tp")}</div><button class="btn btn-ink" type="submit">${icon("plus", 18)}Add</button></form><button class="linkbtn" data-act="study-topics" data-v="${esc(s.id)}">Paste a whole list from your notes</button>
      <label class="lbl" for="in-ex">Date of the exam</label><input id="in-ex" class="field" type="date" data-change="subj-exam" data-v="${esc(s.id)}" value="${esc(s.exam || "")}"><button class="linkbtn danger" data-act="subj-del" data-v="${esc(s.id)}">Remove ${esc(s.name)}</button>` : ""}</article>`; }).join("")}
    ${L.some(s => s.topics.some(t => t.last)) ? `<p class="lvkey" aria-hidden="true"><span class="lvn">not yet</span><span class="lv0">shaky</span><span class="lv1">okay</span><span class="lv2">solid</span></p>` : ""}
    <form class="card addsubj" data-form="subject"><h2>${L.length ? "Another subject" : "Your first subject"}</h2><label class="sr" for="in-sj">Subject</label><div class="say"><input id="in-sj" class="field" name="n" maxlength="50" placeholder="e.g. Statistics II" autocomplete="off">${Voice.button("in-sj")}</div><label class="lbl" for="in-sd">Exam on (if you know it)</label><input id="in-sd" class="field" type="date" name="d">${`<button class="btn btn-ghost" type="submit">Add the subject</button>`}</form>
    <details class="card rules"><summary>Your rhythm</summary><p class="lbl">Focus</p>${seg([[15, "15"], [25, "25"], [35, "35"], [50, "50 min"]], S.focus, "study-f")}<p class="lbl">Break</p>${seg([[3, "3"], [5, "5"], [10, "10 min"]], S.rest, "study-r")}</details>
    <details class="card rules"><summary>Why it works like this</summary><ul class="srcs">${SOURCES.map(([t, d, w, u]) => `<li><b>${t}</b><span>${d}</span><a href="${u}" target="_blank" rel="noopener">${w}</a></li>`).join("")}</ul><p class="small muted">These are averages. If something else works for you, trust that.</p></details></section>`;
}
AFTER.study = () => { const s = Study.find(APP.subj); if (s) (APP.stairs ||= {})[s.id] = s.topics.filter(t => t.last).length; };
ACTS["study-min"] = (el) => { APP.studyMin = +el.dataset.v; refresh(); };
ACTS["study-f"] = (el) => { Study.S().focus = +el.dataset.v; save(); refresh(); }; ACTS["study-r"] = (el) => { Study.S().rest = +el.dataset.v; save(); refresh(); };
ACTS["study-go"] = () => { const b = Study.best(); if (b) Player.start({ id:`study:${b.s.id}:${b.topic?.id || "list"}`, kind:"revise", subj:b.s.id, t:b.t, d:b.how, cat:"focus", min:APP.studyMin || 60 }); };
ACTS["study-ics"] = (el) => { const [d, s, e] = el.dataset.v.split(" "), b = Study.best(); downloadICS([{ title:`Study: ${b.t}`, start:new Date(`${d}T${s}`), end:new Date(`${d}T${e}`), desc:b.how }], "scrollwell-study.ics"); toast("Calendar file ready. Open it to add this to your calendar."); };
ACTS["study-no"] = (el) => { Study.S().no.push(el.dataset.v); save(); refresh(); };
ACTS["study-found"] = (el) => { Study.subjects().push({ id:Study.uid("s"), name:el.dataset.v.slice(0, 50), exam:el.dataset.d, topics:[], src:"", gone:null }); save(); refresh(); };
ACTS["subj-open"] = (el) => { APP.subj = APP.subj === el.dataset.v ? null : el.dataset.v; refresh(); };
ACTS["subj-del"] = (el) => { const S = Study.S(), was = [...S.subjects]; S.subjects = S.subjects.filter(s => s.id !== el.dataset.v); save(); refresh(); toast("Removed.", () => { S.subjects = was; }); };
ACTS["topic-del"] = (el) => { const s = Study.find(el.dataset.v), was = [...s.topics]; s.topics = s.topics.filter(t => t.id !== el.dataset.t); save(); refresh(); toast("Removed.", () => { s.topics = was; }); };
INS["subj-exam"] = (el) => { const s = Study.find(el.dataset.v); if (s) { s.exam = el.value || null; save(); refresh(); } };
FORMS.subject = (f) => { const n = f.n.value.trim(); if (!n) { f.n.focus(); return; } const s = { id:Study.uid("s"), name:n, exam:f.d.value || null, topics:[], src:"", gone:null }; Study.subjects().push(s); APP.subj = s.id; f.reset(); save(); refresh(); };
FORMS.topic = (f) => { const t = f.t.value.trim(), s = Study.find(f.dataset.v); if (!t || !s) return; s.topics.push({ id:Study.uid("t"), t, lv:null, last:null, n:0 }); f.reset(); save(); refresh(); };
ACTS["study-topics"] = (el) => { const s = Study.find(el.dataset.v); if (!s) return; APP.subj = s.id; openSheet(`<h2>Topics of ${esc(s.name)}</h2><p class="muted">One per line. The table of contents of your notes in GoodNotes, Notion or the reading list is perfect: copy it and paste it here.</p><form data-form="topics" data-v="${esc(s.id)}"><label class="sr" for="in-tps">Topics, one per line</label><textarea id="in-tps" class="field" name="t" rows="9" maxlength="4000" placeholder="Correlation&#10;Regression&#10;Confidence intervals"></textarea><div class="btn-row">${`<button class="btn btn-primary" type="submit">Add these topics</button>`}</div></form>`, { label:"Topics" }); };
FORMS.topics = (f) => { const s = Study.find(f.dataset.v), L = f.t.value.split("\n").map(x => x.replace(/^[\s\d.)*\u2022-]+/, "").trim()).filter(Boolean).slice(0, 80 - s.topics.length); L.forEach(t => s.topics.push({ id:Study.uid("t"), t:t.slice(0, 80), lv:null, last:null, n:0 })); save(); closeSheet(); refresh(); if (L.length) toast(`${plural(L.length, "topic")} added.`); };
document.addEventListener("mod:rate", (e) => { if (e.detail.id === "study") Study.rate(e.detail.s, e.detail.topic, e.detail.lv); });
