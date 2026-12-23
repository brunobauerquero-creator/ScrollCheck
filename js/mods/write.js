/* A quiet sheet of paper: one question at a time. At the end you keep it, or fold it into a boat and let it go. */
export default {
  id:"write", title:"A sheet of paper", about:"One question at a time. Keep what you wrote on this device, or fold it into a paper boat and let it sail away. Letting go stores nothing.",
  states:{ "Three lines":{ lines:["What went well today?", "What would you do differently?", "What are you grateful for?"] }, "On your mind":{ lines:["What's on your mind? Everything. Nobody reads this."], letgo:true, big:true }, "Letting go":{ lines:["What's on your mind?"], letgo:true, big:true, text:["The talk on Thursday. And I still have to call the landlord."], fold:true } },
  create(env, o) {
    const { host, el } = env, L = o.lines, ans = o.text ? [...o.text] : L.map(() => ""); let i = 0; host.classList.add("wr");
    const esc = (s) => s.replace(/[&<>]/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;" }[c]));
    const box = el("div", "wr-in"); host.append(box);
    function ask() {
      const last = i === L.length - 1;
      box.innerHTML = `<div class="wr-paper">${L.length > 1 ? `<div class="wr-dots" aria-hidden="true">${L.map((_, j) => `<i class="${j <= i ? "on" : ""}"></i>`).join("")}</div>` : ""}<label for="wr-t">${esc(L[i])}</label><textarea id="wr-t" rows="${o.big ? 9 : 5}" maxlength="1200" placeholder="${o.ph || "A few words are enough"}">${esc(ans[i])}</textarea></div>
        <div class="wr-btns">${last ? (o.letgo ? `<button class="btn btn-primary" data-w="go">Fold it and let it go</button><button class="btn btn-ghost" data-w="keep">Keep it</button>` : `<button class="btn btn-primary" data-w="keep">Keep it</button><button class="btn btn-ghost" data-w="paper">I wrote it on paper</button>`) : `<button class="btn btn-primary" data-w="next">Next</button>`}</div>
        <p class="wr-note">${o.letgo ? "Letting go deletes the words. Keeping stores them on this device only." : "Stays on this device. Paper works just as well."}</p>`;
      const ta = box.querySelector("textarea"); env.on(ta, "input", () => { ans[i] = ta.value; });
      if (matchMedia("(pointer: fine)").matches) ta.focus({ preventScroll:true });
      box.querySelectorAll("[data-w]").forEach(b => env.on(b, "click", () => { const w = b.dataset.w; if (w === "next") { i++; ask(); } else if (w === "go") fold(); else env.done({ note:w === "keep" ? L.map((q, j) => ans[j].trim()).filter(Boolean).join("\n") : "" }); }));
    }
    const BOAT = `<svg viewBox="0 0 200 130" aria-hidden="true"><path d="M100 6 L148 78 H52 Z" fill="#fff"/><path d="M100 6 L148 78 H100 Z" fill="#EADDE7"/><path d="M8 70 L52 78 H148 L192 70 L160 122 H40 Z" fill="#fff"/><path d="M8 70 L52 78 H100 V122 H40 Z" fill="#F4EAF1"/><path d="M148 78 L192 70 L160 122 H100" fill="#E3D3DF"/></svg>`;
    function fold() {
      const had = ans.some(a => a.trim()); ans.fill(""); env.say("Folded into a paper boat. It sails away, and nothing is stored.");
      const end = () => env.done({ letgo:true, had });
      if (env.reduced) { box.innerHTML = `<div class="wr-sea"><div class="wr-boat still">${BOAT}</div></div><p class="wr-gone">It's on its way. Nothing was stored.</p>`; env.after(1800, end); return; }
      const paper = box.querySelector(".wr-paper"); box.querySelectorAll(".wr-btns,.wr-note").forEach(n => n.animate([{ opacity:1 }, { opacity:0 }], { duration:180, fill:"forwards" }));
      const h = paper.offsetHeight; paper.style.transformOrigin = "50% 100%";
      paper.animate([{ transform:"perspective(900px) rotateX(0) scale(1)", clipPath:"polygon(0 0,50% 0,100% 0,100% 100%,0 100%)" }, { transform:"perspective(900px) rotateX(8deg) scale(.86)", clipPath:"polygon(0 34%,50% 0,100% 34%,100% 100%,0 100%)", offset:.4 }, { transform:"perspective(900px) rotateX(16deg) scale(.52)", clipPath:"polygon(0 60%,50% 0,100% 60%,82% 100%,18% 100%)", offset:.8 }, { transform:"perspective(900px) rotateX(0) scale(.4)", clipPath:"polygon(0 60%,50% 0,100% 60%,82% 100%,18% 100%)", opacity:0 }], { duration:1500, easing:"cubic-bezier(.6,0,.2,1)", fill:"forwards" });
      env.after(1250, () => {
        const sea = el("div", "wr-sail", `<div class="wr-boat">${BOAT}</div><div class="wr-w w1"></div><div class="wr-w w2"></div><p class="wr-gone">Off it goes. Nothing was stored.</p>`); host.append(sea); host.classList.add("sailing");
        sea.querySelector(".wr-boat").animate([{ transform:`translate(-50%, ${-Math.min(120, h * .3)}px) scale(.9)`, opacity:0 }, { transform:"translate(-50%, 0) scale(1) rotate(-4deg)", opacity:1, offset:.16 }, { transform:"translate(-20%, -30px) scale(.8) rotate(4deg)", offset:.4 }, { transform:"translate(20%, -84px) scale(.52) rotate(-3deg)", offset:.68 }, { transform:"translate(90%, -128px) scale(.2) rotate(2deg)", opacity:0 }], { duration:5200, easing:"cubic-bezier(.35,.1,.4,1)", fill:"forwards" });
        env.after(5000, end);
      });
    }
    return { start() { ask(); if (o.fold) env.after(900, fold); } };
  },
};
