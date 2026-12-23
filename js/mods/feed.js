/* The catcher: a feed rushes past, loses its pull in about five seconds and stops. What is left is quiet.
   No real posts, no logos: just the shape and the speed of it. A tap ends it at once. */
const TONES = [["#FF9C8B", "#FF6F59", "#FFD9A8"], ["#7FCDF3", "#3E8FD0", "#FFF1B8"], ["#FEC601", "#F2A93B", "#FF8C6B"], ["#9FA8E8", "#5C6BC0", "#FFB3A6"], ["#8ED9C1", "#3D9A86", "#FEE08A"], ["#FFB3C7", "#E8708F", "#FFE4DC"]];
export default {
  id:"feed", title:"The pull runs out", about:"A feed at full speed that slows down, loses its colour and stops. Five seconds the first time in a day, shorter after that.",
  states:{ "First time today":{ sec:4.8 }, "Later the same day":{ sec:2.4 }, "Almost stopped":{ sec:4.8, from:3.6 } },
  create(env, o) {
    const { host, el } = env, cv = el("canvas", "fd-c"), word = el("p", "fd-w"), len = o.sec || 4.8; cv.setAttribute("aria-hidden", "true"); host.classList.add("fd"); host.append(cv, word);
    const x = cv.getContext("2d"); let W = 1, H = 1, k = 1, t = o.from || 0, over = false; const GAP = 22;
    const far = () => (H * .62 + GAP) * 15.5;                                        // how far it travels in all: always ends with one post in the middle
    const pos = (q) => { q = Math.min(1, q); return far() * (1 - Math.pow(1 - q, 3.1)); };
    const say = [[0, "This is the pull."], [.36, "Give it a second."], [.72, "There. It lets go."]];
    env.onResize(({ w, h }) => { W = w; H = h; k = Math.min(devicePixelRatio || 1, 2); cv.width = w * k; cv.height = h * k; draw(0); });
    const rr = (a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
    const drain = (hex, d) => { const n = parseInt(hex.slice(1), 16), c = [n >> 16, n >> 8 & 255, n & 255], g = 226 + (c[0] * .3 + c[1] * .59 + c[2] * .11 - 160) * .16; return `rgb(${c.map((v, i) => Math.round(v + ([g + 6, g - 4, g + 4][i] - v) * d)).join()})`; };
    function post(i, y, w, h, d, a) {
      const l = (W - w) / 2, T = TONES[((i * 7) % 6 + 6) % 6], kind = ((i * 5) % 4 + 4) % 4; x.globalAlpha = a;
      x.fillStyle = "#fff"; rr(l, y, w, h, 26); x.fill(); x.fillStyle = drain(T[0], d); x.beginPath(); x.arc(l + 34, y + 33, 15, 0, 7); x.fill();
      x.fillStyle = drain("#C9BFD0", d); rr(l + 58, y + 22, w * .3, 9, 5); x.fill(); x.fillStyle = drain("#E3DAE6", d); rr(l + 58, y + 37, w * .18, 7, 4); x.fill();
      const iy = y + 62, ih = h - 62 - 54; x.save(); rr(l + 12, iy, w - 24, ih, 16); x.clip(); const g = x.createLinearGradient(0, iy, 0, iy + ih); g.addColorStop(0, drain(T[2], d)); g.addColorStop(1, drain(T[0], d)); x.fillStyle = g; x.fillRect(l, iy, w, ih); x.fillStyle = drain(T[1], d);
      if (kind === 0) { x.beginPath(); x.arc(l + w * .68, iy + ih * .3, ih * .13, 0, 7); x.fill(); x.beginPath(); x.moveTo(l, iy + ih); x.quadraticCurveTo(l + w * .3, iy + ih * .4, l + w * .62, iy + ih * .82); x.quadraticCurveTo(l + w * .8, iy + ih * .62, l + w, iy + ih * .78); x.lineTo(l + w, iy + ih); x.fill(); }
      else if (kind === 1) { x.beginPath(); x.arc(l + w * .5, iy + ih * .42, ih * .2, 0, 7); x.fill(); x.beginPath(); x.ellipse(l + w * .5, iy + ih * 1.02, w * .3, ih * .36, 0, 0, 7); x.fill(); }
      else if (kind === 2) { x.beginPath(); x.moveTo(l + w * .43, iy + ih * .36); x.lineTo(l + w * .43, iy + ih * .64); x.lineTo(l + w * .62, iy + ih * .5); x.fill(); }
      else for (let j = 0; j < 3; j++) { rr(l + w * .2 + j * w * .21, iy + ih * (.62 - j * .14), w * .16, ih, 10); x.fill(); }
      x.restore(); x.globalAlpha = a; const by = y + h - 28; x.fillStyle = drain("#FF6F59", d); x.beginPath(); const hx = l + 30; x.moveTo(hx, by + 8); x.bezierCurveTo(hx - 15, by - 3, hx - 8, by - 14, hx, by - 6); x.bezierCurveTo(hx + 8, by - 14, hx + 15, by - 3, hx, by + 8); x.fill();
      x.fillStyle = drain("#E3DAE6", d); rr(l + 54, by - 5, w * .22, 9, 5); x.fill(); x.globalAlpha = 1;
    }
    function draw(v) { if (H < 200) return;
      const q = Math.min(1, t / len), d = Math.max(0, Math.min(1, (q - .3) / .6)), w = Math.min(W - 56, 380), h = H * .62, step = h + GAP, p = pos(q), first = Math.floor(p / step) - 1, sm = env.reduced ? 1 : Math.min(6, 1 + Math.floor(v / 700));
      x.setTransform(k, 0, 0, k, 0, 0); const bg = x.createLinearGradient(0, 0, 0, H), mix = (a, b) => a.map((n, i) => Math.round(n + (b[i] - n) * d)); bg.addColorStop(0, `rgb(${mix([38, 26, 62], [226, 240, 250])})`); bg.addColorStop(1, `rgb(${mix([94, 32, 78], [247, 240, 245])})`); x.fillStyle = bg; x.fillRect(0, 0, W, H);
      for (let s = sm - 1; s >= 0; s--) for (let i = first; i < first + 4; i++) { const y = (H - h) / 2 + i * step - p + step * .0 + s * v * .011; if (y > H || y + h < 0) continue; post(i, y, w, h, d, sm === 1 ? 1 : s ? .16 : .72); }
      const m = say.filter(a => q >= a[0]).pop()[1]; if (word.textContent !== m) { word.textContent = m; if (!env.reduced) word.animate([{ opacity:0, transform:"translateY(6px)" }, { opacity:1, transform:"none" }], { duration:260, easing:"ease-out" }); } word.style.color = d > .45 ? "#1F2A44" : "#fff";
    }
    function stop() { if (over) return; over = true; t = len; draw(0); env.buzz(16); env.after(env.reduced ? 700 : 420, () => env.done({})); }
    env.on(host, "click", stop);
    return { start() { if (env.reduced) { t = len; draw(0); env.say("The feed has stopped."); stop(); return; } let was = pos(t / len); env.loop((dt) => { if (over) return; t += dt; const p = pos(t / len); draw(dt ? (p - was) / dt : 0); was = p; if (t >= len) stop(); }, 60); } };
  },
};
