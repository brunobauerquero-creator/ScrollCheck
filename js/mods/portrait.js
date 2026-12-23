/* A small round portrait in the person's own look. A drawing, so it costs nothing. */
import { head, useLook } from "./person.js"; import { CLOTH, clean, mixHex } from "./looks.js";
export default {
  id:"portrait", title:"Portrait", about:"The head of the small person in a circle, for the You page.",
  states:{ "Start look":{}, "A chosen look":{ look:{ skin:1, hair:"bun", hairColor:6, glasses:true, topColor:5 } } },
  create(env, o) {
    const cv = env.el("canvas", "pt"); cv.setAttribute("aria-hidden", "true"); env.host.append(cv); let look = o.look;
    const draw = () => { const w = Math.max(20, Math.min(env.host.clientWidth || 80, 220)), k = Math.min(devicePixelRatio || 1, 2), x = cv.getContext("2d"), L = clean(look); cv.width = cv.height = w * k; cv.style.width = cv.style.height = w + "px"; x.scale(k * w / 80, k * w / 80); x.beginPath(); x.arc(40, 40, 40, 0, 7); x.clip(); x.fillStyle = mixHex(CLOTH[L.topColor], "#FFFFFF", .72); x.fillRect(0, 0, 80, 80); useLook(L); x.fillStyle = CLOTH[L.topColor]; x.beginPath(); x.ellipse(40, 84, 30, 20, 0, 0, 7); x.fill(); x.fillStyle = mixHex(["#F8D7C0", "#EFC1A0", "#DDA57F", "#C68B63", "#A96F49", "#875437", "#673D27", "#482A1C"][L.skin], "#7A2E1E", .16); if (L.hair !== "scarf") x.fillRect(33, 50, 14, 17); head(x, 40, 38, 21.500, { front:true, smile:1 }); };
    env.onResize(draw); return { start:draw, update(n) { look = n.look; draw(); } };
  },
};
