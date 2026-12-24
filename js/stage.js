/* The stage: one contract for every living part of ScrollWell (the place, players, scenes, films).

   A module file exports { id, title, about, states, create(env, opts) }.
     states   named option sets, so /lab/ can show the module in each of them
     create   builds the module inside env.host and returns { start, pause, resume, update, finish, destroy }, all optional

   A module never calls requestAnimationFrame, setTimeout or addEventListener itself. It uses:
     env.loop(fn, fps)       frames; fn(dt, t) in seconds. Stops when the module is hidden, off screen, paused or gone
     env.after(ms, fn)       a timer that pauses with the module
     env.on(target, type, fn) a listener that is removed with the module
     env.done(result)        the module finished by itself; the host gets a "mod:done" event
     env.reduced             true when the person prefers reduced motion: show the still version
     env.sound, env.buzz, env.say   sound (off until turned on), vibration (if the device has it), screen reader text

   So everything ends, pauses and cleans up, and Stage.stats() can prove it. */
const Stage = (() => {
  const LOADERS = {}, LIVE = new Map();
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let forceReduced = null, held = false;
  const reduced = () => forceReduced ?? motion.matches;
  const define = (id, load) => { LOADERS[id] = load; };

  function makeEnv(host, inst) {
    const env = {
      host, get reduced() { return reduced(); },
      size:() => ({ w:host.clientWidth || 1, h:host.clientHeight || 1 }),
      loop(fn, fps = 60) { const l = { fn, gap:1000 / fps - 2, last:0, t:0 }; inst.loops.add(l); wake(inst); return () => inst.loops.delete(l); },
      after(ms, fn) { const tm = { fn, left:ms, at:0, h:0 }; inst.timers.add(tm); if (running(inst)) arm(inst, tm); return () => { clearTimeout(tm.h); inst.timers.delete(tm); }; },
      on(target, type, fn, o = {}) { target.addEventListener(type, fn, { ...o, signal:inst.abort.signal }); },
      done(result) { if (inst.state === "finished" || inst.state === "gone") return; setState(inst, "finished"); host.dispatchEvent(new CustomEvent("mod:done", { bubbles:true, detail:{ id:inst.id, result } })); },
      emit(type, detail) { host.dispatchEvent(new CustomEvent("mod:" + type, { bubbles:true, detail:{ id:inst.id, ...detail } })); },
      onResize(fn) { const ro = new ResizeObserver(() => fn(env.size())); ro.observe(host); inst.clean.add(() => ro.disconnect()); },
      onClean(fn) { inst.clean.add(fn); },
      onSlow(fn) { inst.onSlow = fn; },
      sound:Sound, buzz, say, el, esc,
    };
    return env;
  }
  const setState = (inst, s) => { inst.state = s; inst.host.dataset.state = s; };
  const running = (i) => !held && !i.paused && i.onScreen && !document.hidden && i.state !== "gone";
  const arm = (i, tm) => { tm.at = performance.now(); tm.h = setTimeout(() => { i.timers.delete(tm); tm.fn(); }, tm.left); };
  function wake(i) {
    if (!running(i)) return;
    for (const tm of i.timers) if (!tm.h) arm(i, tm);
    if (i.raf || !i.loops.size) return;
    const step = (now) => {
      i.raf = 0; if (!running(i)) return;
      for (const l of [...i.loops]) {
        const gap = now - l.last; if (gap < l.gap) continue;
        const dt = l.last ? Math.min(gap, Math.max(100, (l.gap + 2) * 1.6)) / 1000 : 0; // never jumps after a stall, but slow loops keep true time
         l.last = now; l.t += dt;
        // a device that can't keep up: about two seconds at less than 60 % of the wanted pace, measured in time and not in frames, then the module may draw more simply
        if (dt && i.onSlow && l.gap < 40) { const w = 1 - Math.exp(-Math.min(gap, 1000) / 1500); i.pace = (i.pace ?? 1) * (1 - w) + Math.min(1, (l.gap + 2) / gap) * w; if (i.pace < .6 && i.frames > 5) { const f = i.onSlow; i.onSlow = null; i.pace = 1; i.slowed = (i.slowed || 0) + 1; f(() => { i.onSlow = f; }); } }
        const a = performance.now(); l.fn(dt, l.t); i.cost = i.cost * .95 + (performance.now() - a) * .05; i.frames++;
      }
      if (i.loops.size) i.raf = requestAnimationFrame(step);
    };
    i.raf = requestAnimationFrame(step);
  }
  function rest(i) {
    if (i.raf) cancelAnimationFrame(i.raf); i.raf = 0;
    for (const l of i.loops) l.last = 0;
    for (const tm of i.timers) if (tm.h) { clearTimeout(tm.h); tm.h = 0; tm.left = Math.max(0, tm.left - (performance.now() - tm.at)); }
  }
  const settle = (i) => running(i) ? wake(i) : rest(i);
  document.addEventListener("visibilitychange", () => LIVE.forEach(settle));
  const seen = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => { const i = LIVE.get(e.target); if (i) { i.onScreen = e.isIntersecting; settle(i); } }), { rootMargin:"40px" }) : null;

  /* put a module on a host element */
  async function mount(host, id, opts = {}) {
    if (LIVE.has(host)) unmount(host);
    const inst = { id, host, opts, state:"loading", paused:false, onScreen:true, loops:new Set(), timers:new Set(), clean:new Set(), abort:new AbortController(), raf:0, cost:0, frames:0, api:{} };
    LIVE.set(host, inst); setState(inst, "loading");
    try {
      if (!LOADERS[id]) throw new Error(`No module called "${id}". Register it in js/modules.js.`);
      const mod = (await LOADERS[id]()).default;
      if (inst.state === "gone") return null;
      inst.api = mod.create(makeEnv(host, inst), opts) || {};
      setState(inst, "ready"); seen?.observe(host); inst.api.start?.(); if (inst.state === "ready") setState(inst, "running"); settle(inst);
      return inst.api;
    } catch (err) {
      setState(inst, "failed"); console.error(`Module "${id}" could not start:`, err);
      host.dispatchEvent(new CustomEvent("mod:failed", { bubbles:true, detail:{ id } }));
      return null;
    }
  }
  function unmount(host) {
    const i = LIVE.get(host); if (!i) return;
    rest(i); i.api.destroy?.(); i.clean.forEach(f => f()); i.abort.abort(); i.loops.clear(); i.timers.clear(); seen?.unobserve(host);
    setState(i, "gone"); LIVE.delete(host); host.replaceChildren();
  }
  const pause = (host) => { const i = LIVE.get(host); if (i && !i.paused) { i.paused = true; i.api.pause?.(); rest(i); host.dataset.state = "paused"; } };
  const resume = (host) => { const i = LIVE.get(host); if (i?.paused) { i.paused = false; i.api.resume?.(); host.dataset.state = i.state; settle(i); } };
  const api = (host) => LIVE.get(host)?.api || null;
  /* everything rests while the film is on top */
  const hold = (v) => { held = v; LIVE.forEach(settle); };

  /* after the page changed: start modules that appeared, update those that stayed, remove those that left */
  function sync(root = document) {
    for (const host of [...LIVE.keys()]) if (!host.isConnected) unmount(host);
    root.querySelectorAll("[data-mod]").forEach(host => {
      const raw = host.dataset.opts || "{}", i = LIVE.get(host);
      if (i && i.id === host.dataset.mod) { if (i.raw !== raw) { i.raw = raw; i.api.update?.(JSON.parse(raw)); } return; }
      mount(host, host.dataset.mod, JSON.parse(raw)); LIVE.get(host).raw = raw;
    });
  }
  const stats = () => ({ live:LIVE.size, loops:[...LIVE.values()].reduce((a, i) => a + i.loops.size, 0), timers:[...LIVE.values()].reduce((a, i) => a + i.timers.size, 0),
    running:[...LIVE.values()].filter(i => i.raf).length, pace:Object.fromEntries([...LIVE.values()].map(i => [i.id, +(i.pace ?? 1).toFixed(2)])), slowed:Object.fromEntries([...LIVE.values()].filter(i => i.slowed).map(i => [i.id, i.slowed])), cost:Object.fromEntries([...LIVE.values()].map(i => [i.id, +i.cost.toFixed(2)])), frames:Object.fromEntries([...LIVE.values()].map(i => [i.id, i.frames])) });

  /* ---------------------------------------------------------- small shared services */
  /* everything that comes from a person, a file or saved data goes through this before it becomes HTML */
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
  function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  const buzz = (p) => { if ("vibrate" in navigator && !reduced() && navigator.userActivation?.hasBeenActive !== false) try { navigator.vibrate(p); } catch { /* some browsers refuse without a tap, which is fine */ } };
  let sayT = 0;
  const say = (text) => { const n = document.getElementById("live"); if (!n) return; clearTimeout(sayT); n.textContent = ""; sayT = setTimeout(() => { n.textContent = text; }, 60); };

  /* sound: made in code, off until someone turns it on */
  const Sound = (() => {
    let ctx = null, on = false;
    const start = () => { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === "suspended") ctx.resume(); return ctx; };
    const tone = (f, { at = 0, len = .5, vol = .12, type = "sine" } = {}) => {
      if (!on) return; const c = start(), o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
      o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len);
      o.connect(g).connect(c.destination); o.start(t); o.stop(t + len + .05);
    };
    return { get on() { return on; }, set(v) { on = !!v && !!(window.AudioContext || window.webkitAudioContext); if (on) start(); return on; }, tone,
      land() { [392, 523.25, 659.25].forEach((f, i) => tone(f, { at:i * .09, len:1.4, vol:.09 })); tone(98, { len:.35, vol:.2 }); },
      tick(strong) { tone(strong ? 1320 : 880, { len:.06, vol:strong ? .22 : .13, type:"triangle" }); },
      soft() { [523.25, 783.99].forEach((f, i) => tone(f, { at:i * .25, len:2.2, vol:.06 })); } };
  })();
  /* keep the screen on while a player needs to be read, where the browser can */
  let lock = null;
  const awake = async (v) => { try { if (v && "wakeLock" in navigator) lock = await navigator.wakeLock.request("screen"); else { await lock?.release(); lock = null; } } catch { lock = null; } };

  return { define, mount, unmount, pause, resume, hold, api, sync, stats, Sound, buzz, say, awake, el, get reduced() { return reduced(); }, setReduced(v) { forceReduced = v; }, ids:() => Object.keys(LOADERS), load:(id) => LOADERS[id]() };
})();
