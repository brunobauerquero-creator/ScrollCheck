/* A small sheet and a pen that can't erase. What you draw becomes the sail of a boat in your place. */
export default {
  id:"sketch", title:"Sketch pad", about:"Draw what's in front of you, in ink, no erasing. The drawing becomes the sail of a boat in your place. Paper works too.",
  states:{ "Empty":{ min:10 }, "With a drawing":{ demo:true } },
  create(env, o) {
    const { host, esc } = env; host.classList.add("sk");
    const IDEAS = ["The cup nearest to you", "Your other hand", "What's outside the window", "A plant, leaf by leaf", "Your shoes", "The view from where you sit", "Something in your bag"], idea = o.idea || IDEAS[new Date().getDate() % IDEAS.length], INK = ["#1F2A44", "#FF6F59", "#3E8FD0", "#F2A93B"];
    host.innerHTML = `<p class="sk-t"><b>${esc(idea)}.</b> Look more than you draw.</p><div class="sk-sheet"><canvas aria-label="Drawing sheet" role="img"></canvas></div>
      <div class="sk-tools" role="group" aria-label="Pens">${INK.map((c, i) => `<button data-c="${c}" style="--c:${c}" aria-pressed="${!i}" aria-label="${["Ink", "Coral", "Blue", "Yellow"][i]} pen"></button>`).join("")}<button class="linkbtn sk-new">New sheet</button></div>
      <button class="btn btn-primary sk-ok">Hoist it as a sail</button><button class="linkbtn sk-paper">I drew on paper instead</button>`;
    const cv = host.querySelector("canvas"), x = cv.getContext("2d"); let color = INK[0], strokes = [], cur = null, k = 1, S = 300;
    const line = (s, from = 1) => { x.strokeStyle = s.c; x.lineCap = x.lineJoin = "round"; for (let i = Math.max(1, from); i < s.p.length; i++) { const [a, b, w] = s.p[i], q = s.p[i - 1]; x.lineWidth = w * S; x.beginPath(); x.moveTo(q[0] * S, q[1] * S); x.lineTo(a * S, b * S); x.stroke(); } if (s.p.length === 1) { x.fillStyle = s.c; x.beginPath(); x.arc(s.p[0][0] * S, s.p[0][1] * S, .006 * S, 0, 7); x.fill(); } };
    const all = () => { x.setTransform(k, 0, 0, k, 0, 0); x.fillStyle = "#FFFEFB"; x.fillRect(0, 0, S, S); strokes.forEach(s => line(s)); };
    const fit = () => { S = cv.clientWidth || 300; k = Math.min(devicePixelRatio || 1, 2); cv.width = cv.height = S * k; all(); };
    const at = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
    env.on(cv, "pointerdown", (e) => { if (cur) return; cv.setPointerCapture(e.pointerId); cur = { id:e.pointerId, c:color, p:[[...at(e), .011]] }; strokes.push(cur); });
    env.on(cv, "pointermove", (e) => { if (!cur || e.pointerId !== cur.id) return; for (const ev of e.getCoalescedEvents?.() || [e]) { const [a, b] = at(ev), q = cur.p.at(-1), d = Math.hypot(a - q[0], b - q[1]); if (d < .003) continue; const w = q[2] + (Math.max(.0055, .0135 - d * .16) - q[2]) * .3; cur.p.push([a, b, w]); } line(cur, cur.p.length - 6); });
    const up = (e) => { if (cur && e.pointerId === cur.id) { if (cur.p.length === 1) line(cur); cur = null; } }; env.on(cv, "pointerup", up); env.on(cv, "pointercancel", up);
    host.querySelectorAll("[data-c]").forEach(b => env.on(b, "click", () => { color = b.dataset.c; host.querySelectorAll("[data-c]").forEach(q => q.setAttribute("aria-pressed", String(q === b))); }));
    env.on(host.querySelector(".sk-new"), "click", () => { strokes = []; all(); });
    const art = () => { if (!strokes.length) return null; const c = document.createElement("canvas"); c.width = c.height = 192; c.getContext("2d").drawImage(cv, 0, 0, 192, 192); return c.toDataURL("image/webp", .7); }, result = () => { const a = art(); return a ? { art:a } : {}; };
    env.on(host.querySelector(".sk-ok"), "click", () => env.done(result())); env.on(host.querySelector(".sk-paper"), "click", () => env.done({}));
    env.onResize(fit);
    if (o.demo) { const P = (c, f, n) => strokes.push({ c, p:Array.from({ length:n }, (_, i) => [...f(i / (n - 1)), .011]) }); P(INK[0], q => [.3 + .4 * q, .34 + .035 * Math.sin(q * 6.28)], 30); P(INK[0], q => [.3 + .06 * q, .34 + .4 * q], 20); P(INK[0], q => [.7 - .06 * q, .34 + .4 * q], 20); P(INK[0], q => [.36 + .28 * q, .74 + .03 * Math.sin(q * 3.14)], 20); P(INK[1], q => [.69 + .13 * Math.sin(q * 3.14), .42 + .2 * q], 24); P(INK[2], q => [.42 + .04 * Math.sin(q * 9), .28 - .16 * q], 24); P(INK[2], q => [.55 + .04 * Math.sin(q * 9 + 1), .28 - .16 * q], 24); }
    return { start() { fit(); }, result };
  },
};
