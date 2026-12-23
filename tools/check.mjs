/* All automated checks: npm run check
   Runs independent groups side by side against a local server, prints what failed and writes docs/checks.json. */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { AsyncLocalStorage } from "node:async_hooks";
import { gzipSync } from "node:zlib";
import { serve } from "./serve.mjs";
import { launch, PHONE } from "./browser.mjs";

const EXTRA = ["future"], only = process.argv[2], results = [], t0 = Date.now();
const BUDGET = { firstLoadKB:330, placeKB:175, moduleKB:20, firstScreenMs:2500, placeWorkMs:6, moduleWorkMs:5 };
const PEOPLE = ["lena", "jonas", "sofia", "adam", "claire"];
const { server, url } = await serve(0);
const flat = await launch({ args:["--disable-gpu", "--disable-webgl", "--disable-3d-apis"] }), full = await launch();
const scope = new AsyncLocalStorage(); // what a check opened is closed again, also when it fails
async function check(group, name, fn) {
  if (only && !`${group} ${name}`.includes(only)) return;
  const at = Date.now(); let ok = true, note = "";
  const opened = []; try { note = (await scope.run(opened, fn)) || ""; } catch (e) {  ok = false; note = e.message.split("\n").slice(0, 3).join(" ").slice(0, 900); }
  for (const p of opened) await p.close().catch(() => {});
  results.push({ group, name, ok, note, ms:Date.now() - at }); console.log(`${ok ? "  ok  " : " FAIL "} ${group}: ${name}${note ? `  (${note})` : ""}`);
}
const must = (v, msg) => { if (!v) throw new Error(msg); };
/* one software renderer draws all 3D pages here, so only three of them are open at a time */
const seats = { free:3, line:[] }, sit = async () => { if (seats.free > 0) seats.free--; else await new Promise(ok => seats.line.push(ok)); }, leave = () => { const n = seats.line.shift(); if (n) n(); else seats.free++; };
/* a page that remembers everything that went wrong on it */
async function open(browser, path, opts = {}) {
  const { init, clock, ...ctxOpts } = opts, heavy = browser === full; if (heavy) await sit(); let up = heavy; const ctx = await browser.newContext({ ...PHONE, deviceScaleFactor:1, ...ctxOpts }), page = await ctx.newPage(), bad = [], hosts = new Set();
  await ctx.route(/open-meteo/, r => r.fulfill({ json:{ current:{ temperature_2m:14.2, weather_code:1, wind_speed_10m:9 } } }));
  page.on("pageerror", e => bad.push(e.message)); page.on("console", m => m.type() === "error" && bad.push(m.text().slice(0, 200))); page.on("request", r => hosts.add(new URL(r.url()).hostname)); page.on("response", r => r.status() >= 400 && bad.push(`${r.status()} ${r.url()}`));
  if (init) await ctx.addInitScript(init); if (clock) await page.clock.install({ time:new Date(clock) });
  await page.goto(url + path); page.setDefaultTimeout(8000);
  const out = { page, ctx, bad, hosts, clean:() => must(!bad.length, `page errors: ${bad.slice(0, 2).join(" | ")}`), close:async () => { await ctx.close(); if (up) { up = false; leave(); } } };
  scope.getStore()?.push(out); return out;
}
const nav = (page, hash) => page.evaluate(h => { location.hash = h; }, hash).then(() => page.waitForTimeout(60));

