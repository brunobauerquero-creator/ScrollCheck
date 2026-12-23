/* The check as a story: your own day drawn to scale, and what one quarter hour of it can become.
   The sum over a whole year is there for anyone who asks, never pushed.
   Every number is worked out from what the person said, nothing is estimated for them. */
import { can3D } from "./place-light.js";
const fmtH = (m) => { const h = Math.floor(m / 60), r = m % 60; return h ? `${h} hour${h > 1 ? "s" : ""}${r ? ` ${r} minutes` : ""}` : `${r} minutes`; };
export function sums(min) { const hoursYear = min * 365 / 60, days = Math.round(hoursYear / 24), quarter = Math.round(15 * 365 / 60); return { hoursYear:Math.round(hoursYear), days, quarter }; }
export default {
  id:"story", title:"Your hours, drawn to scale", about:"Scroll through your own answer: a day as 24 dots, one quarter hour of it, and what that becomes in a year. The whole year is one tap away for anyone who wants it.",
  states:{ "Four hours a day":{ min:240, goal:"Portuguese", why:"boredom" }, "One hour a day":{ min:60, goal:"running", why:"habit" }, "Very little":{ min:15, goal:"guitar" } },
  create(env, o) {
    const { host, el, esc } = env, S = sums(o.min), little = S.days < 6, n = (v) => v.toLocaleString("en"); host.classList.add("st");
    const goal = o.goal ? esc(o.goal) : "", WHY = { boredom:"Mostly out of boredom, you said. Nothing better was at hand, and that part is my job.", "pure habit":"Mostly out of habit, you said. Your thumb knows the way, so I try to be quicker.", "feeling lonely":"Mostly when you feel alone, you said. I'll look for real people with you.", stress:"Mostly out of stress, you said. You needed a break. I'll keep better ones ready.", "fear of missing out":"Mostly so you don't miss anything, you said. I'll show you what's happening near you.", "looking for ideas":"Mostly for ideas, you said. I have a few that end." };
    const text = [[`${fmtH(o.min)} a day.`, little ? "That's not much. Time is not your problem, so I won't pretend it is. An hour per dot, one whole day." : `One whole day, an hour per dot. ${WHY[o.why] || ""}`],
      ["Now take one quarter hour.", "The yellow piece. Not the whole coral part, just this much."],
      [`Every day, that's ${S.quarter} hours in a year.`, `One dot is one hour again.${goal ? ` ${S.quarter} hours of ${goal}, for example.` : ""} Or of walks, calls and sleep.`],
      ["And it stays.", `Every good thing puts something on your island.${little ? "" : ` <button class="linkbtn st-year">Show me my whole year too</button>`}`]];
    host.innerHTML = `<div class="st-pin"><canvas aria-hidden="true"></canvas><div class="st-world"></div></div><div class="st-text">${text.map(([a, b]) => `<section><div><h2>${a}</h2><p>${b}</p></div></section>`).join("")}</div>`;
    const cv = host.querySelector("canvas"), pin = host.querySelector(".st-pin"), x = cv.getContext("2d"), secs = [...host.querySelectorAll("section")], N = 365; let W = 1, H = 1, k = 1, cur = -1, t = 0, year = false;
    const dots = Array.from({ length:N }, (_, i) => ({ x:0, y:0, r:0, c:[230, 216, 226], tx:0, ty:0, tr:0, tc:[230, 216, 226], d:(i * 37 % 100) / 100 }));
    const CORAL = [255, 111, 89], QUIET = [214, 202, 220], SKY = [102, 199, 244], SUN = [254, 198, 1], GREEN = [77, 160, 134], INK = [31, 42, 68], CREAM = [255, 255, 255], SAND = [249, 214, 180];
    /* the shape the days grow into: a small island with a tree, a house and a boat */
    function island(i, m) {
      const u = (i + .5) / m, P = (px, py, c) => [W / 2 + px * Math.min(W, 460) / 400, H * .4 + py * Math.min(W, 460) / 400, c]; const a = i * 2.39996;
      if (u < .34) { const q = u / .34, r = Math.sqrt(q); return P(Math.cos(a) * r * 38 - 62, Math.sin(a) * r * 38 - 78, GREEN); } if (u < .4) return P(-62, -42 + (u - .34) / .06 * 56, [122, 75, 69]);
      if (u < .52) { const q = (u - .4) / .12, row = Math.floor(q * 4), col = (q * 4 % 1) * 5; return P(26 + col * 11, -24 + row * 11, CREAM); } if (u < .6) { const q = (u - .52) / .08, row = Math.floor(q * 5); return P(48 + ((q * 5 % 1) * 1.2 - .5) * (8 + row * 15), -68 + row * 8.4, CORAL); }
      if (u < .86) { const q = (u - .6) / .26, r = Math.sqrt(q); return P(Math.cos(a) * r * 142, 34 + Math.sin(a) * r * 15, SAND); } if (u < .95) { const q = (u - .86) / .09; return P(132 + (q * 6 % 1) * 34 * (1 - Math.floor(q * 6) / 7), 40 - Math.floor(q * 6) * 9, SUN); } return P(122 + (u - .95) / .05 * 52, 54, CORAL);
    }
    function aim(s) {
      const small = Math.min(W, 460), day = Math.max(.25, Math.round(o.min / 15) / 4);
      dots.forEach((p, i) => {
        p.pull = 0; p.part = 0; p.frac = 0;
        if (s <= 1) { const a = (i % 24) / 24 * Math.PI * 2 - Math.PI / 2, R = Math.min(small * .3, H * .165); p.tx = W / 2 + Math.cos(a) * R; p.ty = H * (s ? .32 : .25) + Math.sin(a) * R; p.tr = i < 24 ? R * .098 : 0; p.tc = i < day ? CORAL : QUIET; if (s === 0 && i < day && !little) p.pull = 1; p.frac = i < day && i + 1 > day ? day - i : 0; if (s === 1) { if (i === 0) { p.part = 1; p.tr = R * .2; } else if (i < day) p.tc = [244, 178, 166]; } return; }
        if (s === 2) { const cols = 13, gap = Math.min(small * .78 / cols, H * .5 / 8), n2 = S.quarter; p.tx = W / 2 + (i % cols - (cols - 1) / 2) * gap; p.ty = H * .34 + (Math.floor(i / cols) - (n2 / cols - 1) / 2) * gap; p.tr = i < n2 ? gap * .37 : 0; p.tc = SUN; return; }
        if (year) { const cols = 19, gap = Math.min(small * .86 / cols, H * .56 / 20); p.tx = W / 2 + (i % cols - (cols - 1) / 2) * gap; p.ty = H * .36 + (Math.floor(i / cols) - 9.500) * gap; p.tr = gap * .36; p.tc = i < S.days ? CORAL : QUIET; return; }
        const [ix, iy, c] = island(i, N); p.tx = ix; p.ty = iy; p.tc = c; p.tr = small * .0118;
      });
    }
    function draw(dt) {
      x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, W, H); const f = env.reduced || !dt ? 1 : 0; let moving = false;
      for (const p of dots) { const q = f || 1 - Math.exp(-dt * (3.4 + p.d * 4.6)); p.x += (p.tx - p.x) * q; p.y += (p.ty - p.y) * q; p.r += (p.tr - p.r) * q; p.c = p.c.map((v, j) => v + (p.tc[j] - v) * q); if (Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y) + Math.abs(p.tr - p.r) > .3) moving = true; if (p.r < .3) continue;
        let ox = 0, oy = 0; if (p.pull && !env.reduced) { ox = Math.sin(t * 1.5 + p.d * 6) * 2.4; oy = Math.sin(t * 2.2 + p.d * 9) * 3.6; moving = true; } if (cur === text.length - 1 && !year && !env.reduced) { oy = Math.sin(t * .9 + p.tx * .02) * 1.6; moving = true; }
        x.fillStyle = `rgb(${p.c.map(Math.round).join()})`; x.beginPath(); x.arc(p.x + ox, p.y + oy, p.r, 0, 7); x.fill(); if (p.frac && p.r > 2) { x.fillStyle = "rgb(214,202,220)"; x.beginPath(); x.moveTo(p.x + ox, p.y + oy); x.arc(p.x + ox, p.y + oy, p.r + .5, -Math.PI / 2 + p.frac * Math.PI * 2, Math.PI * 1.5); x.fill(); } if (p.part) { x.fillStyle = "rgb(254,198,1)"; x.beginPath(); x.moveTo(p.x, p.y); x.arc(p.x, p.y, p.r, -Math.PI / 2, 0); x.fill(); } }
      return moving;
    }
    /* the last step is not a drawing of an island but the person's own */
    const wbox = host.querySelector(".st-world"); let up = false; env.onClean(() => Stage.unmount(wbox));
    const show = async () => { const want = cur === text.length - 1 && !year && !!o.place; if (want && !up && can3D()) { up = true; await Stage.mount(wbox, "world", { ...o.place, view:"now" }); Stage.api(wbox)?.fit(.33, pin.clientHeight * .36); } if (up) { want ? Stage.resume(wbox) : Stage.pause(wbox); } wbox.classList.toggle("on", want && up); };
    const see = () => { const mid = pin.getBoundingClientRect().top + H * .8; let s = 0; secs.forEach((q, i) => { if (q.getBoundingClientRect().top < mid) s = i; }); if (s !== cur) { cur = s; aim(s); secs.forEach((q, i) => q.classList.toggle("on", i === s)); show(); if (env.reduced) draw(0); env.emit("step", { part:s }); if (s === secs.length - 1) env.emit("end", {}); } };
    { const b = host.querySelector(".st-year"); if (b) env.on(b, "click", () => { year = !year; b.textContent = year ? "Back to the island" : "Show me my whole year too"; b.closest("div").querySelector("h2").textContent = year ? `${S.days} days of it.` : "And it stays."; b.closest("p").firstChild.textContent = year ? `A dot is a day now. ${fmtH(o.min)} a day come to ${n(S.hoursYear)} hours a year, or ${S.days} whole days. That's information, not a verdict. ` : "Every good thing puts something on your island. "; aim(cur); show(); if (env.reduced) draw(0); }); }
    env.onResize(() => { W = pin.clientWidth; H = pin.clientHeight; k = Math.min(devicePixelRatio || 1, 2); cv.width = W * k; cv.height = H * k; aim(Math.max(0, cur)); draw(0); });
    env.on(document, "scroll", see, { capture:true, passive:true });
    return { pause:() => up && Stage.pause(wbox), resume:() => show(), start() { W = pin.clientWidth; H = pin.clientHeight; aim(0); see(); if (!env.reduced) env.loop((dt) => { t += dt; draw(dt || .016); }, 60); else draw(0); } };
  },
};
