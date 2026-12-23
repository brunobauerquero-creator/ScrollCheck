/* Start-up: links with ?from=instagram open the scroll catcher, ?time=HH:MM pins the clock for demos,
   ?profile=lena opens a sample profile. Then the first screen, live weather and offline support. */
(function boot() {
  const q = new URLSearchParams(location.search);
  const t = q.get("time");
  if (/^\d{2}:\d{2}$/.test(t || "")) APP.demoTime = t;
  loadMode(store.get(KEY_MODE) || "own");
  const pid = q.get("profile");
  if (pid && PERSONAS.some(p => p.id === pid)) loadMode(pid);
  const from = q.get("from");
  if (from) history.replaceState(null, "", location.pathname + "#/catch/" + encodeURIComponent(from.slice(0, 20)));
  else if (q.toString()) history.replaceState(null, "", location.pathname + location.hash);

  window.addEventListener("hashchange", () => { closeSheet(); if (Player.open()) Player.close(); render(true); });
  window.addEventListener("resize", () => Place.frame());
  render(true);
  refreshWeather().then(ok => { if (ok) refresh(); });

  // the Now screen follows the clock, unless you're typing, reading a sheet or doing something
  setInterval(() => {
    if (route().view === "now" && !APP.sheet && !Player.open() && document.activeElement?.tagName !== "INPUT") refresh();
  }, 60000);

  const edge = () => document.body.classList.toggle("scrolled", window.scrollY > 4);
  window.addEventListener("scroll", edge, { passive:true }); edge();

  if ("serviceWorker" in navigator && (location.protocol === "https:" || q.has("sw"))) navigator.serviceWorker.register("./sw.js").catch(() => {});
})();
