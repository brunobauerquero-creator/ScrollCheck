# ScrollWell: working notes

**After a context compaction, read this file, `SESSION_BRIEF.md` (local only, never commit it), `docs/VISION.md`, `docs/PROGRESS.md`, `docs/checks.json` and `git log` before continuing.**

## The idea that decides every trade-off
Other apps block social media. ScrollWell is a personal agent that has the next good thing ready whenever you reach for your phone, until you don't want the feed. The app must feel wonderful and must not become the next thing people are hooked on. So every delight ends by itself and sends the person into real life. No endless feeds, random rewards, streaks that can be lost, guilt, or comparison with others. Someone back after three weeks is welcomed, and nothing has withered. For any adult with any goal.

## Commands
- `npm start`: app at http://localhost:4173/, gallery at /lab/
- `npm run check`: every automated check (about a minute). It writes results to `docs/checks.json`.
- `node tools/shots.mjs <out> <spec.json>`: screenshots and frame strips (`.shots/` is ignored by git)
- `npm run vendor`: rebuilds `vendor/three.js` and copies the fonts

## Conventions
- Published as plain files from `main` by GitHub Pages. No build step for the site. A push to `main` is a release.
- Classic scripts in `js/` share globals (content, engine, views). Living parts are ES modules in `js/mods/`, loaded when needed, and all follow the contract in `js/stage.js`.
- Views return HTML strings. `morph()` updates the page in place, and an element with `data-mod` belongs to its module and is never rebuilt.
- A module uses only `env.loop`, `env.on`, `env.after` for frames, events and timers, so the stage can pause and clean up everything.
- Voice: speaks to one person as "you", warm and plain. No emoji, no long dashes, no middle dots.
- Every release: checks pass, raise `VERSION` in `sw.js`, push, open the live site and confirm.

## Permissions from the owner (this repository only)
Allowed without asking: edit, add and delete the app's files, install dev tools, branch, commit, push, merge into `main`, publish.
Not allowed: force push or history rewriting, any change to `/v1/`, repository settings, other repositories, accounts, purchases, contacting anyone.

## Keep true
Simulated parts stay labelled. No third-party requests except the Open-Meteo weather lookup. No keys. No invented facts or health claims. Support information stays, calm and free of effects. Own or openly licensed material only, credited in the README.
