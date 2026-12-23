/* The finish. Press and hold: a light gathers under your thumb, then it leaves your hand and lands in your place.
   A keyboard or screen reader press does the same at once. */
export default {
  id:"hold", title:"The finish", about:"Press and hold until the light lands in your place. Letting go early costs nothing: it waits.",
  states:{ "Ready":{ label:"Press and hold to set it down", thing:"a tree" }, "House":{ label:"Press and hold to set it down", thing:"a house with the light on" } },
  create(env, o) {
    const { host, el, esc } = env, NEED = .85, box = el("div", "hold", `<button class="hold-b" aria-label="Set down ${esc(o.thing) || "it"} in your place"><span class="hold-glow"></span><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="hold-t" cx="60" cy="60" r="52"/><circle class="hold-r" cx="60" cy="60" r="52" pathLength="1"/></svg><span class="hold-seed"></span></button><p class="hold-l">${esc(o.label) || "Press and hold"}</p>`);
    host.append(box); const b = box.querySelector("button"), ring = box.querySelector(".hold-r"), glow = box.querySelector(".hold-glow"), seed = box.querySelector(".hold-seed");
    let p = 0, held = false, fired = false, buzzed = 0;
    const set = () => { ring.style.strokeDashoffset = String(1 - p); glow.style.transform = `scale(${1 + p * 1.15})`; glow.style.opacity = String(.25 + p * .75); seed.style.transform = `scale(${1 - p * .28})`; };
    function fire() {
      if (fired) return; fired = true; p = 1; set(); env.buzz([18, 40, 60]); box.classList.add("sent");
      const r = b.getBoundingClientRect(), go = () => env.done({ x:r.left + r.width / 2, y:r.top + r.height / 2 });
      if (env.reduced) return go();
      seed.animate([{ transform:"scale(.72)", offset:0 }, { transform:"translateY(14px) scale(.9)", offset:.22, easing:"cubic-bezier(.5,0,.2,1)" }, { transform:"translateY(-62vh) scale(.32)", opacity:0, offset:1 }], { duration:560, fill:"forwards" });
      env.after(430, go);
    }
    env.on(b, "pointerdown", (e) => { if (e.button) return; held = true; b.setPointerCapture?.(e.pointerId); env.buzz(10); });
    for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) env.on(b, t, () => { held = false; });
    env.on(b, "contextmenu", (e) => e.preventDefault());
    env.on(b, "click", (e) => { if (e.detail === 0) fire(); });          // keyboard, switch control, screen reader
    return { start() { set(); env.loop((dt) => { if (fired) return; const was = p; p = held ? Math.min(1, p + dt / NEED) : Math.max(0, p - dt / .28); if (p !== was) set(); if (held && p - buzzed > .25) { buzzed = p; env.buzz(8 + p * 14); } if (!held) buzzed = 0; if (p >= 1) fire(); }); } };
  },
};
