/* Renders the still pictures of an empty place from the place itself: first paint, and browsers without 3D. npm run posters */
import { serve } from "./serve.mjs"; import { launch } from "./browser.mjs"; import { writeFileSync } from "node:fs";
const { server, url } = await serve(0), b = await launch(), p = await (await b.newContext({ viewport:{ width:390, height:844 }, deviceScaleFactor:2 })).newPage();
await p.goto(url + "lab/#hold/Ready"); await p.waitForTimeout(800);
for (const [name, s] of [["day", .45], ["evening", .97], ["night", 1.5]]) {
  const data = await p.evaluate(async (s) => { document.body.innerHTML = '<div id="h" style="position:fixed;inset:0"></div>'; const h = document.querySelector("#h"), a = await Stage.mount(h, "world", { things:[], sky:{ s, month:5, cloud:.4 }, view:"now" }); a.fit(.37, 280); await new Promise(r => setTimeout(r, 900)); const d = a.poster(600); Stage.unmount(h); return d; }, s);
  writeFileSync(`img/place-${name}.webp`, Buffer.from(data.split(",")[1], "base64"));
}
await b.close(); server.close();
