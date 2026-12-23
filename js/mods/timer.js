/* Phone-down mode. The light goes down over exactly the time you chose. Nothing ticks, nothing asks for attention.
   Time is measured by the clock, not by frames, so the phone may sleep. */
const fmt = (d) => d.toLocaleTimeString("en-GB", { hour:"2-digit", minute:"2-digit" });
export default {
  id:"timer", title:"Phone-down mode", about:"A scene that changes slowly instead of a countdown. Turning the phone face down starts it where the device allows.",
  states:{ "Before":{ title:"A 20 minute walk", min:20, line:"No destination needed.", look:["Something yellow", "A sound you like", "The oldest thing on the street"] }, "Running":{ title:"Read 10 pages", min:15, startedAgo:4 }, "Last seconds":{ title:"Read 10 pages", min:15, startedAgo:14.95 }, "Quick demo, 12 seconds":{ title:"Read 10 pages", min:.2, startedAgo:0 } },
  create(env, o) {
    const { host, el, esc } = env, st = { min:o.min, start:o.start || (o.startedAgo != null ? Date.now() - o.startedAgo * 6e4 : 0), down:false };
    const own = o.sky !== "place", box = el("div", "tm" + (own ? " tm-own" : "")); host.append(box);
    const paint = () => { if (own) box.style.setProperty("--p", String(progress())); env.emit("clock", { p:progress(), running:!!st.start }); };
    const progress = () => st.start ? Math.min(1, (Date.now() - st.start) / (st.min * 6e4)) : 0;
    const steps = [5, 10, 15, 20, 30, 45, 60, 90, 120].filter(m => m !== o.min).concat(o.min).sort((a, b) => a - b);
    let stop = null, quiet = null;

    function before() {
      box.innerHTML = `<div class="tm-before"><h2>${esc(o.title)}</h2>${o.line ? `<p>${esc(o.line)}</p>` : ""}
        ${o.look?.length ? `<div class="tm-look"><b>Three things to notice on the way</b><ul>${o.look.map(l => `<li>${esc(l)}</li>`).join("")}</ul></div>` : ""}
        ${o.first ? `<div class="tm-look"><b>Your first two minutes</b><p>${esc(o.first)}</p></div>` : ""}
        <div class="tm-min" role="group" aria-label="How long"><button data-d="-1" aria-label="Less time">${minus}</button><output aria-live="polite">${st.min} min</output><button data-d="1" aria-label="More time">${plus}</button></div>
        <button class="btn btn-primary tm-go">${esc(o.go) || "Start, then put the phone down"}</button><p class="tm-hint tm-true">If the phone locks, I can't ring. The sun will be down when you look.</p>${flip() ? `<p class="tm-hint">${needsAsk ? `<button class="linkbtn tm-ask">Start when I turn the phone over</button>` : "Or just turn your phone over."}</p>` : ""}</div>`;
      box.querySelectorAll("[data-d]").forEach(b => env.on(b, "click", () => { const i = steps.indexOf(st.min), n = steps[Math.min(steps.length - 1, Math.max(0, i + +b.dataset.d))]; st.min = n; box.querySelector("output").textContent = `${n} min`; }));
      env.on(box.querySelector(".tm-go"), "click", begin);
      const ask = box.querySelector(".tm-ask"); if (ask) env.on(ask, "click", async () => { try { const r = await DeviceOrientationEvent.requestPermission(); if (r === "granted") { watch(); ask.replaceWith("Turn your phone over whenever you're ready."); } else ask.replaceWith("That's fine. Use the button."); } catch { ask.replaceWith("That's not possible here. Use the button."); } });
      if (flip() && !needsAsk) watch();
    }
    /* turning the phone over: only offered on touch devices that have the sensor */
    const needsAsk = typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function";
    const flip = () => typeof DeviceOrientationEvent !== "undefined" && matchMedia("(pointer: coarse)").matches;
    let watching = false;
    function watch() { if (watching) return; watching = true; let since = 0; env.on(window, "deviceorientation", (e) => { if (e.beta == null || st.start) return; const over = Math.abs(e.beta) > 150 && Math.abs(e.gamma || 0) < 35; if (!over) { since = 0; return; } since ||= Date.now(); if (Date.now() - since > 600) { env.buzz(30); begin(); } }); }

    function begin() { if (st.start) return; st.start = Date.now(); env.emit("begin", { min:st.min, start:st.start }); during(); }
    function during() {
      const end = new Date(st.start + st.min * 6e4 + (o.offset || 0));
      box.innerHTML = `<div class="tm-during"><p class="tm-until">Until ${fmt(end)}</p><h2>${esc(o.title)}</h2><p class="tm-soft">${esc(o.during) || "Put the phone down. The sun sets when your time is up."}</p><button class="linkbtn tm-early">I'm done already</button></div>`;
      env.on(box.querySelector(".tm-early"), "click", () => { if (!st.down) { st.down = true; stop?.(); quiet?.(); env.done({ early:true }); } });
      env.say(`Started. ${o.title}, until ${fmt(end)}.`);
      stop?.(); quiet?.(); let last = -1;
      const check = () => { const p = progress(); if (Math.abs(p - last) > .0015 || p === 1) { last = p; paint(); } if (p >= 1) { stop?.(); over(); } };
      stop = env.reduced ? every(2000, check) : env.loop(check, 12); check();
      quiet = env.after(7000, () => box.classList.add("quiet"));
      env.on(box, "pointerdown", () => { box.classList.remove("quiet"); quiet?.(); quiet = env.after(5000, () => box.classList.add("quiet")); });
    }
    const every = (ms, fn) => { let off = null; const again = () => { off = env.after(ms, () => { fn(); again(); }); }; again(); return () => off?.(); };
    function over() {
      if (st.down) return; st.down = true; quiet?.(); box.classList.remove("quiet"); env.sound.soft(); env.buzz([60, 120, 60]);
      box.innerHTML = `<div class="tm-during"><h2>The sun is down.</h2><p class="tm-soft">${st.min >= 1 ? `${st.min} minutes, all yours.` : "All yours."} Keep going if you like.</p></div>`; env.say("Your time is up. Keep going if you like.");
      env.done({ min:st.min });
    }
    const minus = `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 12h14" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>`, plus = `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 12h14M12 5v14" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>`;
    return { start() { st.start ? during() : before(); paint(); }, resume() { if (st.start) paint(); }, get minutes() { return st.start ? (Date.now() - st.start) / 6e4 : 0; } };
  },
};
