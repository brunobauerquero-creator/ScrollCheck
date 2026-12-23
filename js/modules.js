/* Every living part of ScrollWell, loaded only when it is needed. The gallery at /lab/ reads this list. */
const MODULE_BASE = new URL("./mods/", document.currentScript.src).href;
for (const id of ["world", "timer", "hold", "breathe", "write", "call", "bye", "moves", "cards", "beat", "sketch", "feed", "lamp", "story", "future", "mood", "film", "week", "look", "portrait", "study", "climb", "pile", "grow"]) Stage.define(id, () => import(`${MODULE_BASE}${id}.js`));
