/* What small things add up to: every good thing is a stone, and together they are a hill. They fall into place once, oldest first, and then it is quiet.
   The hill is only yours. It is never compared, and it never gets smaller. */
const COL = { outside:"#4DA086", social:"#FF8C78", create:"#FEC601", calm:"#66C7F4", rest:"#CBBFD6", practical:"#F2A93B", learn:"#5C80C4", focus:"#8E7CC3", culture:"#E8708F", move:"#3E8FD0" };
export default {
  id:"pile", title:"A hill of small things", about:"Every good thing you did is one stone. They drop in once, from the first to the latest, and make a hill with your flag on top.",
  states:{ "A few":{ cats:["calm", "outside", "social", "move", "learn"] }, "A season":{ cats:Array.from({ length:62 }, (_, i) => Object.keys(COL)[(i * 7 + (i >> 2)) % 10]) }, "A year":{ cats:Array.from({ length:240 }, (_, i) => Object.keys(COL)[(i * 7 + (i >> 2)) % 10]) } },
  create(env, o) {
    const cv = env.el("canvas", "pl-hill"), x = cv.getContext("2d"), all = o.cats, n = all.length; env.host.append(cv); cv.setAttribute("aria-hidden", "true"); let W = 1, H = 1, k = 1, S = [], t = 99, r = 8;
    function lay() { // stones fill a bell from the ground up, always the same way
      r = Math.max(3.4, Math.min(13, Math.sqrt(W * H * .2 / Math.max(6, n)) * .62)); const cols = Math.floor((W - 24) / (r * 2)), top = Array(cols).fill(0), mid = (cols - 1) / 2, wide = cols * .24, want = (c) => Math.exp(-(((c - mid) / wide) ** 2) / 2); S = [];
      for (let i = 0; i < n; i++) { let best = 0, b = -1e9; for (let c = 0; c < cols; c++) { const v = want(c) * 1000 / (top[c] + 1) + ((i * 31 + c * 17) % 13) * .02; if (v > b) { b = v; best = c; } } const lv = top[best]++; S.push({ x:12 + r + best * r * 2 + (lv % 2 ? r * .5 : 0) - r * .25, y:H - 20 - r - lv * r * 1.78, c:COL[all[i]] || "#CBBFD6", s:.86 + ((i * 37) % 10) / 45 }); }
    }
    function draw() {
      x.setTransform(k, 0, 0, k, 0, 0); const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#C4E7F8"); g.addColorStop(1, "#FFEEDF"); x.fillStyle = g; x.fillRect(0, 0, W, H); x.fillStyle = "#A9D59B"; x.beginPath(); x.ellipse(W / 2, H + 26, W * .72, 48, 0, 0, 7); x.fill();
      const span = Math.min(2.6, .5 + n * .03); let hi = null; S.forEach((p, i) => { const q = Math.max(0, Math.min(1, (t - i / n * span) / .42)); if (!q) return; const y = p.y - (1 - q * q) * (p.y + 30); x.fillStyle = p.c; x.beginPath(); x.ellipse(p.x, y, r * p.s * 1.04, r * p.s * .92, 0, 0, 7); x.fill(); x.fillStyle = "rgba(255,255,255,.28)"; x.beginPath(); x.ellipse(p.x - r * .28, y - r * .32, r * .32, r * .2, -.5, 0, 7); x.fill(); if (q === 1 && (!hi || p.y < hi.y)) hi = p; });
      if (hi && t > span + .5) { const u = Math.min(1, (t - span - .5) / .35), b = hi.y - r * .8; x.strokeStyle = "#1F2A44"; x.lineWidth = 3; x.lineCap = "round"; x.beginPath(); x.moveTo(hi.x, b); x.lineTo(hi.x, b - 34 * u); x.stroke(); x.fillStyle = "#FF6F59"; x.beginPath(); x.moveTo(hi.x + 1, b - 34 * u); x.lineTo(hi.x + 23 * u, b - 26 * u); x.lineTo(hi.x + 1, b - 18 * u); x.fill(); } return span + .9;
    }
    env.onResize(({ w, h }) => { W = w; H = h; k = Math.min(devicePixelRatio || 1, 2); cv.width = w * k; cv.height = h * k; lay(); draw(); });
    return { start() { if (env.reduced || !n) { draw(); return; } t = 0; const off = env.loop((dt) => { t += dt; if (t > draw()) off(); }, 40); } };
  },
};
