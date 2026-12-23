/* The iPhone paints the bars around the page, in Safari and in the home screen app, in the colour of
   whatever is fixed to its edge, and looks only when that element is new.
   So two thin edges carry the colour that is really there, and are replaced whenever it changes. Everywhere else this only reads. */
const Edges = (() => {
  const BLEND = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k)), rgb = (c) => { const m = String(c).match(/[\d.]+/g); return m && (m[3] ?? 1) > .9 ? m.slice(0, 3).map(Number) : null; };
  const bars = CSS.supports("-webkit-touch-callout", "none"); let shown = null, timers = [];
  /* what is painted at this height, in the middle of the screen: a surface, or the picture behind it */
  function at(y) {
    let c = null; const cv = [...document.querySelectorAll(".place-canvas")].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.top <= y && r.bottom >= y; }).sort((a, b) => !!a.closest("#place") - !!b.closest("#place"))[0];
    for (const e of document.elementsFromPoint(innerWidth / 2, y)) { if (e === document.body || e === document.documentElement || cv && e.contains(cv)) break; if ((c = rgb(getComputedStyle(e).backgroundColor))) break; }
    if (!c && cv) c = Stage.api(cv.parentElement)?.edge?.(y - cv.getBoundingClientRect().top);
    if (!c && !cv && Place.on) c = rgb(Place.tone[y < innerHeight / 2 ? 0 : 1]);
    c = c || rgb(getComputedStyle(document.body).backgroundColor) || [247, 240, 245];
    const bye = $("#player .bye"); if (bye) { if (y < innerHeight / 2) c = BLEND(c, [23, 33, 63], .8); c = BLEND(c, [10, 15, 34], .94 * (parseFloat(bye.style.getPropertyValue("--d")) || 0)); }
    return c;
  }
  function draw() {
    if (!bars || document.hidden) return; const c = [at(4), at(innerHeight - 4)]; if (shown && c.every((q, i) => q.every((v, j) => Math.abs(v - shown[i][j]) < 7))) return; shown = c;
    document.querySelectorAll(".edge").forEach(e => e.remove()); c.slice(0, innerWidth > innerHeight ? 1 : 2).forEach((q, i) => { const d = document.createElement("div"); d.className = "edge"; d.setAttribute("aria-hidden", "true"); d.style.cssText = `${i ? "bottom" : "top"}:0;background-color:rgb(${q})`; document.body.append(d); });
  }
  /* right away, and again when things have come to rest: scenes fade in for up to two seconds */
  function update() { if (!bars) return; timers.forEach(clearTimeout); timers = [80, 1100, 2800].map(ms => setTimeout(draw, ms)); }
  let last = 0; const often = () => { const t = Date.now(); if (t - last > 450) { last = t; draw(); } };
  if (bars) { for (const e of ["mod:sky", "visibilitychange"]) document.addEventListener(e, update); document.addEventListener("mod:dim", often); addEventListener("resize", update); addEventListener("scrollend", update); }
  return { at, update };
})();
