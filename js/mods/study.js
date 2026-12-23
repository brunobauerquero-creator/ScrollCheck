/* A quiet study companion. Your figure sits and reads next to you, turns a page now and then, and nothing else happens.
   No countdown, no points. When a block is over it stands up and stretches, and you do too. Time runs by the clock, so the phone may sleep. */
import { can3D } from "./place-light.js"; import { makeFigure } from "./figure.js"; import { person, useLook } from "./person.js"; import { Clay, DARKWOOD, CREAM, SUN, WOOD } from "./place-things.js";
import { BoxGeometry, CylinderGeometry, Group, Mesh, SphereGeometry } from "../../vendor/three.js";
const LAB = { things:["learn", "outside", "outside", "practical", "learn", "calm", "focus"].map((cat, i) => ({ id:"s" + i, cat, t:"", days:60 - i * 5 })), sky:{ s:.35, month:9, cloud:.4 } }, B = (f = 25, r = 5) => [{ k:"focus", min:f, t:"Confidence intervals", sub:"Statistics II", how:"Start with a blank page. Write down everything you remember, then open your notes and check." }, { k:"rest", min:r }, { k:"focus", min:f, t:"Hypothesis tests", sub:"Statistics II", how:"Read it once, slowly. Then close your notes and write down what you remember." }];
const READ = { t:9, h:34, ua:[30, 27], la:[79, 74], ul:[87, 86], ll:[87, 86], bend:3, f:["up", "up"] }, UP = { t:0, h:0, ua:[170, -170], la:[177, -177], ul:[6, -6], ll:[3, -3], bend:0, front:true }, LOOSE = { t:0, h:0, ua:[12, -12], la:[7, -7], ul:[6, -6], ll:[3, -3], bend:0, front:true };
const mix = (a, b, k) => Object.fromEntries(Object.keys(b).map(n => [n, typeof b[n] === "number" ? (a[n] ?? 0) + (b[n] - (a[n] ?? 0)) * k : Array.isArray(b[n]) && typeof b[n][0] === "number" ? b[n].map((v, i) => (a[n]?.[i] ?? v) + (v - (a[n]?.[i] ?? v)) * k) : b[n]]));
const IDEAS = ["Stand up and look at something far away.", "Get yourself a glass of water.", "Open a window for a moment.", "Roll your shoulders, slowly.", "Walk to the other room and back."];
export default {
  id:"study", title:"Study companion", about:"Focus blocks with breaks. Your figure reads quietly beside you and stands up when it's time for a break. The screen grows calm by itself, and one question after each block tells the plan how well it sat.",
  states:{ "Focus":{ blocks:B(), place:LAB }, "Break":{ blocks:B(.05, 5), place:LAB }, "Quick run, seconds":{ blocks:B(.12, .1), place:LAB }, "Drawn, without 3D":{ blocks:B() } },
  create(env, o) {
    const { host, el, esc } = env, L = o.blocks, deep = !!o.place && can3D(); let i = 0, from = 0, mode = "focus", asked = null, gone = 0, quiet = null, man = null, world = null, set = null, page = null, t = 0, stand = 0, over = false, was = true; host.classList.add("sd");
    host.innerHTML = `<div class="sd-stage">${deep ? `<div class="sd-world"></div>` : "<canvas></canvas>"}</div><div class="sd-veil"></div><div class="sd-ui" aria-live="polite"></div><div class="sd-arc" aria-hidden="true"><i></i></div>`;
    const ui = host.querySelector(".sd-ui"), cv = host.querySelector("canvas"), pin = host.querySelector(".sd-world"), arc = host.querySelector(".sd-arc");
    const last = () => !L.slice(i + 1).some(b => b.k === "focus"), len = () => L[i].min * 6e4, done = () => Math.min(1, (Date.now() - from) / len());
    const calm = () => { quiet?.(); host.classList.remove("calm"); quiet = env.after(11000, () => { if (mode === "focus") host.classList.add("calm"); }); };
    const btn = (k, l, c = "btn-primary") => `<button class="btn ${c}" data-s="${k}">${l}</button>`;
    function focus() { mode = "focus"; from = Date.now(); const b = L[i], n = L.filter(x => x.k === "focus").length, at = L.slice(0, i + 1).filter(x => x.k === "focus").length; ui.innerHTML = `<p class="sd-k">${esc(b.sub || "")}${n > 1 ? `${b.sub ? ", " : ""}part ${at} of ${n}` : ""}</p><h2>${esc(b.t)}</h2><p class="sd-how">${esc(b.how || "")}</p><button class="linkbtn" data-s="early">Break now</button>`; calm(); env.say(`${b.t}. ${b.min} minutes.`); }
    /* one question, while the break has already begun */
    function ask() { const b = L[i]; asked = b; gone += done() * b.min; mode = "ask"; host.classList.remove("calm"); quiet?.(); env.sound.soft?.(); env.buzz([40, 80, 40]); const end = last(); if (!end) { i++; from = Date.now(); }
      if (!b.topic && !b.sub) return end ? finish() : rest(); ui.innerHTML = `<p class="sd-k">${end ? "That was the last part" : "Break"}</p><h2>How well did it sit?</h2><p class="sd-how">${esc(b.t)}</p><div class="sd-rate">${["Shaky", "Okay", "Solid"].map((l, j) => `<button class="btn btn-ghost" data-r="${j}">${l}</button>`).join("")}</div><button class="linkbtn" data-r="">Skip</button>`; env.say("Time is up. How well did it sit?"); }
    function rest() { mode = "rest"; ui.innerHTML = `<p class="sd-k">Break, ${L[i].min} ${L[i].min === 1 ? "minute" : "minutes"}</p><h2>${esc(IDEAS[(i + new Date().getDate()) % IDEAS.length])}</h2><p class="sd-how">The phone can stay here.</p><button class="linkbtn" data-s="go">I'm ready again</button>`; }
    function ready() { mode = "ready"; env.sound.soft?.(); env.buzz(30); ui.innerHTML = `<p class="sd-k">Whenever you're ready</p><h2>${esc(L[i + 1]?.t || "On we go")}</h2><p class="sd-how">No hurry. Enough for today is fine too.</p><div class="sd-rate">${btn("go", "Go on")}${btn("stop", "Enough for today", "btn-ghost")}</div>`; }
    function finish() { if (over) return; over = true; quiet?.(); env.done({ min:Math.max(1, Math.round(gone)) }); }
    env.on(host, "pointerdown", () => { if (mode === "focus") calm(); });
    env.on(host, "click", (e) => {
      const r = e.target.closest("[data-r]"), b = e.target.closest("[data-s]")?.dataset.s; if (r) { env.emit("rate", { s:asked.s, topic:asked.topic, lv:r.dataset.r === "" ? null : +r.dataset.r }); return L[i].k === "rest" ? rest() : finish(); }
      if (b === "early") ask(); else if (b === "go") { if (L[i].k === "rest") i++; focus(); } else if (b === "stop") finish();
    });
    function tick() { const p = done(); arc.style.setProperty("--p", p.toFixed(4)); if (p < 1) return; if (mode === "focus") ask(); else if (mode === "rest") ready(); }
    /* the figure, a low table, a book */
    function build() {
      set = new Group(); man = makeFigure({ mat:false, look:o.look }); set.add(man.root); const c = new Clay(), k = .0082;
      c.add(new BoxGeometry(2.5, .03, 1), "#FFE1DB", { y:.015 }).add(new BoxGeometry(.62, .05, .8), WOOD, { x:.03, y:.35 }); for (const [x, z] of [[-.24, .34], [.3, .34], [-.24, -.34], [.3, -.34]]) c.add(new CylinderGeometry(.025, .03, .34, 7), DARKWOOD, { x, y:.17, z });
      c.add(new BoxGeometry(.15, .018, .24), CREAM, { x:-.055, y:.39, rz:-.12 }).add(new BoxGeometry(.15, .018, .24), "#FFFFFF", { x:.095, y:.39, rz:.12 }).add(new CylinderGeometry(.045, .038, .09, 12), SUN, { x:.22, y:.42, z:-.27 }).add(new SphereGeometry(.03, 8, 6), "#7A4B45", { x:.22, y:.46, z:-.27, sy:.3 });
      const m = new Mesh(c.build(), world.clay); m.castShadow = m.receiveShadow = true; set.add(m); const pg = new Clay().add(new BoxGeometry(.14, .004, .22), "#FFFDF6", { x:.07 }); page = new Mesh(pg.build(), world.clay); page.position.set(.02, .4, 0); set.add(page); env.onClean(() => { m.geometry.dispose(); page.geometry.dispose(); man.dispose(); }); world.stand(set); set.rotation.y -= .5; pose(0); world.shadow();
    }
    function pose(dt) {
      const want = mode === "focus" ? 0 : 1; stand = env.reduced ? want : stand + Math.max(-dt / 1.4, Math.min(dt / 1.4, want - stand)); const b = Math.sin(t * .9), sit = { ...READ, bend:3 + b * .8, h:34 + b * 1.2 + Math.sin(t * .13) * 3, t:9 + b * .5 };
      const k = .5 - Math.cos(t * .5) / 2, up = mix(LOOSE, UP, k * k * (3 - 2 * k)); up.t = Math.sin(t * .25) * 7 * k; up.front = true; const show = stand < .5; man.pose(show ? sit : up, 1); man.root.position.set(show ? 0 : .12, 0, show ? 0 : -.95); if (show !== was) { was = show; world.closer(show ? 0 : -.5); } man.root.scale.y = .0082 * (stand > 0 && stand < 1 ? 1 - Math.sin(stand * Math.PI) * .12 : 1); // changes over in one soft dip
      man.root.rotation.y = show ? 0 : .5; const q = (t % 47) / 1.6; page.rotation.z = show && q < 1 ? .1 + (Math.PI - .2) * (q * q * (3 - 2 * q)) : .1; page.visible = show;
    }
    function flat() { const w = host.clientWidth || 320, h = host.querySelector(".sd-stage").clientHeight || 320, k = Math.min(devicePixelRatio || 1, 2), x = cv.getContext("2d"); cv.width = w * k; cv.height = h * k; x.setTransform(k, 0, 0, k, 0, 0); x.fillStyle = "#CFE6F2"; x.fillRect(0, 0, w, h); x.fillStyle = "#F6DFC6"; x.fillRect(0, h * .72, w, h); useLook(o.look); const s = Math.min(1.7, h / 230); x.fillStyle = "#A9705A"; x.fillRect(w / 2 - 34 * s, h * .72 - 3 * s, 80 * s, 6 * s); person(x, w / 2 - 14 * s, h * .72 - 16 * s, s, { sit:true, look:mode === "focus" ? .6 : 0, smile:1 }); if (mode === "focus") { x.fillStyle = "#fff"; x.save(); x.translate(w / 2 + 34 * s, h * .72 - 66 * s); x.rotate(-.25); x.fillRect(-13 * s, -9 * s, 26 * s, 18 * s); x.fillStyle = "#FF6F59"; x.fillRect(-13 * s, -9 * s, 3 * s, 18 * s); x.restore(); } }
    if (!deep) env.onResize(flat); env.onClean(() => { if (pin) Stage.unmount(pin); });
    return { pause:() => pin && Stage.pause(pin), resume() { if (pin) Stage.resume(pin); tick(); }, result:() => ({ min:Math.max(1, Math.round(gone + (mode === "focus" ? done() * L[i].min : 0))) }), get mode() { return mode; },
      start() {
        focus(); const every = (ms, f) => env.after(ms, () => { f(); if (!over) every(ms, f); }); every(L[0].min < 1 ? 250 : 1000, () => { tick(); if (!deep && flat.m !== mode) { flat.m = mode; flat(); } });
        if (!deep) return flat(); Stage.mount(pin, "world", { ...o.place, view:"now", scene:"figure", at:.36, room:1 }).then(a => { if (!a) return; world = a; build(); }); let sh = 0;
        env.loop((dt) => { t += dt; if (!man) return; pose(dt); if ((sh += dt) > .25) { sh = 0; world.shadow(); } if (env.reduced) world.kick(); }, 20);
      } };
  },
};
