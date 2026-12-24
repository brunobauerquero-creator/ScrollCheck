/* Start-up: links with ?from=instagram open the scroll catcher, ?time=HH:MM pins the clock for demos,
   ?profile=lena opens a sample profile. Then the first screen, live weather and offline support. */
(function boot() {
  const q = new URLSearchParams(location.search);
  const t = q.get("time");
  if (/^\d{2}:\d{2}$/.test(t || "")) APP.demoTime = t;
  const day = DAYS.findIndex(d => d.toLowerCase() === (q.get("day") || "").toLowerCase()); if (day >= 0) APP.demoDay = day; // ?day=sunday, to see the end of a week
  loadMode(store.get(KEY_MODE) || "own");
  const pid = q.get("profile");
  if (pid && PERSONAS.some(p => p.id === pid)) loadMode(pid);
  // how long someone was away: only used to say hello and to let the trees catch up
  const last = APP.state.seen, away = /^\d{1,3}$/.test(q.get("away") || "") ? +q.get("away") : last ? Math.round((new Date(ymd(now())) - new Date(last)) / 864e5) : 0;
  APP.away = APP.state.onboard.done ? away : 0;
  const mark = () => { APP.state.seen = ymd(new Date()); save(); };
  addEventListener("pagehide", mark); document.addEventListener("visibilitychange", () => document.hidden && mark());
  const from = q.get("from");
  if (from) history.replaceState(null, "", location.pathname + "#/catch/" + encodeURIComponent(from.slice(0, 20)));
  else if (q.toString()) history.replaceState(null, "", location.pathname + location.hash);

  window.addEventListener("hashchange", () => { closeSheet(); if (Player.open()) Player.close(); render(true); });
  window.addEventListener("resize", () => Place.frame());
  const begin = () => { render(true); refreshWeather().then(ok => { if (ok) refresh(); }); };
  if (Opening.due(q)) Opening.show(true, begin); else begin();

  // the Now screen follows the clock, unless you're typing, reading a sheet or doing something
  setInterval(() => {
    if (route().view === "now" && !Opening.on && !APP.sheet && !Player.open() && document.activeElement?.tagName !== "INPUT") refresh();
  }, 60000);

  const edge = () => document.body.classList.toggle("scrolled", window.scrollY > 4);
  window.addEventListener("scroll", edge, { passive:true }); edge();

  if (window.indexedDB) setTimeout(() => Promise.all([Clips.sweep(), Photos.sweep()]).catch(() => {}), 4000);
  if ("serviceWorker" in navigator && (location.protocol === "https:" || q.has("sw"))) navigator.serviceWorker.register("./sw.js").catch(() => {});
})();
