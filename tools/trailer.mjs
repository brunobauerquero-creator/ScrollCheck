/* Renders media/trailer.mp4 from the running app, frame by frame with a stepped clock, so it looks the same on every machine.
   node tools/trailer.mjs   (needs ffmpeg, takes a few minutes) */
import { execFileSync, spawn } from "node:child_process"; import { mkdirSync, rmSync } from "node:fs"; import { serve } from "./serve.mjs"; import { launch, FILM_SEEN } from "./browser.mjs";
const FPS = 30, W = 720, H = 1280, TMP = ".shots/trailer"; rmSync(TMP, { recursive:true, force:true }); mkdirSync(TMP, { recursive:true }); mkdirSync("media", { recursive:true });
const { server, url } = await serve(0), browser = await launch();
const ease = (k) => k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
/* each shot: where it starts, what happens at which second, what it says */
const SHOTS = [
  { q:"?profile=lena&time=16:20&from=instagram", pre:.05, s:6.6, say:[[.2, 3, "You know this moment."]], hide:".catch-foot" },
  { q:"?profile=lena&time=16:20", pre:3, s:5.6, begin:`Player.start({id:"g_read",t:"Read 10 pages",d:"",cat:"learn",min:15,kind:"act"},{spec:{mod:"timer",o:{title:"Read 10 pages",min:.092}},start:Date.now(),min:.092})`, say:[[.4, 5.2, "Put the phone down. The sun sets with your time."]], hide:".pl-top,.tm-during,.pl-bottom" },
  { q:"?profile=claire&time=12:40", pre:3, s:7.2, begin:`Player.start({id:"g_call",t:"Call someone you miss",d:"",cat:"social",min:15,kind:"act"}).then(()=>{Player.finish();Place.api.dim=()=>{}})`, wait:1.8, at:[[.5, "down"], [1.75, "up"]], say:[[3.9, 7, "What you did stays."]], hide:".pl-top .linkbtn,.bye" },
  { q:"?profile=adam&time=16:20#/future", pre:.4, begin:`location.hash="#/future"`, wait:2.6, s:8.4, scroll:[0, .78], say:[[.4, 4, "One small step at a time,"], [4.3, 8, "towards the life you described."]], hide:".fw-x,.fw-text" },
  { q:"?profile=sofia&time=02:30", pre:3, s:4.6, begin:`Player.lamp()`, wait:3, say:[[.3, 4.3, "Nothing to win. Nothing to lose. Nothing to keep up with."]], hide:".pl-top,.lp-t" },
  { q:"?profile=lena&time=10:20", pre:3, begin:`APP.state.rest=null;$(".app").style.display="none";$("#tabs").style.display="none";Place.api.view("full",10)`, wait:.6, s:4.2, title:true, say:[] },
];
async function shoot(shot, n) {
  const ctx = await browser.newContext({ viewport:{ width:390, height:693 }, deviceScaleFactor:W / 390, hasTouch:true, isMobile:true }), page = await ctx.newPage(); await ctx.addInitScript(FILM_SEEN); await page.route(/open-meteo/, r => r.abort());
  await page.clock.install({ time:new Date("2026-06-10T10:00:00") }); await page.goto(url + shot.q); await page.clock.pauseAt(new Date("2026-06-10T10:00:02")); const run = async (s) => { for (let i = 0; i < Math.round(s * 20); i++) await page.clock.runFor(50); };
  await page.waitForTimeout(400); await run(shot.pre); if (shot.pre > 1) await page.waitForFunction(() => Place.api, null, { timeout:30000, polling:200 }).catch(() => {}); if (shot.begin) { await page.evaluate(shot.begin); await page.waitForTimeout(700); await run(shot.wait || .3); await page.waitForTimeout(300); }
  await page.evaluate(({ hide, title }) => { const st = document.createElement("style"); st.textContent = `*{outline:none!important}${hide ? hide + "{opacity:0!important}" : ""}#cap{position:fixed;inset:auto 0 0;padding:120px 26px 58px;z-index:99;text-align:center;font:600 33px/1.16 Fredoka;letter-spacing:-.5px;color:#fff;text-wrap:balance;background:linear-gradient(transparent,rgba(20,28,56,.72) 60%);opacity:0;pointer-events:none}#tt{position:fixed;inset:0;z-index:99;display:grid;align-content:start;justify-items:center;padding-top:74px;text-align:center;color:#1F2A44}#tt .wm{font-size:50px}#tt .wm span{border-radius:14px;padding:0 9px}#tt svg{width:104px}#tt p{font:600 25px/1.2 Fredoka;margin-top:14px}#tt small{position:fixed;bottom:26px;left:0;right:0;font:800 17px Nunito;color:#fff;text-shadow:0 1px 8px rgba(20,28,56,.6)}`; document.head.append(st);
    const c = document.createElement("div"); c.id = "cap"; document.body.append(c); if (title) { const t = document.createElement("div"); t.id = "tt"; t.innerHTML = `${LOGO}<span class="wm">scroll<span>well</span></span><p>Less scrolling, more living.</p><small>A working prototype. The people shown are samples.</small>`; document.body.append(t); } }, shot);
  const box = shot.at && await page.locator(".hold-b").boundingBox(), out = `${TMP}/${n}.mp4`, ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-", "-vf", `scale=${W}:${H}`, "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", out]), N = Math.round(shot.s * FPS), todo = [...(shot.at || [])];
  for (let i = 0; i < N; i++) {
    const t = i / FPS; while (todo.length && t >= todo[0][0]) { const [, a] = todo.shift(); if (a === "down") { await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); } else await page.mouse.up(); }
    if (shot.scroll) await page.evaluate(k => window.scrollTo(0, k * (document.documentElement.scrollHeight - innerHeight)), shot.scroll[0] + (shot.scroll[1] - shot.scroll[0]) * ease(i / N));
    const say = shot.say.find(([a, b]) => t >= a && t <= b); await page.evaluate(([s, o]) => { const c = document.getElementById("cap"); if (s) c.textContent = s; c.style.opacity = o; }, [say?.[2] || "", say ? Math.min(1, (t - say[0]) / .35, (say[1] - t) / .3) : 0]);
    await page.clock.runFor(1000 / FPS); const jpg = await page.screenshot({ type:"jpeg", quality:93 }); if (!ff.stdin.write(jpg)) await new Promise(r => ff.stdin.once("drain", r));
  }
  ff.stdin.end(); await new Promise(r => ff.on("close", r)); await ctx.close(); console.log("shot", n, "done"); return out;
}
const files = []; for (let i = 0; i < SHOTS.length; i += 3) files.push(...await Promise.all(SHOTS.slice(i, i + 3).map((s, j) => shoot(s, i + j))));
const X = .45; let f = "", last = "[0:v]", at = 0; for (let i = 1; i < files.length; i++) { at += SHOTS[i - 1].s - X; f += `${last}[${i}:v]xfade=transition=fade:duration=${X}:offset=${at.toFixed(3)}[v${i}];`; last = `[v${i}]`; }
execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...files.flatMap(p => ["-i", p]), "-filter_complex", f.slice(0, -1), "-map", last, "-c:v", "libx264", "-preset", "slow", "-crf", "25", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "media/trailer.mp4"]);
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", "33.500", "-i", "media/trailer.mp4", "-frames:v", "1", "-q:v", "4", "media/trailer.jpg"]);
await browser.close(); server.close(); console.log("media/trailer.mp4 is ready");
