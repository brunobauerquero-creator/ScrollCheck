/* One place that knows how to open a test browser. Uses the browser Playwright installed, or any cached or system Chrome. */
import { chromium } from "playwright";
import { existsSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

function findChrome() {
  if (existsSync(chromium.executablePath())) return undefined;
  const base = join(homedir(), "Library/Caches/ms-playwright");
  const dirs = existsSync(base) ? readdirSync(base).filter(d => d.startsWith("chromium_headless_shell-")).sort().reverse() : [];
  for (const d of dirs) for (const sub of readdirSync(join(base, d))) {
    const p = join(base, d, sub, "chrome-headless-shell"); if (existsSync(p)) return p;
  }
  const system = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
  if (existsSync(system)) return system;
  throw new Error("No browser found. Run: npx playwright install chromium");
}
export const launch = (opts = {}) => chromium.launch({ executablePath:findChrome(), ...opts });
export const PHONE = { viewport:{ width:390, height:844 }, deviceScaleFactor:2, hasTouch:true, isMobile:true };
/* the film plays on the first opening; whoever checks or photographs something else has already seen it */
export const FILM_SEEN = () => { try { localStorage.getItem("scrollwell.film") || localStorage.setItem("scrollwell.film", "1"); } catch { /* a page without storage */ } };
