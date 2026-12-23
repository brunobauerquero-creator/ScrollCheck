/* How satisfied are you with your life these days? You answer by raising the sun. The weeks before are the hills you walked.
   Every height is a good-looking sky: a low sun is a dawn, not a failure. */
const SKYS = [["#7C86C8", "#F4B3A6"], ["#8FA6E0", "#FFC9A8"], ["#83C3EF", "#FFE6CF"], ["#6CC0F0", "#E2F4FB"]];
export default {
  id:"mood", title:"Raise the sun", about:"The weekly question as a sky: drag the sun or use the arrow keys, from 0 to 10. Earlier weeks form the hills in front.",
  states:{ "First week":{ hist:[], v:null }, "Six weeks in":{ hist:[5, 6, 5, 6, 6], v:null }, "Answered":{ hist:[5, 6, 5, 6, 6], v:7 }, "A low week":{ hist:[5, 4, 4], v:2 } },
  create(env, o) {
    const { host } = env; let v = o.v, shown = v ?? 5; host.classList.add("md");
    host.innerHTML = `<div class="md-sky"><svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="md-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0"/><stop offset="1"/></linearGradient></defs><rect width="400" height="250" fill="url(#md-g)"/><g class="md-sun"><circle r="54" fill="#fff" opacity=".22"/><circle r="31" fill="#FEC601"/></g><g class="md-hills"></g></svg><output class="md-v" for="md-r"></output><input id="md-r" type="range" min="0" max="10" step="1" aria-label="How satisfied are you with your life these days? 0 is not at all, 10 is completely"></div><div class="ends"><span>0 not at all</span><span>10 completely</span></div>`;
    const r = host.querySelector("input"), out = host.querySelector("output"), sun = host.querySelector(".md-sun"), stop = host.querySelectorAll("stop"), hills = host.querySelector(".md-hills"); r.value = String(v ?? 5);
    const hex = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, k) => `rgb(${hex(a).map((q, i) => Math.round(q + (hex(b)[i] - q) * k)).join()})`;
    function ridge() { // each past week is one hilltop, the newest at the front right
      const H = (o.hist || []).slice(-5), all = H.length ? H : [], line = (pts) => { let d = `M-10 260 L-10 ${pts[0][1]}`; for (let i = 0; i < pts.length - 1; i++) { const [a, b] = pts[i], [c, e] = pts[i + 1], m = (a + c) / 2; d += ` C${m} ${b} ${m} ${e} ${c} ${e}`; } return d + " L410 260 Z"; };
      const x = (i) => 44 + i * (312 / Math.max(1, all.length - 1 || 1)), y = (q) => 214 - q * 8; hills.innerHTML = `<path d="${line([[-10, 196], [70, 176], [190, 204], [300, 172], [410, 190]])}" fill="#7DBB9F" opacity=".75"/>${all.length ? `<path d="${line([[-10, y(all[0]) + 14], ...all.map((q, i) => [x(i), y(q)]), [410, y(all.at(-1)) + 12]])}" fill="#4F9F8A"/>${all.map((q, i) => `<g transform="translate(${x(i)} ${y(q)})"><path d="M0 2 V-14" stroke="#7A4B45" stroke-width="3"/><circle cy="-21" r="10" fill="${i === all.length - 1 ? "#FF8D78" : "#BFE3B4"}"/><text y="26" text-anchor="middle">${q}</text></g>`).join("")}` : `<path d="${line([[-10, 214], [120, 196], [260, 212], [410, 200]])}" fill="#4F9F8A"/>`}`;
    }
    function draw() { const q = shown / 10, i = Math.min(2, Math.floor(q * 3)), k = q * 3 - i, y = 178 - q * 138, x = 96 + q * 176; sun.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(1.1 - q * .1).toFixed(3)})`); stop[0].setAttribute("stop-color", mix(SKYS[i][0], SKYS[i + 1][0], k)); stop[1].setAttribute("stop-color", mix(SKYS[i][1], SKYS[i + 1][1], k)); out.textContent = v == null ? "Raise the sun" : String(v); out.classList.toggle("num", v != null); }
    env.on(r, "input", () => { v = +r.value; r.setAttribute("aria-valuetext", `${v} of 10`); env.buzz(6); if (env.reduced) shown = v; draw(); env.emit("pick2", { v }); });
    env.on(r, "change", () => env.emit("answer", { v })); env.on(r, "click", () => { if (v == null) { v = +r.value; env.emit("answer", { v }); draw(); } });
    return { start() { ridge(); draw(); env.loop((dt) => { const want = v ?? 5; if (Math.abs(want - shown) < .004) return; shown += (want - shown) * (env.reduced ? 1 : 1 - Math.exp(-dt * 9)); draw(); }, 60); }, update(n) { o = n; if (n.v != null) v = n.v; ridge(); draw(); } };
  },
};
