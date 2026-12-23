/* Practice company for any instrument: a beat you can see, sound if you want it, and the shapes for your fingers. It ends after the time you planned. */
const G = { Em:[0, 2, 2, 0, 0, 0], G:[3, 2, 0, 0, 0, 3], D:[-1, -1, 0, 2, 3, 2], C:[-1, 3, 2, 0, 1, 0], Am:[-1, 0, 2, 2, 1, 0] }, U = { C:[0, 0, 0, 3], Am:[2, 0, 0, 0], F:[2, 0, 1, 0], G:[0, 2, 3, 2] };
const P = { C:[0, 4, 7], F:[5, 9, 12], G:[7, 11, 14], Am:[9, 12, 16] };
const KIT = {
  guitar:{ kind:"fret", shapes:G, songs:[["Em", "G"], ["G", "D"], ["Em", "C", "G", "D"], ["Am", "C", "G", "D"]] }, ukulele:{ kind:"fret", shapes:U, songs:[["C", "Am"], ["C", "Am", "F", "G"]] }, piano:{ kind:"keys", shapes:P, songs:[["C", "G"], ["C", "F", "G", "C"], ["C", "G", "Am", "F"]] },
};
export default {
  id:"beat", title:"Beat and shapes", about:"A swinging beat with chord shapes for guitar, ukulele and piano, or just the pulse for everything else. Sound is off until you turn it on.",
  states:{ "Guitar":{ inst:"guitar", min:15 }, "Piano":{ inst:"piano", min:15 }, "Any instrument":{ inst:"violin", min:10, title:"Slow practice of the hardest part" }, "Ten seconds left":{ inst:"guitar", min:.17 } },
  create(env, o) {
    const { host } = env, kit = KIT[o.inst], total = (o.min || 10) * 60; host.classList.add("bt");
    let bpm = 60, song = 0, beat = -1, bar = 0, ph = 0, on = false, spent = 0, over = false;
    host.innerHTML = `<div class="bt-shapes ${kit ? "" : "none"}"></div><div class="bt-pend" aria-hidden="true"><svg viewBox="0 0 300 170"><path class="bt-arc" d="M40 118 A150 150 0 0 1 260 118"/><g class="bt-arm"><path d="M150 168 V44"/><circle cx="150" cy="44" r="19"/></g><circle cx="150" cy="168" r="9" fill="#1F2A44"/></svg><div class="bt-dots"><i></i><i></i><i></i><i></i></div></div>
      <div class="bt-ctl"><button class="iconbtn" data-b="-5" aria-label="Slower">${M}</button><output aria-live="polite">60 beats a minute</output><button class="iconbtn" data-b="5" aria-label="Faster">${PL}</button></div>
      <button class="btn btn-primary bt-go">Start the beat</button><p class="bt-note">Slow enough that it sounds good. Speed comes by itself.</p><div class="bt-time" aria-hidden="true"><b></b></div>`;
    const arm = host.querySelector(".bt-arm"), dots = [...host.querySelectorAll(".bt-dots i")], box = host.querySelector(".bt-shapes"), out = host.querySelector("output"), time = host.querySelector(".bt-time b"), note = host.querySelector(".bt-note");
    const fret = (f) => { const n = f.length, w = 14; return `<svg viewBox="0 0 ${(n - 1) * w + 24} 84">${f.map((_, s) => `<path d="M${12 + s * w} 18 V78" stroke-width="${1.4 + (n - s) * .25}"/>`).join("")}${[0, 1, 2, 3, 4].map(r => `<path d="M12 ${18 + r * 15} H${12 + (n - 1) * w}" stroke-width="${r ? 1.4 : 4}"/>`).join("")}${f.map((v, s) => v > 0 ? `<circle cx="${12 + s * w}" cy="${18 + (v - .5) * 15}" r="5.6"/>` : `<text x="${12 + s * w}" y="11" text-anchor="middle">${v ? "x" : "o"}</text>`).join("")}</svg>`; };
    const keys = (c) => { const W = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16], B = [1, 3, 6, 8, 10, 13, 15]; return `<svg viewBox="0 0 164 84">${W.map((n, i) => `<rect x="${2 + i * 16}" y="6" width="16" height="72" rx="3" class="${c.includes(n) ? "hit" : "w"}"/>`).join("")}${B.map(n => { const i = W.findIndex(w => w > n); return `<rect x="${2 + i * 16 - 5}" y="6" width="10" height="44" rx="2" class="${c.includes(n) ? "hit" : "b"}"/>`; }).join("")}</svg>`; };
    function shapes() { if (!kit) { box.innerHTML = `<h2>${(o.title || "Your practice").replace(/[<&]/g, "")}</h2>`; return; } const s = kit.songs[song]; box.innerHTML = `<div class="bt-row">${s.map((n, i) => `<figure class="${i === bar % s.length ? "now" : ""}"><figcaption>${n}</figcaption>${kit.kind === "fret" ? fret(kit.shapes[n]) : keys(kit.shapes[n])}</figure>`).join("")}</div><button class="linkbtn bt-next">Other chords</button>`; env.on(box.querySelector(".bt-next"), "click", () => { song = (song + 1) % kit.songs.length; bar = 0; shapes(); }); }
    const mark = () => { box.querySelectorAll("figure").forEach((f, i, a) => f.classList.toggle("now", i === bar % a.length)); };
    function tick() { beat = (beat + 1) % 4; if (beat === 0 && spent > .5) { bar++; mark(); } dots.forEach((d, i) => d.classList.toggle("on", i === beat)); env.sound.tick(beat === 0); }
    env.on(host.querySelector(".bt-go"), "click", (e) => { on = !on; e.target.textContent = on ? "Pause" : "Go on"; e.target.className = `btn bt-go ${on ? "btn-ghost" : "btn-primary"}`; if (on) { ph = 0; beat = -1; tick(); note.textContent = env.sound.on ? "" : "Watch the swing, or turn the sound on at the top."; } });
    host.querySelectorAll("[data-b]").forEach(b => env.on(b, "click", () => { bpm = Math.min(180, Math.max(40, bpm + +b.dataset.b)); out.textContent = `${bpm} beats a minute`; }));
    function step(dt) {
      if (!on || over) return; spent += dt; const was = Math.floor(ph); ph += dt * bpm / 60; if (Math.floor(ph) > was) tick();
      if (!env.reduced) arm.setAttribute("transform", `rotate(${(Math.cos(ph * Math.PI) * -30).toFixed(2)} 150 168)`); time.style.transform = `scaleX(${Math.min(1, spent / total)})`;
      if (spent >= total) { over = true; note.textContent = "That's your time. Play one last thing just because you like it."; env.sound.soft(); host.querySelector(".bt-go").remove(); dots.forEach(d => d.classList.remove("on")); env.after(3200, () => env.done({ min:o.min })); }
    }
    return { start() { shapes(); arm.setAttribute("transform", "rotate(-30 150 168)"); env.loop(step, 60); } };
  },
};
const M = `<svg viewBox="0 0 24 24" width="22" height="22"><path d="M5 12h14" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>`, PL = `<svg viewBox="0 0 24 24" width="22" height="22"><path d="M5 12h14M12 5v14" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>`;
