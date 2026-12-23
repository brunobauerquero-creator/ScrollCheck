/* The hardest part of a call or a message is the first line. Pick how it feels, get one to say, then do it. */
const SAY = {
  call:{
    missed:["It's been too long, and I just wanted to hear your voice.", "I was thinking about you just now, so I called.", "No reason at all. How are you, really?"],
    promise:["I said I'd call, so here I am. Is now good?", "I owe you a call. Tell me everything.", "I kept meaning to ring you. Do you have ten minutes?"],
    hard:["This is a bit hard to start, so I'll just start.", "I'd like to talk about something that matters to me. Is now okay?", "I've been putting this call off, and I don't want to anymore."],
  },
  message:{
    missed:["Thought of you today. How are you?", "I just remembered that day we got completely lost. Miss you.", "It's been a while, and that's on me. Coffee soon?"],
    thanks:["I never said it properly: thank you. It helped more than you know.", "I still think about what you did for me. Thank you.", "Small message, big thank you."],
    reply:["Sorry for the wait. Short answer: yes, let's do it.", "Thank you for your patience. Here's where I am with it:", "I haven't forgotten. Can I get back to you by Friday?"],
    invite:["I'm free on Saturday afternoon. Want to do something?", "Let's actually do it: Thursday, 19:00?", "I'm trying something new this week. Come with me?"],
  },
};
const NAMES = { missed:"I miss them", promise:"I promised to", hard:"It's a hard one", thanks:"Say thank you", reply:"I owe a reply", invite:"Make a plan" };
export default {
  id:"call", title:"The first line", about:"An opening line for the call or message you keep putting off. Three to choose from, or your own.",
  states:{ "A call":{ way:"call", who:"Mum", mood:"promise" }, "A hard call":{ way:"call", mood:"hard" }, "A message":{ way:"message", who:"Marta", mood:"missed" } },
  create(env, o) {
    const { host, el } = env, way = o.way || "call", set = SAY[way]; let mood = set[o.mood] ? o.mood : Object.keys(set)[0], i = 0; host.classList.add("cl");
    const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[c]));
    const share = typeof navigator.share === "function";
    function draw(anim) {
      const line = set[mood][i];
      host.innerHTML = `<p class="cl-who">${way === "call" ? "You say" : "You write"}${o.who ? ` to ${esc(o.who)}` : ""}</p><blockquote class="cl-line" aria-live="polite"><span>${esc(line)}</span></blockquote>
        <button class="linkbtn cl-other">Another line</button>
        <div class="cl-moods" role="group" aria-label="What it's about">${Object.keys(set).map(m => `<button class="pick" data-m="${m}" aria-pressed="${m === mood}">${NAMES[m]}</button>`).join("")}</div>
        <div class="cl-btns">${way === "call" ? `<button class="btn btn-primary cl-go">I'm calling now</button><p class="cl-hint">Open your phone app, press call, say the line. That was the hard part.</p>` : `<button class="btn btn-primary cl-share">${share ? "Send it" : "Copy it"}</button><button class="btn btn-ghost cl-go">I sent it</button>`}</div>`;
      if (anim && !env.reduced) host.querySelector(".cl-line").animate([{ opacity:0, transform:"translateY(10px) rotate(-1deg)" }, { opacity:1, transform:"none" }], { duration:260, easing:"cubic-bezier(.23,1,.32,1)" });
      env.on(host.querySelector(".cl-other"), "click", () => { i = (i + 1) % set[mood].length; draw(true); host.querySelector(".cl-other").focus(); });
      host.querySelectorAll("[data-m]").forEach(b => env.on(b, "click", () => { mood = b.dataset.m; i = 0; draw(true); }));
      env.on(host.querySelector(".cl-go"), "click", () => way === "call" ? calling() : env.done({ way }));
      const s = host.querySelector(".cl-share"); if (s) env.on(s, "click", async () => { try { if (share) await navigator.share({ text:line }); else { await navigator.clipboard.writeText(line); s.textContent = "Copied. Paste it to them"; } } catch { /* closing the share window is a fine choice */ } });
    }
    function calling() {
      host.innerHTML = `<div class="cl-on"><span class="cl-wave" aria-hidden="true"><i></i><i></i><i></i></span><h2>Enjoy it.</h2><p>${o.who ? `Say hello to ${esc(o.who)}.` : "They'll be glad you called."} I'm quiet until you're back.</p><button class="btn btn-primary cl-back">We talked</button><button class="linkbtn cl-no">They didn't pick up</button></div>`;
      env.on(host.querySelector(".cl-back"), "click", () => env.done({ way })); env.on(host.querySelector(".cl-no"), "click", () => env.done({ way, tried:true })); env.say("Enjoy the call.");
    }
    return { start() { draw(false); } };
  },
};
