/* A quiet sheet of paper: one question at a time. At the end you keep it, or fold it into a boat and let it go. */
export default {
  id:"write", title:"A sheet of paper", about:"One question at a time. Keep what you wrote on this device, or fold it into a paper boat and let it sail away. Letting go stores nothing.",
  states:{ "Three lines":{ lines:["What went well today?", "What would you do differently?", "What are you grateful for?"] }, "On your mind":{ lines:["What's on your mind? Everything. Nobody reads this."], letgo:true, big:true }, "Letting go":{ lines:["What's on your mind?"], letgo:true, big:true, text:["The talk on Thursday. And I still have to call the landlord."], fold:true } },
  create(env, o) {
    const { host, el, esc } = env, L = o.lines, ans = o.text ? [...o.text] : L.map(() => ""), snd = L.map(() => []), V = typeof Voice === "undefined" ? null : Voice; let i = 0, kept = false; host.classList.add("wr"); if (o.night) host.classList.add("wr-night");
    const box = el("div", "wr-in"); host.append(box);
    function ask() {
      const last = i === L.length - 1;
      box.innerHTML = `<div class="wr-paper">${L.length > 1 ? `<div class="wr-dots" aria-hidden="true">${L.map((_, j) => `<i class="${j <= i ? "on" : ""}"></i>`).join("")}</div>` : ""}<label for="wr-t">${esc(L[i])}</label><textarea id="wr-t" rows="${o.big ? 9 : 5}" maxlength="1200" placeholder="${esc(o.ph) || "A few words are enough"}">${esc(ans[i])}</textarea><div class="wr-voice"></div></div>
        <div class="wr-btns">${last ? (o.letgo ? `<button class="btn btn-primary" data-w="go">Fold it and let it go</button><button class="btn btn-ghost" data-w="keep">Keep it</button>` : `<button class="btn btn-primary" data-w="keep">Keep it</button><button class="btn btn-ghost" data-w="paper">I wrote it on paper</button>`) : `<button class="btn btn-primary" data-w="next">Next</button>`}</div>
        <p class="wr-note">${o.letgo ? "Letting go deletes the words. Keeping stores them on this device only." : "Stays on this device. Paper works just as well."}</p>`;
      const ta = box.querySelector("textarea"); env.on(ta, "input", () => { ans[i] = ta.value; });
      // what was said, next to what was written
      const row = box.querySelector(".wr-voice"), voice = () => { row.innerHTML = (snd[i].length < 3 ? V?.button("wr-t", { keep:true, label:snd[i].length ? "Say more" : "Say it" }) || "" : "") + snd[i].map(v => V.clip(v, `<button type="button" data-x="${v.id}" aria-label="Delete this recording">${icon("x", 16)}</button>`)).join(""); }; voice();
      env.on(ta, "voice:clip", (e) => { snd[i].push(e.detail); voice(); });
      env.on(row, "click", (e) => { const x = e.target.closest("[data-x]"); if (!x) return; Clips.drop([x.dataset.x]); snd[i] = snd[i].filter(v => v.id !== x.dataset.x); voice(); });
      if (matchMedia("(pointer: fine)").matches) ta.focus({ preventScroll:true });
      box.querySelectorAll("[data-w]").forEach(b => env.on(b, "click", () => { const w = b.dataset.w; V?.quit(); if (w === "next") { i++; ask(); } else if (w === "go") fold(); else { kept = w === "keep"; env.done(kept ? { note:L.map((q, j) => ans[j].trim()).filter(Boolean).join("\n"), voice:snd.flat() } : { note:"" }); } }));
    }
    const BOAT = `<svg viewBox="0 0 200 130" aria-hidden="true"><path d="M100 6 L148 78 H52 Z" fill="#fff"/><path d="M100 6 L148 78 H100 Z" fill="#EADDE7"/><path d="M8 70 L52 78 H148 L192 70 L160 122 H40 Z" fill="#fff"/><path d="M8 70 L52 78 H100 V122 H40 Z" fill="#F4EAF1"/><path d="M148 78 L192 70 L160 122 H100" fill="#E3D3DF"/></svg>`;
    function fold() {
      const had = ans.some(a => a.trim()) || snd.flat().length > 0; ans.fill(""); env.say("Folded into a paper boat. It sails away, and nothing is stored.");
      const end = () => env.done({ letgo:true, had });
      if (env.reduced) { box.innerHTML = `<div class="wr-sea"><div class="wr-boat still">${BOAT}</div></div><p class="wr-gone">It's on its way. Nothing was stored.</p>`; env.after(1800, end); return; }
      // sheet, corners in, hat, boat: each step turns into the next
      const paper = box.querySelector(".wr-paper"), h = paper.offsetHeight, W1 = "#FFFEFB", W2 = "#EFE4EC", W3 = "#DCCBDA", P = (d, f) => `<path d="${d}" fill="${f}"/>`;
      const FOLDS = [P("M30 10H170V210H30Z", W1), P("M30 80L100 10L170 80V210H30Z", W1) + P("M30 80L100 10V80Z", W2) + P("M170 80L100 10V80Z", W3) + P("M30 80H170V84H30Z", W3), P("M20 130L100 40L180 130Z", W1) + P("M100 40L180 130H100Z", W2) + P("M10 130H190V156H10Z", W3)];
      const st = el("div", "wr-fold", FOLDS.map(f => `<svg viewBox="0 0 200 220" aria-hidden="true">${f}</svg>`).join("")); box.append(st); box.querySelectorAll(".wr-btns,.wr-note").forEach(n => n.animate([{ opacity:1 }, { opacity:0 }], { duration:160, fill:"forwards" }));
      paper.animate([{ opacity:1, transform:"none" }, { opacity:0, transform:"scale(.62)" }], { duration:360, easing:"cubic-bezier(.6,0,.2,1)", fill:"forwards" });
      [...st.children].forEach((v, i) => v.animate([{ opacity:0, transform:`scale(${i ? 1.06 : 1.25}) rotate(${i ? 0 : 0}deg)` }, { opacity:1, transform:"none", offset:.3 }, { opacity:1, transform:"none", offset:.8 }, { opacity:i === 2 ? 1 : 0, transform:i === 2 ? "translateY(10px) scale(.94)" : "none" }], { delay:200 + i * 400, duration:560, easing:"cubic-bezier(.23,1,.32,1)", fill:"both" }));
      env.after(1620, () => { st.remove();
        const sea = el("div", "wr-sail", `<div class="wr-boat">${BOAT}</div><div class="wr-w w1"></div><div class="wr-w w2"></div><p class="wr-gone">Off it goes.<br>Nothing was stored.</p>`); host.append(sea); host.classList.add("sailing");
        sea.querySelector(".wr-boat").animate([{ transform:`translate(-50%, ${-Math.min(120, h * .3)}px) scale(.9)`, opacity:0 }, { transform:"translate(-50%, 0) scale(1) rotate(-4deg)", opacity:1, offset:.16 }, { transform:"translate(-20%, -30px) scale(.8) rotate(4deg)", offset:.4 }, { transform:"translate(20%, -84px) scale(.52) rotate(-3deg)", offset:.68 }, { transform:"translate(90%, -128px) scale(.2) rotate(2deg)", opacity:0 }], { duration:5200, easing:"cubic-bezier(.35,.1,.4,1)", fill:"forwards" });
        env.after(5000, end);
      });
    }
    env.onClean(() => { V?.quit(); if (!kept && snd.flat().length) Clips.drop(snd.flat().map(v => v.id)); }); // what wasn't kept is gone, also the sound
    return { start() { ask(); if (o.fold) env.after(900, fold); } };
  },
};
