/* The look editor. Everything here is optional: the figure works without it, and every choice can be changed or taken back.
   On top the figure on the person's own beach, below plain choices. It answers at once and never asks why. */
import { can3D } from "./place-light.js"; import { makeFigure } from "./figure.js"; import { person, useLook } from "./person.js";
import { BEARD, BUILD, CLOTH, HAIR, HAIRCOLOR, LEGS, SKIN, START, TOP, clean } from "./looks.js";
const LAB = { things:["social", "outside", "outside", "practical", "learn", "move"].map((cat, i) => ({ id:"k" + i, cat, t:"", days:60 - i * 5 })), sky:{ s:.3, month:5, cloud:.4 } };
const STAND = { t:0, h:0, ua:[11, -11], la:[5, -5], ul:[5, -5], ll:[2, -2], bend:0, front:true };
const PARTS = [["Body", [["skin", "Skin tone", SKIN], ["build", "Build", BUILD]]], ["Hair", [["hair", "Hair", HAIR], ["hairColor", "Hair colour", HAIRCOLOR], ["beard", "Beard", BEARD], ["glasses", "Glasses", ["Without", "With"]]]], ["Clothes", [["top", "Top", TOP], ["topColor", "Colour of the top", CLOTH], ["legs", "Trousers", LEGS], ["legsColor", "Colour of the trousers", CLOTH]]]];
export default {
  id:"look", title:"Make it look like you", about:"An optional editor for the small person: skin, build, hair, glasses, beard and clothes, shown at once on your own beach. Drag to turn the figure.",
  states:{ "Start look":{ place:LAB }, "A chosen look":{ place:LAB, look:{ skin:5, hair:"curls", hairColor:1, glasses:true, topColor:1, legsColor:3 }, part:1 }, "Drawn, without 3D":{} },
  create(env, o) {
    const { host, el } = env, deep = !!o.place && can3D(); let L = clean(o.look), part = o.part || 0, man = null, world = null, ry = 0, spin = 0, near = 0, t = 0, drag = null; host.classList.add("lk");
    host.innerHTML = `<div class="lk-stage" tabindex="0" role="img" aria-label="Your figure. Use the arrow keys to turn it."></div><div class="lk-panel"><div class="segc" role="group" aria-label="What to change">${PARTS.map(([n], i) => `<button data-p="${i}">${n}</button>`).join("")}</div><div class="lk-opts"></div></div>`;
    const stage = host.querySelector(".lk-stage"), opts = host.querySelector(".lk-opts"), cv = deep ? null : el("canvas"), pin = deep ? el("div", "lk-world") : null; stage.append(deep ? pin : cv);
    const value = (k) => k === "glasses" ? +L.glasses : L[k], entries = (list) => Array.isArray(list) ? list.map((v, i) => [i, v]) : Object.entries(list);
    function draw() { // the drawn version, for browsers without 3D
      const w = stage.clientWidth || 300, h = stage.clientHeight || 300, k = Math.min(devicePixelRatio || 1, 2), x = cv.getContext("2d"); cv.width = w * k; cv.height = h * k; x.setTransform(k, 0, 0, k, 0, 0); x.fillStyle = "#CFEBFA"; x.fillRect(0, 0, w, h); x.fillStyle = "#FCE5CB"; x.fillRect(0, h * .84, w, h); useLook(L); person(x, w / 2 - 8, h * .84 - h * .0042 * 78, h * .0042, { smile:1, arm:null });
    }
    function build() { if (!deep) return draw(); if (!world) return; const was = man; man = makeFigure({ mat:false, look:L }); man.pose(STAND, 1); world.stand(man.root); const base = man.root.rotation.y; man.base = base; man.root.rotation.y = base + ry; if (was) { was.root.removeFromParent(); was.dispose(); } world.shadow(); if (env.reduced) world.kick(); }
    function panel() {
      host.querySelectorAll("[data-p]").forEach((b, i) => b.setAttribute("aria-pressed", String(i === part)));
      opts.innerHTML = PARTS[part][1].map(([k, name, list]) => { const sw = Array.isArray(list) && list[0][0] === "#"; return `<div class="lk-row" role="group" aria-label="${name}"><p>${name}</p><div class="${sw ? "lk-sw" : "lk-ch"}">${entries(list).map(([v, n], i) => sw ? `<button data-k="${k}" data-v="${v}" aria-pressed="${value(k) === v}" aria-label="${name} ${i + 1} of ${list.length}" style="--c:${n}"></button>` : `<button class="pick" data-k="${k}" data-v="${v}" aria-pressed="${String(value(k)) === String(v)}">${n}</button>`).join("")}</div></div>`; }).join("");
    }
    env.on(host, "click", (e) => {
      const p = e.target.closest("[data-p]"), b = e.target.closest("[data-k]"); if (p) { part = +p.dataset.p; near = [0, 1, 0][part]; panel(); world?.closer(near); return; } if (!b) return;
      const k = b.dataset.k, v = b.dataset.v; L = clean({ ...L, [k]:k === "glasses" ? v === "1" : /^\d+$/.test(v) ? +v : v }); opts.querySelectorAll(`[data-k="${k}"]`).forEach(q => q.setAttribute("aria-pressed", String(q === b))); env.buzz(6); build(); env.emit("change", { look:L });
    });
    env.on(stage, "pointerdown", (e) => { drag = { id:e.pointerId, x:e.clientX }; stage.setPointerCapture(e.pointerId); }); env.on(stage, "pointermove", (e) => { if (!drag || drag.id !== e.pointerId) return; ry += (e.clientX - drag.x) * .012; spin = (e.clientX - drag.x) * .25; drag.x = e.clientX; turn(); }); for (const q of ["pointerup", "pointercancel"]) env.on(stage, q, () => { drag = null; });
    env.on(stage, "keydown", (e) => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { ry += e.key === "ArrowLeft" ? -.35 : .35; turn(); e.preventDefault(); } });
    const turn = () => { if (man) { man.root.rotation.y = man.base + ry; world.shadow(); if (env.reduced) world.kick(); } };
    env.onClean(() => { if (pin) Stage.unmount(pin); man?.dispose(); }); if (!deep) env.onResize(draw);
    return { pause:() => pin && Stage.pause(pin), resume:() => pin && Stage.resume(pin), reset() { L = clean(START); panel(); build(); env.emit("change", { look:null }); }, get look() { return L; },
      start() { panel(); near = part === 1 ? 1 : 0; if (!deep) { draw(); return; } Stage.mount(pin, "world", { ...o.place, view:"now", scene:"figure", at:.52, room:1 }).then(a => { if (!a) return; world = a; a.closer(near); build(); });
        if (!env.reduced) env.loop((dt) => { t += dt; if (!man || drag) return; ry += spin * dt; spin *= Math.exp(-dt * 3); man.pose({ ...STAND, h:Math.sin(t * .7) * 2.500, ua:[11 + Math.sin(t * 1.4) * 1.2, -11 - Math.sin(t * 1.4) * 1.2] }, 1); man.root.rotation.y = man.base + ry + Math.sin(t * .35) * .12; world.shadow(); }, 30); } };
  },
};
