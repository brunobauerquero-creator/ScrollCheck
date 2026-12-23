/* The check as a story: your own answer drawn to scale. One dot is one hour, then one day. Scroll, and the same dots become something else.
   Every number is worked out from what the person said, nothing is estimated for them. */
const fmtH = (m) => { const h = Math.floor(m / 60), r = m % 60; return h ? `${h} hour${h > 1 ? "s" : ""}${r ? ` ${r} minutes` : ""}` : `${r} minutes`; };
export function sums(min) { const hoursYear = min * 365 / 60, days = Math.round(hoursYear / 24), back = Math.max(1, Math.round(days / 4)), backHours = Math.round(hoursYear / 4); return { hoursYear:Math.round(hoursYear), days, back, backHours, bits:Math.round(backHours * 4) }; }
export default {
  id:"story", title:"Your hours, drawn to scale", about:"Scroll through your own answer: a day as 24 dots, a year as 365. Then a quarter of it moves over and becomes your place.",
  states:{ "Four hours a day":{ min:240, goal:"Portuguese", why:"boredom" }, "One hour a day":{ min:60, goal:"running", why:"habit" }, "Very little":{ min:15, goal:"guitar" } },
  create(env, o) {
    const { host, el, esc } = env, S = sums(o.min), little = S.days < 6, n = (v) => v.toLocaleString("en"); host.classList.add("st");
    const text = little ? [[`${fmtH(o.min)} a day.`, "That is what you told me. Here is one day, an hour per dot."], ["It hardly shows.", `Over a year it comes to ${S.days < 1 ? "less than a day" : S.days === 1 ? "one day" : `${S.days} days`}. Time is not your problem, so I won't pretend it is.`], ["So let's look at the rest.", `All of these are yours. ${o.goal ? `Some of them could go to ${esc(o.goal)}.` : ""}`]]
      : [[`${fmtH(o.min)} a day.`, "That is what you told me. Here is one day, an hour per dot."], [`${S.days} whole days a year.`, `Each dot is a day now. The coral ones went to the feed, day and night, ${n(S.hoursYear)} hours in all.`], [o.why ? `Mostly out of ${esc(o.why)}.` : "It adds up quietly.", "Not because something is wrong with you. Because nothing better was at hand in that moment. That part is my job."], [`Take back one in four.`, `Not all of it, just ${S.back} of those ${S.days} days. That is ${n(S.backHours)} hours.`], [`Enough for ${n(S.bits)} quarter hours${o.goal ? ` of ${esc(o.goal)}` : ""}.`, "Or walks, or calls, or sleep. They grow into something that stays."]];
    host.innerHTML = `<div class="st-pin"><canvas aria-hidden="true"></canvas></div><div class="st-text">${text.map(([a, b]) => `<section><div><h2>${a}</h2><p>${b}</p></div></section>`).join("")}</div>`;
    const cv = host.querySelector("canvas"), pin = host.querySelector(".st-pin"), x = cv.getContext("2d"), secs = [...host.querySelectorAll("section")], N = 365; let W = 1, H = 1, k = 1, cur = -1, t = 0;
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
      const small = Math.min(W, 460), day = Math.max(1, Math.round(o.min / 60 * 2) / 2);
      dots.forEach((p, i) => {
        if (s === 0) { const on = i < 24, a = (i % 24) / 24 * Math.PI * 2 - Math.PI / 2, R = Math.min(small * .3, H * .2); p.tx = W / 2 + Math.cos(a) * R; p.ty = H * .33 + Math.sin(a) * R; p.tr = on ? small * .031 : 0; p.tc = i < day ? CORAL : QUIET; return; }
        const cols = 19, gap = Math.min(small * .86 / cols, H * .56 / 20), gx = W / 2 + (i % cols - (cols - 1) / 2) * gap, gy = H * .39 + (Math.floor(i / cols) - 9.500) * gap; p.tx = gx; p.ty = gy; p.tr = gap * .36; p.tc = i < S.days ? CORAL : QUIET;
        if (little) { if (s === 2 && i >= S.days) p.tc = [SKY, SUN, GREEN][i % 3]; return; }
        if (s === 2 && i < S.days) { p.pull = 1; } else p.pull = 0;
        if (s === 3) { if (i < S.back) { p.tc = SUN; p.tr = gap * .47; } else if (i < S.days) p.tc = [244, 178, 166]; }
        if (s === 4) { const [ix, iy, c] = island(i, N); p.tx = ix; p.ty = iy; p.tc = c; p.tr = small * .0118; }
      });
    }
    function draw(dt) {
      x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, W, H); const f = env.reduced || !dt ? 1 : 0; let moving = false;
      for (const p of dots) { const q = f || 1 - Math.exp(-dt * (3.4 + p.d * 4.6)); p.x += (p.tx - p.x) * q; p.y += (p.ty - p.y) * q; p.r += (p.tr - p.r) * q; p.c = p.c.map((v, j) => v + (p.tc[j] - v) * q); if (Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y) + Math.abs(p.tr - p.r) > .3) moving = true; if (p.r < .3) continue;
        let ox = 0, oy = 0; if (p.pull && !env.reduced) { ox = Math.sin(t * 1.5 + p.d * 6) * 2.4; oy = Math.sin(t * 2.2 + p.d * 9) * 3.6; moving = true; } if (cur === text.length - 1 && !little && !env.reduced) { oy = Math.sin(t * .9 + p.tx * .02) * 1.6; moving = true; }
        x.fillStyle = `rgb(${p.c.map(Math.round).join()})`; x.beginPath(); x.arc(p.x + ox, p.y + oy, p.r, 0, 7); x.fill(); }
      return moving;
    }
    const see = () => { const mid = pin.getBoundingClientRect().top + H * .8; let s = 0; secs.forEach((q, i) => { if (q.getBoundingClientRect().top < mid) s = i; }); if (s !== cur) { cur = s; aim(s); secs.forEach((q, i) => q.classList.toggle("on", i === s)); if (env.reduced) draw(0); env.emit("step", { part:s }); if (s === secs.length - 1) env.emit("end", {}); } };
    env.onResize(() => { W = pin.clientWidth; H = pin.clientHeight; k = Math.min(devicePixelRatio || 1, 2); cv.width = W * k; cv.height = H * k; aim(Math.max(0, cur)); draw(0); });
    env.on(document, "scroll", see, { capture:true, passive:true });
    return { start() { W = pin.clientWidth; H = pin.clientHeight; aim(0); see(); if (!env.reduced) env.loop((dt) => { t += dt; draw(dt || .016); }, 60); else draw(0); } };
  },
};
