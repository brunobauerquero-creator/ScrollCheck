/* Screenshots and frame strips for looking closely.
   node tools/shots.mjs out-dir spec.json   where spec is a list of { name, url, size?, steps?, full?, strip? } */
import { mkdirSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { serve } from "./serve.mjs";
import { launch, FILM_SEEN } from "./browser.mjs";

const [out, specFile] = process.argv.slice(2);
if (!out || !specFile) throw new Error("Usage: node tools/shots.mjs <out-dir> <spec.json>");
mkdirSync(out, { recursive:true });
const { server, url } = await serve(0), browser = await launch();
const SIZES = { phone:[390, 844], small:[360, 640], desk:[1280, 860] };

async function run(s) {
  const [width, height] = SIZES[s.size || "phone"];
  const ctx = await browser.newContext({ viewport:{ width, height }, deviceScaleFactor:s.size === "desk" ? 1 : 2, hasTouch:s.size !== "desk", isMobile:s.size !== "desk", reducedMotion:s.reduced ? "reduce" : "no-preference" }); await ctx.addInitScript(FILM_SEEN);
  const page = await ctx.newPage(), errors = [];
  page.on("pageerror", e => errors.push(e.message)); page.on("console", m => m.type() === "error" && errors.push(m.text()));
  await page.goto(url + s.url); await page.waitForTimeout(s.wait ?? 900);
  for (const st of s.steps || []) {
    if (st.tap) await page.locator(st.tap).first().click({ timeout:5000 });
    if (st.fill) await page.locator(st.fill[0]).first().fill(st.fill[1]);
    if (st.eval) await page.evaluate(st.eval);
    if (st.scroll != null) await page.evaluate(y => window.scrollTo(0, y), st.scroll);
    if (st.hold) { const b = await page.locator(st.hold).first().boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); }
    if (st.release) await page.mouse.up();
    if (st.shot) await page.screenshot({ path:`${out}/${s.name}-${st.shot}.png` });
    await page.waitForTimeout(st.wait ?? 350);
  }
  if (s.strip) {
    const { n = 8, every = 150, start } = s.strip, files = [];
    if (start) await page.evaluate(start);
    for (let i = 0; i < n; i++) { const f = `${out}/.${s.name}-${i}.png`; await page.screenshot({ path:f, scale:"css" }); files.push(f); await page.waitForTimeout(every); }
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...files.flatMap(f => ["-i", f]), "-filter_complex", `${files.map((_, i) => `[${i}]scale=${s.strip.w || 240}:-1[a${i}]`).join(";")};${files.map((_, i) => `[a${i}]`).join("")}hstack=inputs=${n}`, `${out}/${s.name}-strip.png`]);
    files.forEach(f => execFileSync("rm", [f]));
  } else if (!s.noFinal) await page.screenshot({ path:`${out}/${s.name}.png`, fullPage:!!s.full });
  if (errors.length) console.log(s.name, "ERRORS", errors.slice(0, 3).map(e => e.slice(0, 260)));
  await ctx.close();
}
const spec = JSON.parse(readFileSync(specFile, "utf8"));
const AT_ONCE = +process.env.SHOTS_AT_ONCE || 3; // fewer at a time on a busy machine
for (let i = 0; i < spec.length; i += AT_ONCE) await Promise.all(spec.slice(i, i + AT_ONCE).map(s => run(s).catch(e => console.log(s.name, "FAILED", e.message.split("\n")[0]))));
await browser.close(); server.close();
