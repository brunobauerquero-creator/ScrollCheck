import { can3D } from "./place-light.js";
/* Breathing as a tide: the sea comes up the beach while you breathe in and goes back while you breathe out. It ends by itself. */
const LAB = (s) => ({ things:["calm", "calm", "calm", "social", "outside", "learn"].map((cat, i) => ({ id:"b" + i, cat, t:"", days:50 - i * 6 })), sky:{ s, month:5, cloud:.5 } });
export default {
  id:"breathe", title:"Breathing with the tide", about:"In for four, out for six. The water leads, a row of shells counts the breaths that are left.",
  states:{ "Two minutes":{ min:2, place:LAB(.32) }, "Five breaths":{ breaths:5, place:LAB(.86) }, "Night":{ breaths:8, night:true, place:LAB(1.5) }, "Drawn, without 3D":{ min:2 } },
  create(env, o) {
    const { host, el } = env, IN = 4, OUT = 6, n = o.breaths || Math.max(3, Math.round((o.min || 2) * 6)), cv = el("canvas", "br-c"), ui = el("div", "br-ui", `<p class="br-w" aria-hidden="true">Get comfortable</p><p class="br-s">Shoulders down. Follow the water.</p>`);
    host.classList.add("br"); if (o.night) host.classList.add("br-night"); cv.setAttribute("aria-hidden", "true"); const deep = !!o.place && can3D(), pin = el("div", "br-world"); if (deep) host.style.setProperty("--on-br", o.place.sky.s > .9 && o.place.sky.s < 1.97 ? "#FFF8F2" : "#1F2A44");
    if (deep && o.place.sky.s > .9 && o.place.sky.s < 1.97) host.classList.add("br-late");
    host.append(...(deep ? [pin] : [cv]), ui);
    const x = cv.getContext("2d"), word = ui.querySelector(".br-w"), sub = ui.querySelector(".br-s"); let W = 1, H = 1, k = 1, t = -3.2, last = "", over = false;
    const C = o.night ? { sky:["#141C38", "#3C4686"], sand:"#5B5A86", wet:"#4A4B78", sea:["#2C3E75", "#223163", "#182450"], foam:"rgba(220,228,255,.75)", sun:"#E8ECFF" } : { sky:["#8FD3F6", "#FFEFE4"], sand:"#FCE5CB", wet:"#EBCDB0", sea:["#8ADCEB", "#66C7F4", "#3FA9E0"], foam:"rgba(255,255,255,.95)", sun:"#FEC601" };
    /* in 3D it is the beach of the person's own island: the sea really rises, the sand stays dark behind it, and each wave takes a shell */
    const LOW = -.44, HIGH = .25; let sea = null, row3 = [];
    if (deep) { env.onClean(() => Stage.unmount(pin)); Stage.mount(pin, "world", { ...o.place, view:"now", scene:"shore" }).then(a => { if (!a) return; sea = a; row3 = a.shells(Math.min(n, 6)); draw(); }); }
    function tide() {
      if (!sea) return; const { lvl } = phase(), c = t < 0 ? 0 : t % (IN + OUT), y = LOW + (HIGH - LOW) * lvl, out = c >= IN; sea.tide(y, (out ? HIGH : y) + .035, t < 0 ? 0 : out ? 1 - (c - IN) / OUT * .55 : 1);
      // breath by breath the shells go: with more breaths than shells, evenly over the time
      const done = t < 0 ? 0 : (t - IN * .92) / (IN + OUT), gone = done < 0 ? 0 : Math.ceil(Math.floor(done + 1) / n * row3.length); row3.forEach((m, i) => { m.visible = i >= gone; });
    }
    const resize = ({ w, h }) => { k = Math.min(devicePixelRatio || 1, 2); W = w; H = h; cv.width = w * k; cv.height = h * k; draw(); };
    const ease = (v) => (.5 - Math.cos(Math.PI * v) / 2) * .5 + v * (2 - v) * .5; // the water sets off with the word, not after it
    const phase = () => { const c = t < 0 ? 0 : t % (IN + OUT); return t < 0 ? { lvl:0, w:"" } : c < IN ? { lvl:ease(c / IN), w:"Breathe in", left:Math.ceil(IN - c) } : { lvl:1 - ease((c - IN) / OUT), w:"Breathe out", left:Math.ceil(IN + OUT - c) }; };
    function draw() {
      if (deep) return tide();
      const { lvl } = phase(), T = env.reduced ? 0 : t; x.setTransform(k, 0, 0, k, 0, 0);
      const g = x.createLinearGradient(0, 0, 0, H * .5); g.addColorStop(0, C.sky[0]); g.addColorStop(1, C.sky[1]); x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.fillStyle = C.sun; x.beginPath(); x.arc(W * .72, H * (.2 - lvl * .02), Math.min(W, 460) * (.085 + lvl * .012), 0, 7); x.fill();
      const top = H * .3; x.fillStyle = C.sea[2]; x.fillRect(0, top, W, H);
      const wave = (y, amp, len, sp) => { x.beginPath(); x.moveTo(-5, H); for (let i = -5; i <= W + 5; i += 6) x.lineTo(i, y + Math.sin(i / len + T * sp) * amp + Math.sin(i / len * 2.3 - T * sp * .7) * amp * .4); x.lineTo(W + 5, H); x.closePath(); };
      x.fillStyle = C.sea[1]; wave(top + H * .05 + (1 - lvl) * 8, 3, 46, .5); x.fill(); x.fillStyle = C.sea[0]; wave(top + H * .13 + (1 - lvl) * 14, 4, 60, -.45); x.fill();
      // the beach, wet where the water has been
      const low = H * .5, high = H * .86, shore = low + (high - low) * lvl; const beach = (y) => { x.beginPath(); x.moveTo(-5, H + 5); for (let i = -5; i <= W + 5; i += 6) x.lineTo(i, y + Math.sin(i / 88 + .8) * 13 + Math.sin(i / 37 + T * .5) * 3); x.lineTo(W + 5, H + 5); x.closePath(); };
      const c = t < 0 ? 0 : t % (IN + OUT), wetY = c < IN ? shore : low + (high - low) * 1; x.fillStyle = C.sand; beach(low - 2); x.fill();
      x.save(); beach(low - 2); x.clip(); x.fillStyle = C.wet; x.globalAlpha = c < IN ? 1 : Math.max(0, 1 - (c - IN) / OUT * .8); x.beginPath(); x.rect(0, 0, W, 0); x.fill(); x.globalAlpha = 1; x.restore();
      shells(T);
      // water over the sand
      x.fillStyle = C.sea[0]; x.globalAlpha = .9; x.beginPath(); x.moveTo(-5, low - 30); for (let i = -5; i <= W + 5; i += 6) x.lineTo(i, shore + Math.sin(i / 88 + .8) * 13 + Math.sin(i / 37 + T * .5) * 3); x.lineTo(W + 5, low - 30); x.closePath(); const wg = x.createLinearGradient(0, low - 30, 0, shore + 14); wg.addColorStop(0, C.sea[0]); wg.addColorStop(1, o.night ? "rgba(70,90,150,.55)" : "rgba(190,238,240,.7)"); x.fillStyle = wg; x.fill();
      x.globalAlpha = 1; x.strokeStyle = C.foam; x.lineWidth = 7; x.lineCap = "round"; x.beginPath(); for (let i = -5; i <= W + 5; i += 6) { const y = shore + Math.sin(i / 88 + .8) * 13 + Math.sin(i / 37 + T * .5) * 3; i < 0 ? x.moveTo(i, y) : x.lineTo(i, y); } x.stroke();
      x.globalAlpha = .4; x.lineWidth = 3; x.beginPath(); for (let i = -5; i <= W + 5; i += 6) { const y = shore - 18 + Math.sin(i / 70 + 1.4) * 9 + Math.sin(i / 29 - T * .6) * 3; i < 0 ? x.moveTo(i, y) : x.lineTo(i, y); } x.stroke(); x.globalAlpha = 1;
    }
    /* one shell per breath; each breath out takes one along */
    function shells() {
      const done = Math.max(0, Math.floor(t / (IN + OUT))), show = Math.max(0, n - done), per = Math.min(n, 12), gap = Math.min(30, (W - 48) / per);
      for (let i = 0; i < show; i++) { const row = Math.floor(i / per), cols = Math.min(per, show - row * per), cx = W / 2 + ((i % per) - (cols - 1) / 2) * gap, cy = H * .93 - row * 22; x.fillStyle = ["#FF6F59", "#FEC601", "#FFFFFF"][i % 3]; x.beginPath(); x.arc(cx, cy, 7, Math.PI, 0); x.quadraticCurveTo(cx + 2, cy + 7, cx, cy + 8); x.quadraticCurveTo(cx - 2, cy + 7, cx - 7, cy); x.fill(); x.strokeStyle = "rgba(31,42,68,.25)"; x.lineWidth = 1; for (const a of [-.6, 0, .6]) { x.beginPath(); x.moveTo(cx, cy + 6); x.lineTo(cx + Math.sin(a) * 6, cy - Math.cos(a) * 6); x.stroke(); } }
    }
    function step(dt) {
      if (over) return; t += dt; const p = phase();
      if (t >= n * (IN + OUT)) { over = true; word.textContent = "That's it"; sub.textContent = "Notice how that feels."; draw(); env.sound.soft(); env.say("That's it."); env.after(1600, () => env.done({ breaths:n })); return; }
      if (p.w && p.w !== last) { last = p.w; word.textContent = p.w; word.dataset.p = p.w === "Breathe in" ? "in" : "out"; env.say(p.w); env.buzz(p.w === "Breathe in" ? 24 : [10, 60, 10]); env.sound.tone(p.w === "Breathe in" ? 329.6 : 246.9, { len:1.8, vol:.05 }); }
      if (p.left) { const left = n - Math.floor(t / (IN + OUT)); sub.textContent = env.reduced ? `${p.left}` : left === 1 ? "Last one" : ""; }
      draw();
    }
    env.onResize(resize);
    return { pause:() => deep && Stage.pause(pin), resume:() => deep && Stage.resume(pin), start() { resize(env.size()); env.loop(step, env.reduced ? 4 : 40); } };
  },
};
