/* Short films made in code. A film is a list of scenes with a caption and a drawing; the player runs them without sound,
   shows where you are, can be paused and stepped through, and ends on its last picture. No autoplay, no next film. */
import { FILMS, useLook } from "./films.js";
export default {
  id:"film", title:"Short films", about:"Explainers of 20 to 45 seconds, drawn while you watch, with captions and no sound. Play, pause, step with the arrow keys. With reduced motion they become a set of still pictures.",
  states:Object.fromEntries(Object.entries(FILMS).map(([k, f]) => [f.title, { film:k, play:true }])),
  create(env, o) {
    const { host, el, esc } = env, F = (useLook(o.look), FILMS[o.film]) || Object.values(FILMS)[0], total = F.scenes.reduce((a, s) => a + s.s, 0), W = 390, H = 520; host.classList.add("fl");
    host.innerHTML = `<div class="fl-screen" role="group" aria-label="Film: ${esc(F.title)}, ${Math.round(total)} seconds"><canvas aria-hidden="true"></canvas><button class="fl-big" aria-label="Play the film ${esc(F.title)}"><svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></button></div><p class="fl-cap" aria-live="polite"></p>
      <div class="fl-bar"><button class="iconbtn fl-play" aria-label="Play">${ICON.play}</button><div class="fl-segs">${F.scenes.map((s, i) => `<button style="flex:${s.s}" data-i="${i}" aria-label="Part ${i + 1} of ${F.scenes.length}: ${esc(s.c)}"><i><b></b></i></button>`).join("")}</div></div>`;
    const cv = host.querySelector("canvas"), x = cv.getContext("2d"), cap = host.querySelector(".fl-cap"), big = host.querySelector(".fl-big"), btn = host.querySelector(".fl-play"), segs = [...host.querySelectorAll(".fl-segs button")];
    let i = 0, t = 0, on = false, over = false, k = 1;
    const fit = () => { const w = cv.clientWidth || W; k = w * Math.min(devicePixelRatio || 1, 2) / W; cv.width = W * k; cv.height = H * k; paint(); };
    const start = (n) => F.scenes.slice(0, n).reduce((a, s) => a + s.s, 0);
    function paint() { const s = F.scenes[i], q = env.reduced ? .92 : Math.min(1, t / s.s); x.setTransform(k, 0, 0, k, 0, 0); x.save(); s.draw(x, { q, t:env.reduced ? s.s * .92 : t, all:start(i) + t, W, H }); x.restore(); segs.forEach((b, j) => { b.querySelector("b").style.transform = `scaleX(${j < i ? 1 : j > i ? 0 : env.reduced ? 1 : q})`; b.setAttribute("aria-current", String(j === i)); }); }
    const say = () => { cap.textContent = F.scenes[i].c; };
    function set(v) { on = v; host.classList.toggle("on", on); btn.innerHTML = on ? ICON.pause : ICON.play; btn.setAttribute("aria-label", on ? "Pause" : over ? "Watch again" : "Play"); big.hidden = on || t > 0 || i > 0; }
    function go(n) { i = Math.max(0, Math.min(F.scenes.length - 1, n)); t = 0; over = false; say(); paint(); }
    const toggle = () => { if (env.reduced) { if (i < F.scenes.length - 1) { go(i + 1); big.hidden = true; } else end(); return; } if (over) go(0); set(!on); };
    function end() { over = true; set(false); btn.setAttribute("aria-label", "Watch again"); env.emit("end", { film:o.film }); if (o.done) env.done({ film:o.film }); }
    env.on(btn, "click", toggle); env.on(big, "click", toggle); env.on(cv, "click", toggle); segs.forEach((b, j) => env.on(b, "click", () => { go(j); big.hidden = true; }));
    env.on(host, "keydown", (e) => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { go(i + (e.key === "ArrowRight" ? 1 : -1)); big.hidden = true; e.preventDefault(); } });
    env.onResize(fit);
    return { start() { say(); fit(); set(!!o.play && !env.reduced); if (env.reduced) btn.setAttribute("aria-label", "Next picture"); env.loop((dt) => { if (!on) return; t += dt; if (t >= F.scenes[i].s) { if (i === F.scenes.length - 1) { t = F.scenes[i].s; paint(); end(); return; } i++; t = 0; say(); } paint(); }, 60); }, seek(s) { let n = 0; while (n < F.scenes.length - 1 && s >= F.scenes[n].s) { s -= F.scenes[n].s; n++; } i = n; t = s; say(); paint(); }, total };
  },
};
const ICON = { play:`<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>`, pause:`<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>` };
