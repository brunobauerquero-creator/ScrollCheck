/* The Sunday film: about twenty seconds in your place, made from what you really did this week.
   The week's things are set down again one after the other while one day passes. Then it says goodbye. */
import { can3D } from "./place-light.js";
const cats = ["outside", "social", "calm", "create", "move", "learn"], old = Array.from({ length:16 }, (_, i) => ({ id:"o" + i, cat:cats[(i * 5) % 6], t:"", days:70 - i * 3 }));
const mine = [["A 20 minute walk", "outside", "Monday"], ["Called Mum back", "social", "Tuesday"], ["Your first full song", "create", "Thursday"], ["Order a coffee in Portuguese", "learn", "Saturday"]].map(([t, cat, day], i) => ({ id:"n" + i, cat, t, days:6 - i, day }));
export default {
  id:"week", title:"The Sunday film", about:"Twenty seconds from the person's own week. Each thing lands on the island again with its day, the sun goes down, and it ends.",
  states:{ "Four good things":{ things:[...old, ...mine], items:mine, title:"Your week" }, "One good thing":{ things:[...old, mine[1]], items:[mine[1]], title:"Your week" } },
  create(env, o) {
    const { host, el, esc } = env, items = o.items.slice(-5), more = o.items.length - items.length, still = env.reduced || !can3D(); host.classList.add("wk");
    const pin = el("div", "wk-place"), cap = el("div", "wk-cap"); host.append(pin, cap); cap.setAttribute("aria-live", "polite");
    const say = (a, b) => { cap.innerHTML = `<h2>${esc(a)}</h2>${b ? `<p>${esc(b)}</p>` : ""}`; if (!env.reduced) cap.animate([{ opacity:0, transform:"translateY(8px)" }, { opacity:1, transform:"none" }], { duration:420, easing:"cubic-bezier(.23,1,.32,1)" }); };
    const last = () => [items.length + more === 1 ? "One good thing. It counts." : `${items.length + more} good things.`, o.whole === false ? "That's the last seven days." : "That was your week."];
    function list() { cap.classList.add("list"); cap.innerHTML = `<h2>${esc(o.title)}</h2><ul>${items.map(i => `<li><b>${esc(i.day)}</b> ${esc(i.t)}</li>`).join("")}</ul><p>${last().join(" ")}</p><button class="btn btn-primary">See you out there</button>`; env.on(cap.querySelector("button"), "click", () => env.done({})); }
    if (still) return { start:list };
    const ids = new Set(items.map(i => i.id)), base = o.things.filter(t => !ids.has(t.id)); env.onClean(() => Stage.unmount(pin));
    const STEP = 2900, sun = (k) => .14 + k * .84;
    return { pause:() => Stage.pause(pin), resume:() => Stage.resume(pin), async start() {
      say(o.title, ""); const a = await Stage.mount(pin, "world", { things:base, sky:{ s:sun(0), month:o.month ?? 5, cloud:.4 }, view:"full" }); if (!a) return list(); if (host.dataset.state === "gone") return;
      const N = items.length; let from = 0, to = 0, k = 0; env.loop((dt) => { if (k < 1) { k = Math.min(1, k + dt / 2.2); a.clock(sun(from + (to - from) * k)); } }, 12);
      items.forEach((it, i) => env.after(2300 + i * STEP, () => { from = to; to = (i + 1) / N * .9; k = 0; a.settle(); a.mark(null); a.plant({ id:it.id, cat:it.cat, t:it.t, days:it.days, ...(it.kind ? { kind:it.kind } : {}), ...(it.art ? { art:it.art } : {}) }, null, () => { env.sound.land(); env.buzz(12); }); env.after(500, () => say(it.day, it.t)); }));
      env.after(2300 + N * STEP, () => { from = to; to = 1; k = 0; a.settle(); a.mark(null); a.view("full", 1900); say(...last()); env.sound.soft(); });
      env.after(2300 + N * STEP + 3400, () => env.done({}));
    } };
  },
};
