/* Goodbye. The last thing the app does after you finished something: say what stays, then get out of the way.
   The light goes down by itself. There is no next button. */
export default {
  id:"bye", title:"Goodbye", about:"The app ends the moment instead of offering the next one. It is dark after about eight seconds; a tap brings the light back.",
  states:{ "After a walk":{ line:"That walk is a tree now.", sub:"It stays. You don't have to look after it.", out:"Enjoy the rest of your afternoon." }, "Good night":{ line:"Good night, Lena.", sub:"Tomorrow is ready. You don't need to be.", out:"Phone out of reach, eyes closed.", quick:true } },
  create(env, o) {
    const { esc } = env;
    const box = env.el("div", "bye", `<div class="bye-t"><h2>${esc(o.line)}</h2><p>${esc(o.sub)}</p><p class="bye-out">${esc(o.out)}</p></div><button class="linkbtn bye-stay">${esc(o.stay || "Stay a moment")}</button>`);
    env.host.append(box); let t = 0, d = 0; const lag = o.quick ? 1.4 : 2.4, len = o.quick ? 6 : 5.4, stay = box.querySelector(".bye-stay");
    env.on(box.querySelector(".bye-stay"), "click", (e) => { e.stopPropagation(); env.done({ stay:true }); });
    env.on(env.host, "pointerdown", () => { t = Math.min(t, lag * .4); });
    return { start() {
      env.say(`${o.line} ${o.sub} ${o.out}`);
      env.loop((dt) => { t += dt; const want = Math.min(1, Math.max(0, (t - lag) / len)); d += (want - d) * Math.min(1, dt * 2.4); box.style.setProperty("--d", d.toFixed(3)); stay.style.opacity = String(Math.max(.0, 1 - d * 1.35)); env.emit("dim", { d }); if (t > lag + len + 1.5 && !box.classList.contains("gone")) box.classList.add("gone"); if (t < lag) box.classList.remove("gone"); }, 24);
    } };
  },
};
