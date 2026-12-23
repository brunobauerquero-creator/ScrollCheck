/* Eight cards: first listen and say each one, then try from memory. The ones that were hard come back once. Then it's over. */
import { MEANING, WORDS, EXPLAIN } from "./words.js";
export default {
  id:"cards", title:"Words out loud", about:"Eight phrases in the language you're learning. Hear them if your phone has the voice, say them, then try from memory. Ends after one round.",
  states:{ "Spanish, food":{ lang:"Spanish", deck:"food" }, "English, meeting people":{ lang:"English", deck:"meet" }, "Japanese, first words":{ lang:"Japanese", deck:"first" }, "From memory":{ lang:"Portuguese", deck:"first", recall:true } },
  create(env, o) {
    const { host } = env, L = WORDS[o.lang] || WORDS.Spanish, deck = L[o.deck] ? o.deck : "first", back = L.explain ? EXPLAIN[deck] : MEANING[deck]; host.classList.add("cd");
    const cards = L[deck].map((w, i) => { const [t, r, m] = w.split("|"); return { t, r, m:m || back[i] }; });
    let phase = o.recall ? 1 : 0, queue = cards.slice(), again = [], i = 0, open = false, busy = false;
    const voice = () => ("speechSynthesis" in window ? speechSynthesis.getVoices() : []).find(v => v.lang.replace("_", "-").slice(0, 2) === L.code.slice(0, 2));
    const speak = () => { const v = voice(); if (!v) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(cards[0] && queue[i].t.replace("...", "")); u.voice = v; u.lang = v.lang; u.rate = .85; speechSynthesis.speak(u); };
    env.onClean(() => "speechSynthesis" in window && speechSynthesis.cancel());
    const SPK = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6.500 8.500H3v7h3.500L11 19z"/><path d="M15.500 9a4.500 4.500 0 0 1 0 6"/><path d="M18.500 6a9 9 0 0 1 0 12"/></svg>`;
    const word = (c) => `<b lang="${L.code}" ${L.rtl ? 'dir="rtl"' : ""}>${c.t}</b>${c.r ? `<i>${c.r}</i>` : ""}`;
    function draw(dir) {
      const c = queue[i], left = queue.length - i;
      host.innerHTML = `<p class="cd-how">${phase === 0 ? "Say it out loud, twice." : open ? "Was that it?" : "Say it before you turn the card."}</p>
        <div class="cd-deck" style="--left:${Math.min(3, left - 1)}"><button class="cd-card ${open || phase === 0 ? "open" : ""}" ${phase === 0 ? "disabled" : ""} aria-label="${phase === 0 ? "" : open ? "" : `${c.m}. Turn the card`}"><span class="cd-side cd-front"><small>${L.explain ? "What do you say?" : "How do you say"}</small><em>${c.m}</em></span><span class="cd-side cd-back">${word(c)}<em>${c.m}</em></span></button></div>
        <div class="cd-btns">${phase === 0 ? `${voice() ? `<button class="btn btn-ghost cd-say">${SPK}Hear it</button>` : ""}<button class="btn btn-primary cd-next">I said it</button>` : open ? `<button class="btn btn-ghost cd-hard">Once more later</button><button class="btn btn-primary cd-ok">Got it</button>` : `<button class="btn btn-primary cd-turn">Turn it over</button>`}</div>
        <p class="cd-left">${phase === 0 ? "First round" : again.length || queue !== cards ? "From memory" : "From memory"}, ${left === 1 ? "last card" : `${left} to go`}</p>`;
      const card = host.querySelector(".cd-card"), q = (s, f) => { const b = host.querySelector(s); if (b) env.on(b, "click", f); return b; };
      if (dir && !env.reduced) host.querySelector(".cd-deck").animate([{ opacity:0, transform:"translateX(28px) rotate(2deg)" }, { opacity:1, transform:"none" }], { duration:240, easing:"cubic-bezier(.23,1,.32,1)" });
      q(".cd-say", speak); q(".cd-next", next); q(".cd-ok", next); q(".cd-hard", () => { again.push(c); next(); });
      const turn = () => { if (open || phase === 0 || busy) return; busy = true; card.classList.add("open"); env.buzz(12); env.say(`${c.t}. ${c.m}`); env.after(env.reduced ? 0 : 380, () => { open = true; busy = false; draw(); host.querySelector(".cd-ok")?.focus({ preventScroll:true }); }); };
      q(".cd-turn", turn); if (phase) env.on(card, "click", turn);
    }
    function next() {
      if (busy) return; const card = host.querySelector(".cd-deck"); busy = true;
      const go = () => { busy = false; open = false; i++; if (i >= queue.length) { if (phase === 0) { phase = 1; queue = cards.slice(); i = 0; } else if (again.length) { queue = again; again = []; i = 0; phase = 2; if (queue.round2) return end(); queue.round2 = true; } else return end(); } draw(true); (host.querySelector(".cd-turn") || host.querySelector(".cd-next"))?.focus({ preventScroll:true }); };
      if (env.reduced) return go();
      card.animate([{ transform:"none", opacity:1 }, { transform:"translate(-60px,-14px) rotate(-7deg)", opacity:0 }], { duration:170, easing:"cubic-bezier(.4,0,.8,.4)", fill:"forwards" }); env.after(170, go);
    }
    function end() { host.innerHTML = `<div class="cd-end"><h2>${cards.length} phrases, said out loud.</h2><p>Use one on a real person this week.</p><ul>${cards.slice(0, 3).map(c => `<li lang="${L.code}">${c.t}</li>`).join("")}</ul></div>`; env.sound.soft(); env.after(2600, () => env.done({ cards:cards.length })); }
    return { start() { draw(true); if ("speechSynthesis" in window) env.on(speechSynthesis, "voiceschanged", () => { if (phase === 0 && !busy) draw(); }); } };
  },
};
