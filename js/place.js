/* Your place in the app: what is on it, the light it stands in, and the one living backdrop behind the screens. */

/* what each kind of good thing becomes; always the same, so there is nothing to win or guess */
const THING = {
  outside:{ a:"a tree", n:"tree" }, social:{ a:"a house", n:"house" }, create:{ a:"a kite", n:"kite" }, calm:{ a:"a boat", n:"boat" }, rest:{ a:"a sheep", n:"sheep" },
  practical:{ a:"a flower bed", n:"flower bed" }, learn:{ a:"a lantern", n:"lantern" }, focus:{ a:"a stack of stones", n:"stack of stones" }, culture:{ a:"a pavilion", n:"pavilion" }, move:{ a:"a windmill", n:"windmill" },
};
const KINDWORD = { paperboat:{ a:"a paper boat", n:"paper boat" }, boat:{ a:"a boat with your drawing on its sail", n:"boat" } };
const thingWord = (it) => (it.kind && KINDWORD[it.kind]) || THING[it.cat] || THING.outside;
const placeFromLog = (log) => [...log].reverse().map(l => ({ id:l.id, cat:l.cat, t:l.t, at:l.at }));
const daysSince = (iso) => Math.max(0, (now() - new Date(iso)) / 864e5);
const placeThings = () => APP.state.place.map(p => ({ id:p.id, cat:p.cat, t:p.t, days:Math.round(daysSince(p.at) * 2) / 2, ...(p.kind ? { kind:p.kind } : {}), ...(p.art ? { art:p.art } : {}) }));

/* the light: 0 at sunrise, 1 at sunset, 2 at the next sunrise, from the real sun in your city */
function skyNow(at = now()) {
  const city = CITIES[APP.state.user.city] || CITIES.other, { rise, set } = sunLocal(at, city), day = 864e5, w = currentWeather(), c = w.code;
  const s = at < rise ? 1 + (at - (set - day)) / (rise - (set - day)) : at <= set ? (at - rise) / (set - rise) : 1 + (at - set) / (+rise + day - set);
  return { s:+s.toFixed(3), wet:w.wet && !(c >= 71 && c <= 77) && c !== 85 && c !== 86, snow:(c >= 71 && c <= 77) || c === 85 || c === 86, fog:c >= 45 && c <= 48, cloud:c === 0 ? .15 : c === 1 ? .3 : c === 2 ? .5 : 1, month:at.getMonth() };
}

const Place = (() => {
  const KEY = "scrollwell.poster";
  let ready = false, failed = false, on = false, want = "now", waiting = [], tone = ["rgb(124,200,242)", "rgb(88,180,228)"];
  const host = () => $("#place"), api = () => (ready ? Stage.api(host()) : null);
  const opts = () => ({ things:placeThings(), sky:skyNow() });
  /* before the 3D is ready, last time's picture or a painted sky in the right light stands in, so the first screen is never empty */
  function paper() {
    const h = host(), s = skyNow().s, p = store.get(KEY), sky = s > 1.12 && s < 1.9 ? ["#121A36", "#2C3E75", "#1B2C5C"] : s > .9 && s < 1.12 ? ["#7F8FD0", "#FFB07C", "#5C80C4"] : ["#7CC8F2", "#FFEADD", "#58B4E4"];
    tone = [sky[0], sky[2]].map(c => `rgb(${[1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))})`);
    const still = s > 1.1 && s < 1.9 ? "night" : s > .88 && s < 1.1 || s > 1.9 ? "evening" : "day";
    h.style.background = p && p.mode === APP.mode && Math.abs(p.s - s) < .2 ? `center/cover url(${p.img})` : `center top/cover no-repeat url(img/place-${still}.webp), linear-gradient(${sky[0]}, ${sky[1]} 24%, ${sky[2]} 38%, ${sky[2]})`;
    setDark(s > 1.05 && s < 1.93);
  }
  const setDark = (v) => document.body.classList.toggle("sky-dark", v);
  async function boot() {
    if (ready || failed || Stage.api(host())) return;
    const h = host(); h.dataset.booted = "1";
    if (!can3D()) { failed = true; h.classList.add("flat"); waiting.splice(0).forEach(f => f(null)); return; }
    const a = await Stage.mount(h, "world", { ...opts(), view:want });
    if (!a) { failed = true; h.classList.add("flat"); waiting.splice(0).forEach(f => f(null)); return; }
    ready = true; h.classList.add("up"); frame(); Edges.update(); waiting.splice(0).forEach(f => f(a));
    setTimeout(snap, 1500);
  }
  const can3D = () => { try { const c = document.createElement("canvas").getContext("webgl2"); c?.getExtension("WEBGL_lose_context")?.loseContext(); return !!c; } catch { return false; } };
  function snap() { const a = api(); if (a && on && want === "now" && !document.hidden) store.set(KEY, { mode:APP.mode, s:skyNow().s, img:a.poster(200) }); }
  /* the island sits in the gap the current screen leaves for it */
  function frame() {
    const a = api(), w = $("[data-place-window]"); if (!a) return;
    if (want === "now" && w) { const r = w.getBoundingClientRect(), y = r.top + window.scrollY; a.fit((y + r.height * .56) / innerHeight, r.height, (r.left + r.width / 2) / innerWidth, r.width); }
  }
  let grew = false;
  function show(view) {
    const h = host(); want = view; if (!on) { on = true; h.hidden = false; Stage.resume(h); }
    if (!h.dataset.booted) { paper(); const go2 = () => boot(); "requestIdleCallback" in window ? requestIdleCallback(go2, { timeout:900 }) : setTimeout(go2, 250); }
    else sync(); const a = api(); if (a) { frame(); a.view(view); }
    if (view === "now" && APP.away >= 10 && !grew) { grew = true; then(p => p?.regrow(APP.away)); }
  }
  function hide() { if (!on) return; on = false; host().hidden = true; Stage.pause(host()); }
  function sync() { const a = api(); if (a) a.update(opts()); else if (!ready) paper(); }
  const then = (f) => ready ? f(api()) : failed ? f(null) : waiting.push(f);
  const forget = () => { store.del(KEY); host().style.background = ""; };
  return { forget, show, hide, sync, frame, then, setDark, get api() { return api(); }, get flat() { return failed || !can3D(); }, get on() { return on; }, get tone() { return tone; }, get view() { return want; }, reset() { if (ready) sync(); else if (on) paper(); } };
})();
document.addEventListener("mod:sky", (e) => { if (e.target.id === "place") Place.setDark(e.detail.dark); document.body.classList.toggle("sky-mid", e.detail.lum > .1 && e.detail.lum < .36); });

