/* Opens the published site and confirms the version, the place and /v1/. node tools/live.mjs */
import { readFileSync } from "node:fs"; import { execFileSync } from "node:child_process"; import { launch, PHONE } from "./browser.mjs";
const url = "https://brunobauerquero-creator.github.io/ScrollCheck/", want = readFileSync("sw.js", "utf8").match(/VERSION = "([^"]+)"/)[1];
let got = ""; for (let i = 0; i < 40; i++) { got = (await (await fetch(`${url}sw.js?t=${Date.now()}`, { cache:"no-store" })).text()).match(/VERSION = "([^"]+)"/)?.[1]; if (got === want) break; await new Promise(r => setTimeout(r, 6000)); }
if (got !== want) throw new Error(`Live is ${got}, expected ${want}`);
const b = await launch(), p = await (await b.newContext(PHONE)).newPage(), bad = [], hosts = new Set(); p.on("pageerror", e => bad.push(e.message)); p.on("console", m => m.type() === "error" && bad.push(m.text())); p.on("request", r => hosts.add(new URL(r.url()).hostname));
await p.goto(url + "?profile=lena&time=16:20"); await p.waitForSelector(".hero-card"); await p.waitForFunction(() => Place.api, null, { timeout:30000 }); await p.waitForTimeout(2500); await p.screenshot({ path:process.argv[2] || ".shots/live.png" });
await p.evaluate(() => navigator.serviceWorker.ready); const stored = await p.evaluate(async () => (await caches.keys()).join()), title = await p.innerText(".hc-title");
const v1 = await (await fetch(url + "v1/")).text(), same = v1 === execFileSync("git", ["show", "before-alive:v1/index.html"], { maxBuffer:1e7 }).toString(); await b.close();
console.log(JSON.stringify({ version:got, stored, title, place:true, errors:bad, hosts:[...hosts], v1Unchanged:same }, null, 1)); if (bad.length || !same || !stored.includes(want)) process.exit(1);
