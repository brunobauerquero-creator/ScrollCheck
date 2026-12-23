/* The gallery: opens every module alone, in every state it declares. Links look like /lab/#world/Night */
(async () => {
  const $ = (s) => document.querySelector(s), host = $("#host"), mods = [];
  for (const id of Stage.ids()) mods.push((await Stage.load(id)).default);
  const pick = () => { const [id, state] = decodeURIComponent(location.hash.slice(1)).split("/"); const m = mods.find(x => x.id === id) || mods[0], names = Object.keys(m.states); return { m, name:names.includes(state) ? state : names[0] }; };
  const log = (t) => { const li = document.createElement("li"); li.textContent = t; $("#log").prepend(li); };
  async function show() {
    const { m, name } = pick();
    $("#list").replaceChildren(...mods.map(x => { const b = document.createElement("button"); b.textContent = x.title; b.setAttribute("aria-current", String(x === m)); b.onclick = () => { location.hash = `${x.id}/${encodeURIComponent(Object.keys(x.states)[0])}`; }; return b; }));
    $("#states").replaceChildren(...Object.keys(m.states).map(n => { const b = document.createElement("button"); b.textContent = n; b.setAttribute("aria-pressed", String(n === name)); b.onclick = () => { location.hash = `${m.id}/${encodeURIComponent(n)}`; }; return b; }));
    $("#t").textContent = m.title; $("#about").textContent = m.about; $("#log").replaceChildren(); $("#b-pause").setAttribute("aria-pressed", "false");
    host.className = "mod mod-" + m.id;
    await Stage.mount(host, m.id, structuredClone(m.states[name])); document.body.dataset.ready = m.id;
  }
  ["done", "pick", "ready", "land", "failed", "step"].forEach(e => host.addEventListener("mod:" + e, (ev) => log(`${e} ${JSON.stringify(ev.detail.result ?? { ...ev.detail, id:undefined })}`)));
  $("#b-pause").onclick = (e) => { const on = e.target.getAttribute("aria-pressed") !== "true"; e.target.setAttribute("aria-pressed", String(on)); on ? Stage.pause(host) : Stage.resume(host); };
  $("#b-restart").onclick = show; $("#b-remove").onclick = () => { Stage.unmount(host); log("removed"); };
  $("#c-still").onchange = (e) => { Stage.setReduced(e.target.checked || null); show(); };
  $("#c-sound").onchange = (e) => Stage.Sound.set(e.target.checked);
  setInterval(() => { const s = Stage.stats(), api = Stage.api(host), rows = [["State", host.dataset.state || "none"], ["Frame loops", s.loops], ["Timers", s.timers], ["Work per frame", `${Object.values(s.cost)[0] ?? 0} ms`], ...(api?.info ? [["Draw calls", api.info.calls], ["Triangles", api.info.triangles.toLocaleString("en")]] : [])];
    $("#facts").innerHTML = rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(""); }, 500);
  addEventListener("hashchange", show); show();
})();
