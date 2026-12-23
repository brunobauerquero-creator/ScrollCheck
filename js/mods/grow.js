/* Savings as a landscape: the ground is what you put in, the green hill on it is what interest adds. Further right is later.
   Move the years and your figure walks there. It is arithmetic with a rate you chose, not a promise. */
import { person, useLook } from "./person.js";
export const worth = (m, have, rate, months) => { const i = rate / 1200, k = (1 + i) ** months; return i ? have * k + m * (k - 1) / i : have + m * months; };
export default {
  id:"grow", title:"Savings over the years", about:"What you put in and what interest adds, as a landscape that grows to the right. Your figure stands where you move it.",
  states:{ "30 years at 3 percent":{ m:90, have:300, rate:3, years:30, at:20 }, "Without interest":{ m:90, have:0, rate:0, years:30, at:10 }, "Two years":{ m:150, have:1000, rate:2, years:2, at:1 } },
  create(env, o) {
    const cv = env.el("canvas", "gr"), x = cv.getContext("2d"); env.host.append(cv); cv.setAttribute("aria-hidden", "true"); let W = 1, H = 1, k = 1, v = { ...o }, to = { ...o }, up = env.reduced ? 1 : 0, run = null;
    function draw() {
      x.setTransform(k, 0, 0, k, 0, 0); const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#B4E0F7"); g.addColorStop(1, "#FFEEDF"); x.fillStyle = g; x.fillRect(0, 0, W, H); x.fillStyle = "#FEC601"; x.beginPath(); x.arc(38, 36, 15, 0, 7); x.fill();
      const N = 60, top = Math.max(1, worth(v.m, v.have, v.rate, v.years * 12)), X = (y) => 14 + y / v.years * (W - 44), Y = (n) => H - 16 - n / top * (H - 104) * up, put = (y) => v.have + v.m * y * 12, all = (y) => worth(v.m, v.have, v.rate, y * 12);
      const area = (f, c) => { x.beginPath(); x.moveTo(0, H); x.lineTo(0, Y(f(0))); for (let i = 0; i <= N; i++) { const y = i / N * v.years; x.lineTo(X(y), Y(f(y))); } x.lineTo(W, Y(f(v.years))); x.lineTo(W, H); x.closePath(); x.fillStyle = c; x.fill(); }; area(all, "#8CC98C"); area(put, "#E9CBA9"); x.beginPath(); for (let i = 0; i <= N; i++) { const y = i / N * v.years; x.lineTo(X(y), Y(put(y))); } x.strokeStyle = "rgba(255,255,255,.75)"; x.lineWidth = 3; x.stroke();
      // trees stand on the hill where interest has made something grow, bigger the more it is
      for (let i = 1; i < 9; i++) { const y = i / 9 * v.years, e = (all(y) - put(y)) / top; if (e < .012) continue; const s = Math.min(1, .3 + e * 2.6) * up, a = X(y), b = Y(all(y)) + 2; x.fillStyle = "#7A4B45"; x.fillRect(a - 1.6 * s, b - 13 * s, 3.2 * s, 13 * s); x.fillStyle = i % 2 ? "#4DA086" : "#5DB08F"; x.beginPath(); x.ellipse(a, b - 21 * s, 10 * s, 12.500 * s, 0, 0, 7); x.fill(); }
      const y = Math.min(v.at, v.years), a = X(y), b = Y(all(y)); x.setLineDash([3, 6]); x.strokeStyle = "rgba(31,42,68,.4)"; x.lineWidth = 2; x.beginPath(); x.moveTo(a, b); x.lineTo(a, H); x.stroke(); x.setLineDash([]); useLook(o.look); person(x, a - 2, b - 22, .3, { smile:1, arm:null, walk:Math.abs(to.at - v.at) > .05 ? 1 : 0, t:v.at * 1.4 });
    }
    function go() { if (env.reduced) { v = { ...to }; draw(); return; } if (run) return; run = env.loop((dt) => { let rest = 0; up = Math.min(1, up + dt / 1.1); for (const q of ["m", "have", "rate", "years", "at"]) { const d = to[q] - v[q]; v[q] += d * Math.min(1, dt * 7); if (Math.abs(d) < Math.max(.004, Math.abs(to[q]) * .001)) v[q] = to[q]; else rest = 1; } draw(); if (!rest && up === 1) { run(); run = null; } }, 40); }
    env.onResize(({ w, h }) => { W = w; H = h; k = Math.min(devicePixelRatio || 1, 2); cv.width = w * k; cv.height = h * k; draw(); }); return { start:go, update(n) { to = { ...n }; go(); } };
  },
};