/* a thing remembers what you did */
function memory(it) {
  const w = thingWord(it), d = new Date(it.at), n = Math.round((new Date(ymd(now()) + "T12:00") - new Date(ymd(d) + "T12:00")) / 864e5);
  const when = n < 1 ? "Today" : n < 2 ? "Yesterday" : n < 7 ? DAYS[d.getDay()] : `${d.getDate()} ${MONTHS[d.getMonth()]}`;
  return { title:it.t, line:`${when}. ${cap(w.a)}${n >= 2 ? `, growing for ${n} days` : ""}.`, note:it.note || "", voice:it.voice || [] };
}
function viewPlace() {
  const st = APP.state, list = st.place, cur = list.find(p => p.id === APP.picked), i = list.indexOf(cur), first = list[0];
  const m = cur && memory(cur);
  return `<section class="placev"><div class="placev-top"><button class="iconbtn" data-act="nav" data-v="now" aria-label="Back to Now">${icon("chevron-left")}</button><h1>Your place</h1><button class="iconbtn" data-act="place-list" aria-label="List of everything here">${icon("list-todo")}</button></div>
    <div class="placev-view" data-place tabindex="0" role="img" aria-label="Your island with ${plural(list.length, "good thing")} on it. Use the buttons below to go through them."></div>
    <div class="placev-card card" aria-live="polite">${m ? `<h2>${esc(m.title)}</h2><p class="muted">${esc(m.line)}</p>${m.note ? `<p class="keepnote">${esc(m.note)}</p>` : ""}${m.voice.length ? `<div class="clips">${m.voice.map(v => Voice.clip(v)).join("")}</div>` : ""}` : list.length ? `<h2>${plural(list.length, "good thing")} since ${esc(fmtDate(first.at))}</h2><p class="muted">Tap one to remember it. They keep growing while you're away.</p>` : `<h2>This is yours</h2><p class="muted">Every good thing you do puts something here that stays. It grows with time, not with visits.</p>`}
      ${list.length ? `<div class="placev-nav"><button class="btn btn-ghost" data-act="place-step" data-v="-1" ${i === 0 || !list.length ? "disabled" : ""}>${icon("chevron-left", 18)}Earlier</button><button class="btn btn-ghost" data-act="place-step" data-v="1" ${i === list.length - 1 && cur ? "disabled" : ""}>Later${icon("chevron-right", 18)}</button></div>` : btn("What to do now", "nav", "btn-primary", 'data-v="now"')}</div></section>`;
}
function pickThing(id, move = true) { APP.picked = id; refresh(); const a = Place.api; if (a) { a.mark(id); if (move) a.view("explore", 700, id || null); } }
ACTS["place-step"] = (el) => { const l = APP.state.place, i = l.findIndex(p => p.id === APP.picked), d = +el.dataset.v; pickThing(l[i < 0 ? (d < 0 ? l.length - 1 : 0) : clamp(i + d, 0, l.length - 1)].id); };
ACTS["place-list"] = () => openSheet(`<h2>Everything here</h2><p class="muted small">Newest first. This list is only for you.</p><ul class="memlist">${[...APP.state.place].reverse().slice(0, 200).map(p => { const m = memory(p); return `<li><button data-act="place-pick" data-v="${esc(p.id)}"><b>${esc(m.title)}</b><span>${esc(m.line)}</span></button></li>`; }).join("") || "<li>Nothing yet. Your first good thing is waiting on Now.</li>"}</ul>`, { label:"Everything in your place", cls:"tall" });
ACTS["place-pick"] = (el) => { closeSheet(); if (route().view !== "place") { APP.picked = el.dataset.v; go("place"); setTimeout(() => pickThing(el.dataset.v), 60); } else pickThing(el.dataset.v); };
ACTS["place-open"] = () => { APP.picked = null; go("place"); };
document.addEventListener("mod:pick", (e) => {
  if (e.target.id !== "place") return; const id = e.detail.thing, v = route().view;
  if (v === "place") return pickThing(id);
  if (v === "now") { APP.picked = id; go("place"); if (id) setTimeout(() => pickThing(id), 60); }
});