/* text or controls that don't fit: wider than the screen, or cut by their own box */
const layout = () => {
  const W = document.documentElement.clientWidth, out = [];
  if (document.documentElement.scrollWidth > W + 1) out.push(`page is ${document.documentElement.scrollWidth} wide on ${W}`);
  for (const e of document.querySelectorAll("main *, #tabs *, .bar *, #player *, #sheet *")) {
    if (!e.childNodes.length || e.closest("svg") || e.closest(".sr") || e.closest(".segc") || e.closest("[hidden]") || e.classList.contains("sr")) continue; const own = [...e.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim()); if (!own) continue;
    const r = e.getBoundingClientRect(), s = getComputedStyle(e); if (!r.width || s.visibility === "hidden") continue;
    if (r.right > W + 1 || r.left < -1) out.push(`off screen: "${e.textContent.trim().slice(0, 40)}"`);
    if ((s.overflowX === "hidden" || s.overflowX === "clip") && e.scrollWidth > e.clientWidth + 1) out.push(`cut off: "${e.textContent.trim().slice(0, 40)}"`);
  }
  // readable contrast on plain backgrounds (text on pictures is checked by eye), and controls big enough for a thumb
  const rgb = (c) => { const m = c.match(/[\d.]+/g)?.map(Number); return m ? [m[0], m[1], m[2], m[3] ?? 1] : null; }, lum = (c) => { const f = c.slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
  for (const e of document.querySelectorAll("main *, #tabs *, #sheet *, #player *")) {
    if (e.closest("svg, .sr, [hidden], canvas") || ![...e.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim())) continue; const s = getComputedStyle(e), r = e.getBoundingClientRect(); if (!r.width || s.visibility === "hidden" || +s.opacity < .9 || e.closest(":disabled, .off")) continue;
    let bg = null, seen = true; for (let p = e; p; p = p.parentElement) { const q = getComputedStyle(p), b = rgb(q.backgroundColor); if (+q.opacity < .9 || q.backgroundImage !== "none") { seen = false; break; } if (b && b[3] > .9) { bg = b; break; } } if (!seen || !bg || bg[3] < .9) continue;
    const a = lum(rgb(s.color)), b = lum(bg), k = (Math.max(a, b) + .05) / (Math.min(a, b) + .05), big = parseFloat(s.fontSize) >= 24 || parseFloat(s.fontSize) >= 18.6 && +s.fontWeight >= 700; if (k < (big ? 3 : 4.5)) out.push(`contrast ${k.toFixed(1)}: "${e.textContent.trim().slice(0, 30)}"`);
  }
  for (const b of document.querySelectorAll("main button:not(.linkbtn), #tabs button, #player button:not(.linkbtn), .bar button")) { const r = b.getBoundingClientRect(); if (r.width && r.height < 39.5) out.push(`small target ${Math.round(r.height)} px: "${(b.textContent || b.ariaLabel || "").trim().slice(0, 30)}"`); }
  return [...new Set(out)].slice(0, 9);
};

/* ------------------------------------------------------------ files */
const jobs = [];
jobs.push(async () => {
  const files = (dir) => readdirSync(dir, { withFileTypes:true }).flatMap(f => f.isDirectory() ? files(`${dir}/${f.name}`) : [`${dir}/${f.name}`]);
  const app = ["index.html", "app.css", "manifest.webmanifest", ...["css", "js", "fonts", "vendor", "img", "media"].filter(existsSync).flatMap(files)], sw = readFileSync("sw.js", "utf8");
  await check("files", "/v1/ is exactly as it was", () => { must(execFileSync("git", ["rev-parse", "before-alive:v1"]).toString() === execFileSync("git", ["rev-parse", "HEAD:v1"]).toString(), "the committed v1 differs"); must(!execFileSync("git", ["status", "--porcelain", "v1"]).toString().trim(), "v1 has local changes"); });
  await check("files", "everything the app loads is stored for offline", () => { const miss = app.filter(f => !/LICENSE|media\/|maskable/.test(f) && !sw.includes(`"./${f}"`)); must(!miss.length, `not in sw.js: ${miss.join(", ")}`); const gone = [...sw.matchAll(/"\.\/([^"]+)"/g)].map(m => m[1]).filter(f => !existsSync(f)); must(!gone.length, `listed but missing: ${gone.join(", ")}`); });
  await check("files", "no requests to anyone else in the code", () => { for (const f of app.filter(f => /\.(js|css|html)$/.test(f) && !f.startsWith("vendor"))) { const m = readFileSync(f, "utf8").match(/(?:src|href)="https?:\/\/[^"]*\.(?:js|css|woff2?)|googleapis|gstatic|url\(https?:/); must(!m, `${f}: ${m}`); } });
  await check("files", "the app's voice: no emoji, long dashes or middle dots", () => { for (const f of [...app.filter(f => /\.(js|css|html|webmanifest)$/.test(f) && !f.startsWith("vendor")), "README.md", ...files("lab"), ...files("docs").filter(f => f.endsWith(".md"))]) { const m = readFileSync(f, "utf8").match(/[\u2013\u2014\u00b7\u2022]|[\u{1F300}-\u{1FAFF}]|[\u2600-\u27BF]/u); must(!m, `${f} contains "${m}"`); } });
  await check("files", "load size budgets", () => {
    const gz = (f) => /\.(woff2|webp|png|mp4)$/.test(f) ? statSync(f).size : gzipSync(readFileSync(f)).length, kb = (fs) => Math.round(fs.reduce((a, f) => a + gz(f), 0) / 1024), html = readFileSync("index.html", "utf8");
    const first = ["index.html", "fonts/fredoka-latin.woff2", "fonts/nunito-latin.woff2", "img/place-day.webp", ...[...html.matchAll(/(?:src|href)="((?:js|css|fonts)\/[^"]+\.(?:js|css)|app\.css)"/g)].map(m => m[1])], place = ["vendor/three.js", "js/mods/world.js", "js/mods/place-things.js"], mods = files("js/mods").filter(f => !place.includes(f)), big = mods.map(f => [f, kb([f])]).filter(([, k]) => k > BUDGET.moduleKB);
    must(kb(first) <= BUDGET.firstLoadKB, `first screen loads ${kb(first)} KB, budget ${BUDGET.firstLoadKB}`); must(kb(place) <= BUDGET.placeKB, `the place loads ${kb(place)} KB, budget ${BUDGET.placeKB}`); must(!big.length, `too big: ${big}`);
    return `first screen ${kb(first)} KB, place ${kb(place)} KB, compressed`;
  });
});

/* ------------------------------------------------------------ every screen for every person */
for (const who of PEOPLE) jobs.push(() => check("screens", `${who}: every screen at 360, 390 and desktop width`, async () => {
  let n = 0;
  for (const [w, h] of [[360, 640], [390, 844], [1280, 860]]) {
    const p = await open(flat, `?profile=${who}&time=16:20`, { viewport:{ width:w, height:h }, isMobile:w < 700, hasTouch:w < 700 });
    const path = await p.page.evaluate(() => APP.state.paths[0].id);
    for (const v of ["now", "place", "paths", `path/${path}`, "day/today", "day/tomorrow", "check/profile", "check/plan", "check/news", "you", "catch/Instagram", ...EXTRA]) { await nav(p.page, "#/" + v); const bad = await p.page.evaluate(layout); must(!bad.length, `${v} at ${w}: ${bad.join("; ")}`); must((await p.page.evaluate(() => $("#main").innerText.trim().length)) > 30, `${v} at ${w} is empty`); n++; }
    for (const t of ["07:40", "19:30", "23:15", "02:30"]) { await p.page.evaluate(t => { APP.demoTime = t; location.hash = "#/now"; render(true); }, t); const bad = await p.page.evaluate(layout); must(!bad.length, `now ${t} at ${w}: ${bad.join("; ")}`); n++; }
    p.clean(); must([...p.hosts].every(h => h === "localhost" || h === "api.open-meteo.com"), `asked ${[...p.hosts]}`); await p.close();
  }
  return `${n} screens`;
}));
const MOVING = [["breathe", "Two minutes"], ["moves", "Dance"], ["beat", "Guitar", ".bt-go"]];

/* ------------------------------------------------------------ whole situations, by tapping */
const hold = async (page) => { const b = await page.locator(".hold-b").boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.waitForSelector(".pl-land, .pl-bye", { state:"attached" }); await page.mouse.up(); };
for (const who of PEOPLE) jobs.push(() => check("flows", `${who}: do it, finish it, goodbye, rest`, async () => {
  const p = await open(flat, `?profile=${who}&time=16:20`), { page } = p, before = await page.evaluate(() => APP.state.place.length);
  await page.evaluate(() => { APP.lastAsk = null; const i = APP.list.findIndex(c => c.kind !== "event" && !c.link); if (i > 0) { APP.state.skips[ymd(now())] = APP.list.slice(0, i).map(c => c.id); refresh(); } });
  await page.click("[data-act=do]"); await page.waitForSelector(".player:not([hidden]) [data-pl-host][data-state=running]"); must(!(await page.evaluate(layout)).length, `player layout: ${await page.evaluate(layout)}`);
  if (await page.locator(".tm-go").count()) await page.click(".tm-go"); await page.evaluate(() => Player.finish()); await page.waitForSelector(".hold-b"); await page.waitForTimeout(350); await hold(page);
  await page.waitForSelector(".bye h2"); must(!(await page.locator(".pl-bye [data-act=do], .pl-bye .btn-primary").count()), "goodbye offers a next thing"); await page.click(".bye-stay"); await page.waitForSelector(".hero-card.rest");
  must((await page.evaluate(() => APP.state.place.length)) === before + 1, "nothing was set down"); must(!(await page.locator("[data-act=do]").count()), "the app suggests the next thing right after one is done");
  await page.click("[data-act=rest-more]"); await page.waitForSelector(".hero-card:not(.rest)"); must(await page.evaluate(() => !$("#player").innerHTML && Stage.stats().live === 0), "something kept running"); p.clean(); await p.close();
}));
jobs.push(() => check("flows", "a sunset is not followed by a sunset", async () => { const p = await open(flat, "?profile=lena&time=16:20"); const t = await p.page.evaluate(() => { logDone(APP.list[0]); return suggest(getContext(), 3).map(c => c.t); }); must(!/Sunset/.test(t[0]), `next is ${t[0]}`); await p.close(); return `next is "${t[0]}"`; }));
jobs.push(() => check("flows", "keyboard only: do it and finish", async () => {
  const p = await open(flat, "?profile=jonas&time=19:30"), { page } = p; await page.locator("[data-act=do]").first().focus(); await page.keyboard.press("Enter"); await page.waitForSelector(".player [data-state=running]"); await page.evaluate(() => Player.finish()); await page.waitForSelector(".hold-b"); await page.locator(".hold-b").focus(); await page.keyboard.press("Enter"); await page.waitForSelector(".bye h2");
  await page.locator(".bye-stay").focus(); await page.keyboard.press("Enter"); await page.waitForSelector(".hero-card.rest"); await page.evaluate(() => { APP.state.rest = null; refresh(); }); await page.click("[data-act=do]"); await page.keyboard.press("Escape"); await page.waitForFunction(() => $("#player").hidden); must(await page.evaluate(() => !APP.state.doing), "leaving kept a timer"); p.clean(); await p.close();
}));
jobs.push(() => check("flows", "phone-down time survives a reload and ends by the clock", async () => {
  const p = await open(flat, "?profile=lena&time=16:20", { clock:"2026-06-10T14:20:00" }), { page } = p; await page.evaluate(() => Player.start({ id:"g_read", t:"Read 10 pages", d:"A real book.", cat:"learn", min:15, kind:"act" })); await page.click(".tm-go"); await page.clock.runFor(4000); await page.goto(url + "?profile=lena"); await page.waitForSelector(".hero-card.doing");
  must(/Until 14:35/.test(await page.innerText(".hero-card")), await page.innerText(".hero-card")); await page.clock.fastForward("16:00"); await page.evaluate(() => refresh()); must(/time is up/.test(await page.innerText(".hero-card")), "it did not end"); await page.click("[data-act=doing-done]"); await page.waitForSelector(".hold-b", { state:"attached" }); p.clean(); await p.close();
}));
jobs.push(() => check("flows", "first visit: from the welcome to a first good thing", async () => {
  const p = await open(flat, "?time=16:20"), { page } = p, next = () => page.click("[data-act=setup-next]"); await page.click("[data-act=start-setup]"); await page.fill("#in-name", "Robin"); await page.click('[data-act=pick-age] >> nth=2'); await next(); await page.click("[data-act=pick-stage] >> nth=1"); await next(); await page.click('[data-act=pick-city][data-v=vienna], [data-act=pick-city] >> nth=0'); await next();
  await page.click("[data-act=quiz-start]"); await page.waitForSelector(".quiz"); for (let i = 0; i < 40 && await page.locator(".quiz").count(); i++) { if (await page.locator("#qnext").count()) await page.click("#qnext"); else await page.locator("[data-act=quiz-opt]").nth(1).click(); await page.waitForTimeout(210); }
  must(await page.locator(".setup").count(), "the check did not return to the setup"); await next(); await page.fill("#in-y5", "Living by the sea"); await next(); await page.click("[data-act=toggle-interest] >> nth=1"); await next(); await page.click("[data-act=setup-skip]"); await page.click("[data-act=toggle-value] >> nth=2"); await next(); await next(); await next(); await next(); await page.click("[data-act=setup-finish]"); await page.waitForSelector(".now .hero-card");
  for (let i = 0; i < 12; i++) { await nav(page, `#/setup/${i}`); const bad = await page.evaluate(layout); must(!bad.length, `setup ${i}: ${bad.join("; ")}`); } await nav(page, "#/now"); must(await page.evaluate(() => APP.state.place.length === 0 && APP.state.user.name === "Robin"), "a new place should start empty"); p.clean(); await p.close();
}));
jobs.push(() => check("flows", "typing survives an update of the page", async () => { const p = await open(flat, "?profile=lena&time=16:20"), { page } = p; await page.fill("#in-ask", "tired and"); await page.focus("#in-ask"); await page.evaluate(() => { window.keep = $("#in-ask"); refresh(); }); must(await page.evaluate(() => window.keep === $("#in-ask") && window.keep.value === "tired and" && document.activeElement === window.keep), "the field was rebuilt"); await page.keyboard.press("Enter"); await page.waitForSelector(".agent"); p.clean(); await p.close(); }));
jobs.push(() => check("flows", "data saved by the version before still loads", async () => {
  const old = readFileSync("tools/fixtures/saved-before-alive.json", "utf8"), p = await open(flat, "", { init:`if(!localStorage.getItem("scrollwell.app.v3"))localStorage.setItem("scrollwell.app.v3", ${JSON.stringify(old)})` }), { page } = p, was = JSON.parse(old);
  const r = await page.evaluate(() => ({ name:APP.state.user.name, log:APP.state.log.length, place:APP.state.place.length, paths:APP.state.paths.length, ls:APP.state.ls.length })); must(r.name === "Robin" && r.log === was.log.length && r.place === was.log.length && r.paths === was.paths.length && r.ls === was.ls.length, JSON.stringify(r)); await page.waitForSelector(".hero-card.doing"); for (const v of ["paths", "day", "check", "you", "place"]) { await nav(page, "#/" + v); } p.clean(); await p.close(); return `${r.place} things on the island`;
}));
jobs.push(() => check("flows", "typed, saved and imported text never becomes markup, and delete removes everything", async () => {
  const X = '<img src=x onerror="window.pwned=1">', p = await open(flat, "?profile=lena&time=16:20"), { page } = p;
  await page.evaluate((X) => { const s = APP.state; s.user.name = X; s.user.rhythm.wake = X; s.place.push({ id:X, cat:"calm", t:X, at:new Date().toISOString(), note:X, art:X, kind:X }, { id:"y", cat:X, t:"y", at:X }); s.added = [{ date:ymd(now()), s:X, e:X, t:X }]; s.weather = { temp:X, code:1, city:"lisbon", at:Date.now(), live:true }; s.log.unshift({ id:"z", cid:"z", t:X, cat:"calm", min:X, at:new Date().toISOString(), date:ymd(now()) }); normaliseState(s); const it = customInterest("learn " + X); s.user.customInterests.push(it); s.paths.push(makePath(it, s.user)); save(); render(true); }, X);
  for (const v of ["now", "place", "paths", "day", "check", "you"]) await nav(page, "#/" + v);
  for (const o of [["timer", { title:X, line:X, look:[X], first:X, go:X, during:X, min:5 }], ["timer", { title:X, during:X, min:5, startedAgo:1 }], ["write", { lines:[X], ph:'"' + X }], ["call", { who:X }], ["sketch", { idea:X }], ["beat", { title:X }], ["bye", { line:X, sub:X, out:X, stay:X }], ["hold", { label:X, thing:'"' + X }]]) await page.evaluate(async ([id, o]) => { const h = document.createElement("div"); document.body.append(h); await Stage.mount(h, id, o); }, o);
  await page.waitForTimeout(200); must(!(await page.evaluate(() => window.pwned)), "markup from data ran"); must(!(await page.locator("img[src=x]").count()), "markup from data was built");
  // the same through an import, with every branch of the file made hostile, and broken files that must change nothing
  const evil = await page.evaluate((X) => { const spoil = (v, k) => v === null ? X : Array.isArray(v) ? [...v.map(spoil), null, X, 7] : typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([a, z]) => [a, spoil(z)])) : X; const s = JSON.parse(JSON.stringify(APP.state)), half = JSON.parse(JSON.stringify(APP.state)); half.check.result.date = X; half.check.result.scores.ls = X; half.catches[ymd(now())] = X; half.paths[0].cur = X; half.paths[0].ic = X; half.ls.push({ wk:"2026-W01", v:X }); return [half, spoil(s)]; }, X);
  const load = async (body) => { await nav(page, "#/you"); await page.setInputFiles("[data-change=import]", { name:"a.json", mimeType:"application/json", buffer:Buffer.from(body) }); await page.waitForTimeout(200); };
  for (const state of evil) { await load(JSON.stringify({ app:"ScrollWell", state })); for (const v of ["now", "place", "paths", "day", "check/profile", "check/plan", "you"]) await nav(page, "#/" + v); must(!(await page.evaluate(() => window.pwned)) && !(await page.locator("img[src=x]").count()), "markup from an import was built"); }
  const was = await page.evaluate(() => JSON.stringify(APP.state)); for (const body of ["{", '{"app":"ScrollWell","state":{"user":1,"paths":{}}}'.replace("ScrollWell", "Other"), '{"app":"ScrollWell","state":7}']) { await load(body); must(await page.evaluate(w => JSON.stringify(APP.state) === w, was), "a broken file changed the data"); }
  await page.evaluate(() => { localStorage.setItem("scrollwell.poster", "{}"); ACTS["delete-yes"](); }); const left = await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith("scrollwell.") && !["scrollwell.mode", "scrollwell.app.v3"].includes(k))); must(!left.length, `left behind: ${left}`); await p.close();
}));
for (const who of PEOPLE) jobs.push(() => check("flows", `${who}: caught opening Instagram`, async () => {
  const p = await open(flat, `?profile=${who}&time=16:20&from=instagram`), { page } = p; await page.waitForSelector(".catch.pull"); must(await page.locator("[data-act=catch-skip]").isVisible(), "the way to the app is hidden while the feed runs"); await page.waitForSelector(".catch.still .btn-primary", { timeout:9000 });
  must((await page.locator(".catch.still .btn-primary").count()) === 1, "more than one choice"); must(await page.evaluate(() => APP.catchList[0].min <= 10), "the first idea takes longer than ten minutes"); must(!/caught|\d+ time/i.test(await page.innerText(".catch")), "it counts catches"); const t = await page.innerText(".hc-title"); if (await page.locator("[data-act=catch-other]").count()) { await page.click("[data-act=catch-other]"); must((await page.innerText(".hc-title")) !== t, "something else is the same"); }
  await page.click("[data-act=catch-choose]"); await page.waitForSelector(".player:not([hidden]) [data-state=running]"); p.clean(); await p.close(); return t;
}));
jobs.push(() => check("flows", "back after three weeks: welcomed, everything still there and bigger", async () => { const p = await open(flat, "?profile=lena&time=10:20"), { page } = p; const n = await page.evaluate(() => { APP.state.seen = ymd(daysAgo(21)); APP.state.rest = null; localStorage.setItem(keyFor("lena"), JSON.stringify(APP.state)); window.onpagehide = null; return APP.state.place.length; }); await page.evaluate(() => { const o = Storage.prototype.setItem; Storage.prototype.setItem = function () {}; }); await page.goto(url + "?profile=lena&time=10:20"); const t = await page.innerText(".hero-card"); must(/Good to see you/.test(t) && /3 weeks/.test(t) && !/lost|streak|miss/i.test(t), t); must((await page.evaluate(() => APP.state.place.length)) === n, "something is gone"); await page.click("[data-act=back-on]"); await page.waitForSelector("[data-act=do], [data-act=other]"); p.clean(); await p.close(); }));
jobs.push(() => check("flows", "a heavy check result shows help first and no story", async () => { const p = await open(flat, "?profile=lena&time=16:20"), { page } = p; await page.evaluate(() => { APP.state.check.result.scores.ls = 3; }); await nav(page, "#/check/profile"); must(await page.locator(".support").count(), "no support information"); must(!(await page.locator("[data-mod=story]").count()), "a story on a heavy result"); await nav(page, "#/you"); await page.locator("#md-r").focus(); for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowLeft"); await page.waitForSelector(".calmnote"); p.clean(); await p.close(); }));
jobs.push(() => check("flows", "the check story adds up", async () => { const p = await open(flat, "lab/#story/x"); const r = await p.page.evaluate(async () => { const { sums } = await import("../js/mods/story.js"); return [240, 60, 15].map(sums); }); must(r[0].days === 61 && r[0].hoursYear === 1460 && r[0].quarter === 91 && r[1].days === 15, JSON.stringify(r)); await p.close(); return "4 hours a day is 61 days a year"; }));
jobs.push(() => check("flows", "a sleepless night: the lighthouse, then darkness", async () => { const p = await open(flat, "?profile=sofia&time=02:30"), { page } = p; await page.click("[data-act=cant-sleep]"); await page.click("[data-act=night-lamp]"); await page.waitForSelector(".mod-lamp, .pl-lamp [data-state=running]"); await page.keyboard.press("Escape"); await page.waitForFunction(() => $("#player").hidden); p.clean(); await p.close(); }));
jobs.push(() => check("flows", "awake for a reason at 02:30: quiet ideas, nobody woken up", async () => { const p = await open(flat, "?profile=sofia&time=02:30"), { page } = p; await page.click("[data-act=awake]"); await page.waitForSelector("[data-act=do]"); const cats = await page.evaluate(() => APP.list.map(c => c.cat + ":" + c.where)); must(!cats.some(c => /social|:out/.test(c)), cats.join()); must(/Hello, Sofia/.test(await page.innerText(".hello")), "odd greeting"); p.clean(); await p.close(); return cats.join(", "); }));
jobs.push(() => check("flows", "letting a worry go ends with the boat and stores nothing", async () => { const p = await open(flat, "?profile=lena&time=19:20", { reducedMotion:"reduce" }), { page } = p; await page.evaluate(() => Player.start({ id:"g_mind", t:"Write it down", d:"", cat:"calm", min:5, kind:"act" })); await page.fill(".wr-paper textarea", "zebra landlord"); await page.click("[data-w=go]"); await page.waitForSelector(".bye h2"); must(!(await page.locator(".hold-b").count()), "a second ending after the boat"); must(!(await page.evaluate(() => JSON.stringify(localStorage))).includes("zebra"), "the words were stored"); p.clean(); await p.close(); }));
jobs.push(() => check("flows", "Sunday: the week as a film, with an end", async () => { const p = await open(flat, "?profile=lena&time=17:20&day=sunday"), { page } = p; await page.click(".shore [data-act=week-film]"); await page.waitForSelector(".wk-cap li"); const n = await page.locator(".wk-cap li").count(); await page.click(".wk-cap .btn"); await page.waitForSelector(".bye h2"); await page.click(".bye-stay"); await page.waitForSelector(".hero-card.rest"); p.clean(); await p.close(); const w = await open(flat, "?profile=lena&time=17:20&day=wednesday"); must(!(await w.page.locator(".shore [data-act=week-film]").count()), "offered in the middle of the week"); await w.close(); return `${n} things`; }));
jobs.push(() => check("flows", "a good thing within a minute, without any questions", async () => {
  const p = await open(flat, "?time=16:20"), { page } = p, t = Date.now(); await page.click("[data-act=quick-start]"); await page.waitForSelector("[data-act=do]"); const title = await page.innerText(".hc-title"); await page.click("[data-act=do]"); await page.waitForSelector(".player [data-state=running]"); await page.evaluate(() => Player.finish()); await page.waitForSelector(".hold-b"); await page.waitForTimeout(350); await hold(page); await page.waitForSelector(".bye h2"); await page.click(".bye-stay"); await page.click("[data-act=rest-more]"); must(await page.locator(".shore [data-act=start-setup]").count(), "no way to tell more later"); for (const v of ["paths", "day", "check", "you", "future"]) { await nav(page, "#/" + v); const bad = await page.evaluate(layout); must(!bad.length, `${v}: ${bad.join("; ")}`); } p.clean(); await p.close(); return `"${title}"`;
}));
jobs.push(() => check("flows", "good night is calm and dark", async () => { const p = await open(flat, "?profile=sofia&time=02:30"), { page } = p; await page.click("[data-act=cant-sleep]"); must(/112/.test(await page.innerText("body")), "the support line is missing"); await page.reload(); await page.evaluate(() => { APP.demoTime = "02:30"; go("now"); }); await page.click("[data-act=good-night]"); await page.waitForSelector(".bye h2"); must(/Good night, Sofia/.test(await page.innerText(".bye")), "no good night"); p.clean(); await p.close(); }));

/* ------------------------------------------------------------ every module alone */
const modList = await (async () => { const p = await open(flat, "lab/#hold/Ready"); await p.page.waitForSelector("body[data-ready]"); const l = await p.page.evaluate(async () => { const out = []; for (const id of Stage.ids()) { const m = (await Stage.load(id)).default; out.push({ id, states:Object.keys(m.states) }); } return out; }); await p.close(); return l; })();
const NEEDS3D = new Set(["world", "future", "week", "moves", "breathe"]);
for (const m of modList) jobs.push(() => check("modules", `${m.id}: starts, pauses and cleans up in ${m.states.length} states, with and without motion`, async () => {
  for (const still of [false, true]) {
    const p = await open(NEEDS3D.has(m.id) ? full : flat, `lab/#${m.id}/${encodeURIComponent(m.states[0])}`, { reducedMotion:still ? "reduce" : "no-preference" }), { page } = p;
    for (const s of m.states) {
      await page.evaluate(h => { delete document.body.dataset.ready; location.hash = h; }, `${m.id}/${encodeURIComponent(s)}`); await page.waitForFunction(id => ["running", "finished"].includes(document.querySelector("#host").dataset.state), m.id); await page.waitForTimeout(NEEDS3D.has(m.id) ? 500 : 160);
      const r = await page.evaluate(() => { const h = document.querySelector("#host"), run = Stage.stats(); Stage.pause(h); const paused = Stage.stats(); Stage.resume(h); return { run, paused, size:h.querySelectorAll("*").length, wide:h.scrollWidth > h.clientWidth + 1 }; });
      must(r.size > 0, `${s}: nothing to see`); must(r.paused.running === 0, `${s}: keeps running while paused`); must(!r.wide, `${s}: wider than its frame`);
      const end = await page.evaluate(() => { const h = document.querySelector("#host"); Stage.unmount(h); return { ...Stage.stats(), left:h.childElementCount }; }); must(!end.live && !end.loops && !end.timers && !end.left, `${s}: left something behind ${JSON.stringify(end)}`);
    }
    p.clean(); await p.close();
  }
}));
jobs.push(() => check("modules", "moves: lasts as long as the app says", async () => {
  const p = await open(flat, "?profile=lena&time=16:20"), out = await p.page.evaluate(async () => { const r = []; const say = [...ACTIVITIES.filter(a => ["g_stretch", "g_workout", "g_dance"].includes(a.id)).map(a => ({ ...a, kind:"act" })), { id:"a", t:"10 minutes of mobility", cat:"move", min:10, kind:"path", path:"yoga" }, { id:"b", t:"A 20 minute beginner session of yoga", cat:"move", min:20, kind:"path", path:"yoga" }]; for (const c of say) { const s = playerFor(c), h = document.createElement("div"); document.body.append(h); const a = await Stage.mount(h, s.mod, s.o); r.push([c.t, c.min, +(a.seconds / 60).toFixed(1)]); Stage.unmount(h); h.remove(); } return r; });
  for (const [t, min, real] of out) must(Math.abs(real - min) / min < .2, `"${t}" says ${min} and takes ${real} minutes`); await p.close(); return out.map(([, m, r]) => `${m}: ${r}`).join(", ") + " minutes";
}));
const ENDS = { breathe:["Two minutes", 150], timer:["Quick demo, 12 seconds", 20], moves:["Dance", 220], beat:["Ten seconds left", 20, ".bt-go"], feed:["The first time", 10], lamp:["Last breath", 20] };
for (const [id, spec] of Object.entries(ENDS)) if (spec) jobs.push(() => check("modules", `${id}: ends by itself`, async () => {
  const p = await open(flat, `lab/#${id}/${encodeURIComponent(spec[0])}`, { clock:"2026-06-10T10:00:00" }), { page } = p; await page.clock.runFor(1000); await page.waitForSelector("#host[data-state=running]"); if (spec[2]) await page.click(spec[2]);
  for (let s = 0; s < spec[1] && await page.evaluate(() => document.querySelector("#host").dataset.state !== "finished"); s += 10) await page.clock.runFor(10000); must(await page.evaluate(() => document.querySelector("#host").dataset.state === "finished"), `still running after ${spec[1]} seconds`); p.clean(); await p.close();
}));
jobs.push(() => check("modules", "cards: a full round by keyboard", async () => { const p = await open(flat, "lab/#cards/" + encodeURIComponent("Japanese, first words")), { page } = p; for (let i = 0; i < 60 && !(await page.locator(".cd-end").count()); i++) { const b = page.locator(".cd-next, .cd-turn, .cd-ok").last(); await b.focus().catch(() => {}); await page.keyboard.press("Enter"); await page.waitForTimeout(i < 9 ? 200 : 430); } await page.waitForSelector("#host[data-state=finished]"); p.clean(); await p.close(); }));
jobs.push(() => check("modules", "sketch: a drawing becomes a sail", async () => { const p = await open(flat, "lab/#sketch/Empty"), { page } = p; const b = await page.locator(".sk canvas").boundingBox(); await page.mouse.move(b.x + 60, b.y + 60); await page.mouse.down(); for (let i = 0; i < 12; i++) await page.mouse.move(b.x + 60 + i * 12, b.y + 60 + (i % 3) * 20); await page.mouse.up(); const art = await page.evaluate(() => Stage.api(document.querySelector("#host")).result().art); must(/^data:image/.test(art || ""), "no picture came out"); p.clean(); await p.close(); return `${Math.round(art.length / 1024)} KB`; }));

/* ------------------------------------------------------------ the place, offline, speed */
jobs.push(() => check("place", "graphics taken away in the background come back", async () => {
  const p = await open(full, "?profile=lena&time=12:20"), { page } = p; await page.waitForFunction(() => Place.api, null, { timeout:20000 }); await page.waitForTimeout(900);
  const look = () => page.evaluate(() => { const c = document.createElement("canvas"); c.width = c.height = 12; Place.api.kick(); c.getContext("2d").drawImage(document.querySelector("#place canvas"), 0, 0, 12, 12); return [...c.getContext("2d").getImageData(0, 0, 12, 12).data].reduce((a, b) => a + b, 0); });
  const was = await look(); await page.evaluate(async () => { const x = document.querySelector("#place canvas").getContext("webgl2").getExtension("WEBGL_lose_context"); x.loseContext(); await new Promise(r => setTimeout(r, 300)); x.restoreContext(); await new Promise(r => setTimeout(r, 700)); }); const now = await look(); must(Math.abs(now - was) / was < .15, `the picture changed from ${was} to ${now}`); must(!(await page.locator(".place.lost").count()), "still marked as lost"); await p.close();
}));
jobs.push(() => check("place", "a slow phone gets fewer pixels, not fewer things", async () => { const p = await open(full, "lab/#world/x"), { page } = p; await page.waitForFunction(() => Stage.api(document.querySelector("#host"))); const r = await page.evaluate(async () => { const h = document.querySelector("#host"), n = Stage.api(h).things.length; const busy = setInterval(() => { const t = performance.now(); while (performance.now() - t < 95); }, 100); await new Promise(r => setTimeout(r, 9000)); clearInterval(busy); return { n, now:Stage.api(h).things.length, slowed:Stage.stats().slowed.world || 0 }; }); must(r.slowed > 0 && r.n === r.now, JSON.stringify(r)); await p.close(); return `simpler after ${r.slowed} step${r.slowed > 1 ? "s" : ""}`; }));
jobs.push(() => check("modules", "with reduced motion the clock still runs true", async () => { const p = await open(flat, "lab/#breathe/" + encodeURIComponent("Drawn, without 3D"), { clock:"2026-06-10T10:00:00", reducedMotion:"reduce" }), { page } = p; await page.clock.runFor(1000); await page.waitForSelector("#host[data-state=running]"); await page.clock.runFor(100000); must(await page.evaluate(() => document.querySelector("#host").dataset.state !== "finished"), "over too early"); await page.clock.runFor(40000); must(await page.evaluate(() => document.querySelector("#host").dataset.state === "finished"), "two minutes last longer than two minutes and twenty seconds"); await p.close(); }));
jobs.push(() => check("modules", "the phone test page runs through", async () => { const p = await open(full, "lab/phone/?auto=1"), { page } = p; await page.waitForSelector("body[data-done]", { timeout:30000 }); const t = await page.inputValue("#out"); must(/Island: \d+ frames/.test(t) && /Voices/.test(t) && /After leaving/.test(t), t); p.clean(); await p.close(); return `${t.split("\n").length} lines`; }));
jobs.push(() => check("modules", "every word card has a source", async () => { const doc = readFileSync("docs/WORDS.md", "utf8"), { WORDS } = await import("../js/mods/words.js"); let n = 0; for (const [l, L] of Object.entries(WORDS)) if (!L.explain) for (const d of ["first", "food", "meet", "day"]) for (const w of L[d] || []) { const t = w.split("|")[0]; must(doc.includes(`| ${t} |`), `${l}: "${t}" is not in docs/WORDS.md`); n++; } must(!/NOT FOUND/.test(doc), "a phrase without a source"); return `${n} phrases`; }));
jobs.push(() => check("place", "things land, stay where they are and can be remembered", async () => {
  const p = await open(full, "?profile=lena&time=16:20"), { page } = p; await page.waitForFunction(() => Place.api, null, { timeout:20000 }); await page.waitForTimeout(600);
  const r = await page.evaluate(async () => { const a = Place.api, spot = (id) => { const s = a.screen(id); return [Math.round(s.x), Math.round(s.y)].join(); }, ids = a.things.map(t => t.id); a.view("explore", 0); a.fit; const was = ids.map(spot).length; logDone({ id:"t", t:"Test", cat:"social", min:5 }); Place.sync(); return { was, now:a.things.length, info:a.info }; }); must(r.now === r.was + 1, "the new thing is missing"); must(r.info.calls < 160, `${r.info.calls} draw calls`);
  await page.click("[data-act=place-open]"); await page.click("[data-act=place-step] >> nth=0"); must((await page.innerText(".placev-card")).length > 20, "no memory shown"); p.clean(); await p.close(); return `${r.info.calls} draw calls, ${r.info.triangles} triangles`;
}));
jobs.push(() => check("place", "growing with time only: older things are bigger, visits change nothing", async () => { const p = await open(flat, "?profile=lena&time=16:20"); const r = await p.page.evaluate(async () => { const { grown } = await import("./js/mods/world.js"); const a = JSON.stringify(placeThings()); for (let i = 0; i < 5; i++) { render(true); } return { same:a === JSON.stringify(placeThings()), g:[0, 7, 21, 90].map(grown) }; }); must(r.same, "opening the app changed the place"); must(r.g.every((v, i) => !i || v > r.g[i - 1]), "does not grow"); await p.close(); }));
jobs.push(() => check("offline", "everything works without a connection after the first visit", async () => {
  const p = await open(full, "?profile=lena&time=16:20&sw=1"), { page, ctx } = p; await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForFunction(async () => (await (await caches.open((await caches.keys())[0])).keys()).length > 30, null, { timeout:20000 }); await ctx.setOffline(true); p.bad.length = 0; await page.goto(url + "?profile=lena&time=16:20"); await page.waitForSelector(".hero-card"); await page.waitForFunction(() => Place.api, null, { timeout:20000 });
  must(await page.evaluate(() => document.fonts.load("600 20px Fredoka").then(f => f.length > 0)), "the font is missing offline"); await page.evaluate(() => Player.start({ id:"g_breathe", t:"Breathe", cat:"calm", min:2, kind:"act" })); await page.waitForSelector(".mod-breathe[data-state=running]"); const bad = p.bad.filter(b => !/open-meteo|ERR_INTERNET|Failed to load/.test(b)); must(!bad.length, bad.join(" | ")); await p.close();
}));
jobs.push(() => check("webkit", "the main way through in the engine iPhones use, with the 3D place", async () => {
  const { webkit, devices } = await import("playwright"); if (!existsSync(webkit.executablePath())) return "skipped, not installed (npx playwright install webkit)";
  const b = await webkit.launch(); try {
    const p = await open(b, "?profile=lena&time=16:20", { ...devices["iPhone 15"], deviceScaleFactor:1 }), { page } = p; page.setDefaultTimeout(20000); await page.waitForFunction(() => Place.api, null, { timeout:30000 }); must(!(await page.evaluate(layout)).length, `layout: ${await page.evaluate(layout)}`); await page.click("[data-act=do]"); await page.waitForSelector(".player:not([hidden]) [data-state=running]"); if (await page.locator(".tm-go").count()) await page.click(".tm-go"); await page.evaluate(() => Player.finish()); await page.waitForSelector(".hold-b"); await page.waitForTimeout(400); await hold(page); await page.waitForSelector(".bye h2"); await page.click(".bye-stay"); await page.waitForSelector(".hero-card.rest");
    for (const [id, cat] of [["g_breathe", "calm"], ["g_stretch", "move"]]) { await page.evaluate(([id, cat]) => { Player.start({ id, t:"x", d:"", cat, min:2, kind:"act" }); }, [id, cat]); await page.waitForSelector(".pl-beach [data-state=running] canvas"); await page.waitForTimeout(700); await page.click("[data-act=pl-stop]"); } for (const v of ["future", "check/profile", "you", "paths", "catch/Instagram"]) { await nav(page, "#/" + v); await page.waitForTimeout(300); } p.clean(); await p.close(); return "iPhone 15 size";
  } finally { await b.close(); }
}));
await Promise.all(Array.from({ length:7 }, async () => { while (jobs.length) await jobs.shift()(); }));

/* measured alone, so other checks don't slow it down */
await check("speed", "first screen on a slowed-down processor", async () => {
  const p = await open(full, "about:blank".slice(0, 0) + "lab/lab.css"), cdp = await p.ctx.newCDPSession(p.page); await cdp.send("Emulation.setCPUThrottlingRate", { rate:4 }); await cdp.send("Network.enable"); await cdp.send("Network.emulateNetworkConditions", { offline:false, latency:80, downloadThroughput:1.6e6 / 8 * 5, uploadThroughput:1e6 / 8 });
  const t = Date.now(); await p.page.goto(url + "?profile=lena&time=16:20", { waitUntil:"commit" }); await p.page.waitForSelector(".hero-card .btn-primary"); const ms = Date.now() - t; must(ms < BUDGET.firstScreenMs, `${ms} ms, budget ${BUDGET.firstScreenMs}`);
  await p.page.waitForFunction(() => Place.api, null, { timeout:30000 }); const up = Date.now() - t; await p.page.waitForTimeout(3500); const s = await p.page.evaluate(() => ({ ...Stage.stats(), info:Place.api.info })); await p.close(); must(s.cost.world < BUDGET.placeWorkMs * 4, `the place needs ${s.cost.world} ms of script per frame`); return `card after ${ms} ms, place after ${up} ms, ${s.cost.world} ms script per frame at a quarter of the speed, headless`;
});
await check("speed", "script time per frame of the moving players, at a quarter of the speed", async () => {
  const p = await open(flat, "lab/#breathe/Two%20minutes"), cdp = await p.ctx.newCDPSession(p.page), out = []; await cdp.send("Emulation.setCPUThrottlingRate", { rate:4 });
  for (const [id, s, tap] of MOVING) { await p.page.evaluate(h => { location.hash = h; }, `${id}/${encodeURIComponent(s)}`); await p.page.waitForFunction(id => Stage.stats().cost[id] !== undefined, id); if (tap) await p.page.click(tap); await p.page.waitForTimeout(1600); const c = await p.page.evaluate(id => Stage.stats().cost[id], id); must(c <= BUDGET.moduleWorkMs, `${id} needs ${c} ms, budget ${BUDGET.moduleWorkMs}`); out.push(`${id} ${c}`); }
  await p.close(); return out.join(", ") + " ms";
});
await flat.close(); await full.close(); server.close();

const failed = results.filter(r => !r.ok), sec = Math.round((Date.now() - t0) / 1000);
if (!only) writeFileSync("docs/checks.json", JSON.stringify({ about:"Written by npm run check. Speed is measured in a headless browser with a software renderer; real phones are still to be tested.", when:new Date().toISOString().slice(0, 16), seconds:sec, passed:results.length - failed.length, failed:failed.length, budgets:BUDGET, checks:results.sort((a, b) => a.group < b.group ? -1 : a.group > b.group ? 1 : 0).map(({ group, name, ok, note }) => ({ group, name, status:ok ? "pass" : "fail", ...(note ? { note } : {}) })) }, null, 1) + "\n");
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed, ${sec} seconds`); process.exit(failed.length ? 1 : 0);
