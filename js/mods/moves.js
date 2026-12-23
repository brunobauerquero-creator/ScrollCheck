import { can3D } from "./place-light.js";
import { makeFigure } from "./figure.js"; import { clean, colours } from "./looks.js";
/* Someone to move with: a little figure shows each move at the right pace and tells you when to change. It ends by itself. */
const ST = { t:0, h:0, ua:[5, -5], la:[7, -3], ul:[2, -2], ll:[0, 0] };
const F = { t:0, h:0, ua:[11, -11], la:[6, -6], ul:[6, -6], ll:[3, -3], front:true };           // front view, arms by the side
const UP = { ...F, ua:[168, -168], la:[176, -176] };
/* Every pose is worked out so that what should touch the mat does: hands, knees, toes. f says how each foot stands. */
const PLANK = { t:70, h:74, ua:[0, 2], la:[0, 2], ul:[-70, -69], ll:[-70, -69], f:["toes", "toes"] }, LOW = { t:85, h:86, ua:[-70, -68], la:[63, 63], ul:[-85, -84], ll:[-85, -84], f:["toes", "toes"] };
const HANG = { t:120, h:162, ua:[2, -2], la:[42, 38], ul:[14, 11], ll:[-16, -13], f:["flat", "flat"] }, FOLD = { t:138, h:172, ua:[-20, -22], la:[-80, -78], ul:[8, 5], ll:[-10, -7], f:["flat", "flat"] }, DOG = { t:120, h:114, ua:[53, 56], la:[50, 53], ul:[-38, -34], ll:[-30, -33], f:["flat", "flat"] };
const FOUR = { t:74, h:70, ua:[0, 3], la:[0, 3], ul:[0, 4], ll:[-90, -90], f:["back", "back"] }, CHILD = { t:92, h:90, ua:[82, 81], la:[80, 79], ul:[75, 74], ll:[-90, -90], f:["back", "back"] }, COBRA = { t:48, h:12, ua:[-28, -26], la:[39, 38], ul:[-84, -83], ll:[-84, -83], f:["back", "back"] };
const LUNGE = { t:2, h:0, ua:[172, 176], la:[176, 178], ul:[80, -50], ll:[-2, -52], f:["flat", "toes"] }, SQUAT = { t:36, h:20, ua:[78, 74], la:[92, 88], ul:[78, 74], ll:[-24, -22], f:["flat", "flat"] }, SIT = { t:6, h:4, ua:[50, 48], la:[64, 62], ul:[86, 85], ll:[86, 85], f:["up", "up"] };
const SETS = {
  stretch:{ name:"Loosen up", moves:[
    { n:"Ear to shoulder", c:"Let your head get heavy. No pulling.", s:40, per:20, a:{ ...F, h:-34 }, b:{ ...F, h:34 } },
    { n:"Reach and lean", c:"Long arms, slow sides.", s:48, per:16, a:{ ...UP, t:-17, h:-15, ua:[156, -184], la:[160, -190] }, b:{ ...UP, t:17, h:15, ua:[184, -156], la:[190, -160] } },
    { n:"Hang forward", c:"Knees soft. Let your arms dangle.", s:44, per:12, a:{ ...HANG, t:104, h:140, ua:[0, -3], la:[2, -2] }, b:HANG },
    { n:"Long lunge", c:"Sink a little lower each time you breathe out.", s:30, per:8, a:{ ...LUNGE, ul:[64, -40], ll:[2, -44] }, b:LUNGE, flip:true },
    { n:"Round and arch", c:"Push the floor away, then let your belly drop.", s:44, per:10, a:{ ...FOUR, bend:15, h:112 }, b:{ ...FOUR, bend:-10, h:42 } },
    { n:"Reach for your feet", c:"It doesn't matter how far you get.", s:40, per:11, a:SIT, b:{ ...SIT, t:56, h:72, ua:[52, 50], la:[58, 56] } },
    { n:"Rest here", c:"Forehead down, arms long. Breathe into your back.", s:44, per:8, a:CHILD, b:{ ...CHILD, bend:7 } } ] },
  strong:{ name:"Three rounds", rounds:3, rest:14, moves:[
    { n:"Squats", c:"Weight in your heels. Chest proud.", s:36, per:4.2, a:ST, b:SQUAT },
    { n:"Push-ups", c:"On your knees is just as good.", s:32, per:4.4, a:PLANK, b:LOW },
    { n:"Plank", c:"One straight line. Keep breathing.", s:28, per:5, a:PLANK, b:{ ...PLANK, h:70 } } ] },
  flow:{ name:"A slow round of yoga", rounds:3, moves:[
    { n:"Stand tall", c:"Breathe in, arms up.", s:14, per:14, a:{ ...ST }, b:{ ...ST, ua:[172, 178], la:[176, 180], h:-8 }, once:true }, { n:"Fold", c:"Breathe out, all the way down.", s:14, per:14, a:{ ...ST, t:20, ua:[120, 118], la:[120, 118] }, b:FOLD, once:true },
    { n:"Plank", c:"Step back. Long line.", s:14, per:14, a:{ ...PLANK, h:66 }, b:PLANK, once:true }, { n:"Cobra", c:"Hips down, heart up.", s:15, per:15, a:{ ...COBRA, t:74, h:58, ua:[-72, -70], la:[55, 54] }, b:COBRA, once:true },
    { n:"Downward dog", c:"Hips high. Stay for three breaths.", s:27, per:6, a:{ ...DOG, ul:[-38, -28], ll:[-30, -42] }, b:DOG } ] },
  dance:{ name:"One song", moves:[
    { n:"Just bounce", c:"Door closed? Music on. Nobody is watching.", s:34, per:.9, a:{ ...F, ua:[30, -30], la:[100, -100], ul:[16, -16], ll:[-14, 14] }, b:{ ...F, ua:[36, -36], la:[126, -126], ul:[8, -8], ll:[2, -2] } },
    { n:"Hands up", c:"Higher. Sillier.", s:34, per:.9, a:{ ...UP, t:-9, h:12, ua:[150, -178], la:[170, -200], ul:[16, -10], ll:[-6, 4] }, b:{ ...UP, t:9, h:-12, ua:[178, -150], la:[200, -170], ul:[10, -16], ll:[-4, 6] } },
    { n:"Side to side", c:"Big steps. Use the whole room.", s:37, per:1.4, sway:36, a:{ ...F, t:-10, h:-8, ua:[70, -20], la:[110, -60], ul:[30, -6], ll:[10, 4] }, b:{ ...F, t:10, h:8, ua:[20, -70], la:[60, -110], ul:[6, -30], ll:[-4, -10] } },
    { n:"The twist", c:"Knees low, elbows wide.", s:34, per:.8, a:{ ...F, t:-6, ua:[62, -40], la:[150, -20], ul:[36, -18], ll:[-26, -20] }, b:{ ...F, t:6, ua:[40, -62], la:[20, -150], ul:[18, -36], ll:[20, 26] } },
    { n:"Whatever you like", c:"Last part. All yours.", s:40, per:1, hop:14, a:{ ...F, ua:[120, -60], la:[170, -20], ul:[20, -20], ll:[-20, 20] }, b:{ ...UP, ua:[60, -120], la:[20, -170], ul:[6, -6], ll:[2, -2] } } ] },
};
const LAB = { things:["social", "outside", "outside", "practical", "learn", "move", "social", "create", "outside", "culture", "calm"].map((cat, i) => ({ id:"m" + i, cat, t:"", days:60 - i * 5 })), sky:{ s:.3, month:5, cloud:.4 } };
const mix = (a, b, k) => typeof a === "number" ? a + ((b ?? a) - a) * k : a.map((v, i) => v + ((b?.[i] ?? v) - v) * k);
const rad = Math.PI / 180;
export default {
  id:"moves", title:"Someone to move with", about:"A figure that does each move with you, at the right pace, and says when to change. Stretching, a short workout, slow yoga or one song to dance to.",
  states:{ "Stretch":{ set:"stretch", place:LAB }, "Workout":{ set:"strong", place:LAB }, "Yoga":{ set:"flow", place:LAB }, "Dance":{ set:"dance", place:LAB }, "Last move":{ set:"stretch", from:6, place:LAB }, "Drawn, without 3D":{ set:"stretch" } },
  create(env, o) {
    const S = SETS[o.set] || SETS.stretch, { host, el } = env, list = [], once = S.moves.reduce((a, m) => a + m.s * (m.flip ? 2 : 1), 0); host.classList.add("mv");
    // it lasts as long as it says: as many rounds as fit into the minutes that were promised
    const rounds = S.rest ? S.rounds : o.min ? Math.max(1, Math.round(o.min * 60 / once)) : S.rounds || 1;
    for (let r = 0; r < rounds; r++) S.moves.forEach(m => { list.push({ ...m, round:r }); if (m.flip) list.push({ ...m, n:"Other side", side:-1, round:r }); if (S.rest && !(r === rounds - 1 && m === S.moves.at(-1))) list.push({ n:"Rest", c:"Shake it out. Next in a moment.", s:S.rest, per:4, a:F, b:{ ...F, ua:[18, -18], bend:2 }, rest:true, round:r }); });
    const many = list.length > 24, per = list.length / rounds;
    const deep = !!o.place && can3D(); if (deep) host.classList.add("mv-3d");
    host.innerHTML = `<div class="mv-stage">${deep ? '<div class="mv-world"></div>' : ""}<svg viewBox="-130 -205 260 235" role="img" aria-label="A figure showing the move"><ellipse class="mv-floor" cx="0" cy="8" rx="118" ry="13"/><g class="mv-fig"></g></svg></div>
      <div class="mv-panel"><div class="mv-t"><h2 aria-live="polite"></h2><p></p><small class="mv-left"></small>${env.sound.on || o.set === "dance" ? "" : `<button class="linkbtn mv-sound">Turn on a soft sound for each change</button>`}</div><div class="mv-bar" aria-hidden="true">${many ? Array.from({ length:rounds }, () => `<i style="flex:1"><b></b></i>`).join("") : list.map(m => `<i style="flex:${m.s}"><b></b></i>`).join("")}</div>
      <div class="mv-btns"><button class="btn btn-ghost mv-skip">Skip this one</button><button class="btn btn-ghost mv-hold" aria-pressed="false">Pause</button></div></div>`;
    const fig = host.querySelector(".mv-fig"), h2 = host.querySelector("h2"), p = host.querySelector(".mv-t p"), bars = [...host.querySelectorAll(".mv-bar b")];
    let i = Math.min(o.from || 0, list.length - 1), t = -2.2, clock = 0, held = false, over = false, prev = null, blend = 1;
    function pose(m, tt) { const q = m.once ? Math.min(1, tt / (m.per * .4)) : .5 - Math.cos(tt / m.per * Math.PI * 2) / 2, q2 = q * q * (3 - 2 * q), k = env.reduced ? 1 : m.per >= 10 && !m.once ? q2 * q2 * (3 - 2 * q2) : q2, out = {}; out.f = m.b.f; // slow stretches stay a while at each end
      for (const n of ["t", "h", "ua", "la", "ul", "ll"]) out[n] = mix(m.a[n], m.b[n], k); out.bend = mix(m.a.bend || 0, m.b.bend || 0, k); out.x = m.sway ? (k - .5) * 2 * m.sway : 0; out.y = m.hop ? Math.abs(Math.sin(tt / m.per * Math.PI * 2)) * m.hop : 0; out.front = !!m.a.front; return out; }
    const K = colours(clean(o.look));
    function draw(m, P) {
      const dir = (a, l) => [Math.sin(a * rad) * l, Math.cos(a * rad) * l], add = (a, b) => [a[0] + b[0], a[1] + b[1]], T = [Math.sin(P.t * rad) * 64, -Math.cos(P.t * rad) * 64], w = P.front ? 1 : 0;
      const hip = [0, 0], sh = T, limb = (base, a, b, l1, l2) => { const k = add(base, dir(a, l1)); return [base, k, add(k, dir(b, l2))]; };
      const arms = [0, 1].map(j => limb(add(sh, [w * (j ? -17 : 17), 2]), P.ua[j], P.la[j], 33, 31)), legs = [0, 1].map(j => limb(add(hip, [w * (j ? -9 : 9), 0]), P.ul[j], P.ll[j], 44, 43)), head = add(sh, [Math.sin(P.h * rad) * 31, -Math.cos(P.h * rad) * 31]);
      const low = Math.max(...arms.map(a => a[2][1] + 5), ...legs.map(l => Math.max(l[2][1], l[1][1]) + 8), 13, sh[1] + 13), pts = [hip, sh, head, ...arms.flat(), ...legs.flat()].map(q => q[0]), cx = (Math.min(...pts) + Math.max(...pts)) / 2;
      const L = (q, c, s) => `<path d="M${q.map(v => v.map(n => n.toFixed(1)).join(" ")).join(" L")}" stroke="${c}" stroke-width="${s}"/>`, foot = (l, c) => { const f = w ? [l[2][0] + (l[2][0] > 0 ? 5 : -5), l[2][1] + 3] : add(l[2], [Math.cos(P.ll[0] * rad) > .5 || true ? 9 * Math.cos((P.ll[0]) * rad) : 0, 3]); return `<path d="M${l[2][0].toFixed(1)} ${l[2][1].toFixed(1)} L${f[0].toFixed(1)} ${f[1].toFixed(1)}" stroke="${c}" stroke-width="14"/>`; };
      const nx = -T[1] / 64, ny = T[0] / 64, mid = [T[0] / 2 + nx * -P.bend, T[1] / 2 + ny * -P.bend];
      const back = w ? "" : L(arms[1], K.shade, 13) + L(legs[1], K.legs, 17) + foot(legs[1], "#C9584A");
      const eye = w ? `<g transform="rotate(${(P.h * 1.15).toFixed(1)} ${head[0].toFixed(1)} ${head[1].toFixed(1)}) translate(${head[0].toFixed(1)} ${head[1].toFixed(1)})"><circle cx="-6" cy="-1" r="2.6"/><circle cx="6" cy="-1" r="2.6"/><path d="M-5 6 q5 5 10 0" fill="none" stroke="#1F2A44" stroke-width="2.4"/><path fill="${K.hair}" d="M-17 -6 Q-12 -21 3 -19 Q15 -17 17 -6 Q4 -13 -17 -6Z"/></g>` : (() => { const f = [Math.cos(P.h * rad), Math.sin(P.h * rad)]; return `<circle cx="${head[0] + f[0] * 9}" cy="${head[1] + f[1] * 9}" r="2.8"/><path transform="translate(${head[0].toFixed(1)} ${head[1].toFixed(1)}) rotate(${P.h.toFixed(1)})" fill="${K.hair}" d="M15 -10 Q4 -23 -9 -17 Q-22 -9 -16 7 Q-10 -6 15 -10Z"/>`; })();
      fig.innerHTML = `<g transform="translate(${((m.side || 1) * -cx + P.x).toFixed(1)} ${(-low + 10 - P.y).toFixed(1)}) scale(${m.side || 1} 1)" fill="none" stroke-linecap="round" stroke-linejoin="round">${back}
        ${w ? L(legs[0], K.legs, 17) + L(legs[1], K.legs, 17) + foot(legs[0], "#FF6F59") + foot(legs[1], "#FF6F59") : L(legs[0], K.legs, 18) + foot(legs[0], "#FF6F59")}
        <path d="M${T[0].toFixed(1)} ${T[1].toFixed(1)} L${head[0].toFixed(1)} ${head[1].toFixed(1)}" stroke="${K.shade}" stroke-width="12"/>
        <path d="M0 0 Q${mid[0].toFixed(1)} ${mid[1].toFixed(1)} ${T[0].toFixed(1)} ${T[1].toFixed(1)}" stroke="${K.top}" stroke-width="${w ? 38 : 30}"/>
        ${w ? L(arms[0], K.skin, 14) + L(arms[1], K.skin, 14) : L(arms[0], K.skin, 14)}
        <g fill="#1F2A44" stroke="none"><circle cx="${head[0].toFixed(1)}" cy="${head[1].toFixed(1)}" r="16.5" fill="${K.skin}"/>${eye}</g></g>`;
    }
    const mixP = (a, b, k) => { if (!a || a.front !== b.front) return b; const o2 = { ...b }; for (const n of ["t", "h", "ua", "la", "ul", "ll", "bend", "x", "y"]) o2[n] = mix(a[n], b[n], k); return o2; };
    /* in 3D the figure stands on the person's own beach; without it, the drawing does the same moves */
    let man = null, world = null; const pin = host.querySelector(".mv-world"), flatDraw = draw;
    if (deep) { env.onClean(() => { Stage.unmount(pin); man?.dispose(); }); Stage.mount(pin, "world", { ...o.place, view:"now", scene:"figure", at:.62 }).then(a => { if (!a) { host.classList.remove("mv-3d"); return; } world = a; man = makeFigure({ mat:o.set !== "dance", look:o.look }); a.stand(man.root); show(list[i], lastP || pose(list[i], 0)); }); }
    function show(m, P) { if (!deep || (!man && !host.classList.contains("mv-3d"))) return flatDraw(m, P); if (!man) return; man.pose(P, m.side || 1); const base = Math.PI / 2 - 1.2, want = base + man.root.userData.turn; man.root.rotation.y += (want - man.root.rotation.y) * (env.reduced ? 1 : .12); world.shadow(); if (env.reduced) world.kick(); }
    let lastP = null;
    const left = host.querySelector(".mv-left"), total = () => { const q = list.slice(i).reduce((a, m) => a + m.s, 0) - clock, n = `${Math.max(1, Math.ceil(list[i].s - clock))} seconds${q > 90 ? `, ${Math.round(q / 60)} minutes left` : ""}`; if (left.textContent !== n) left.textContent = n; };
    const label = () => { const m = list[i]; h2.textContent = m.n; p.textContent = m.c; host.querySelector(".mv-skip").textContent = m.rest ? "Skip the rest" : "Skip this one"; };
    function next() {
      if (!many) bars[i].style.transform = "scaleX(1)"; prev = lastP; blend = 0; i++; clock = 0;
      if (i >= list.length) { i = list.length - 1; over = true; h2.textContent = "And done."; p.textContent = "Shake it out. Have some water."; host.classList.add("over"); left.textContent = ""; env.sound.soft(); env.buzz([30, 60, 30]); env.after(1800, () => env.done({ set:o.set })); return; }
      if (i > 2) snd?.remove(); label(); env.buzz(20); env.sound.tone(list[i].rest ? 392 : 587, { len:.9, vol:.09 }); env.sound.tone(list[i].rest ? 294 : 784, { at:.16, len:1.1, vol:.07 }); env.emit("step", { move:list[i].n });
    }
    function step(dt) {
      if (over) { const P = mixP(prev, pose({ a:F, b:UP, per:4, once:true }, clock += dt), Math.min(1, blend += dt * 2)); show({}, P); return; }
      if (held) return; t += dt; if (t > 0) clock += dt; const m = list[i]; if (blend < 1) blend = Math.min(1, blend + dt / .7);
      const P = pose(m, clock); lastP = blend < 1 ? mixP(prev, P, blend * blend * (3 - 2 * blend)) : P; show(m, lastP);
      total(); if (many) { const f = (i + Math.min(1, clock / m.s)) / per; bars.forEach((b, j) => { b.style.transform = `scaleX(${Math.min(1, Math.max(0, f - j))})`; }); } else bars[i].style.transform = `scaleX(${Math.min(1, clock / m.s)})`; if (clock >= m.s) next();
    }
    const snd = host.querySelector(".mv-sound"); if (snd) env.on(snd, "click", () => { env.sound.set(true); env.sound.soft(); snd.remove(); env.emit("sound", {}); });
    env.on(host.querySelector(".mv-skip"), "click", () => { if (!over) next(); });
    env.on(host.querySelector(".mv-hold"), "click", (e) => { held = !held; e.target.textContent = held ? "Go on" : "Pause"; e.target.setAttribute("aria-pressed", String(held)); });
    return { pause:() => pin && Stage.pause(pin), resume:() => pin && Stage.resume(pin), start() { if (!many) for (let j = 0; j < i; j++) bars[j].style.transform = "scaleX(1)"; label(); show(list[i], pose(list[i], 0)); env.loop(step, env.reduced ? 2 : 40); }, seconds:list.reduce((a, m) => a + m.s, 0) };
  },
};
