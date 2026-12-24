/* ScrollWell offline support: the whole app is stored on the first visit, so everything works without a connection.
   Weather comes from the network when it is there. Raise VERSION with every release. */
const VERSION = "scrollwell-v4.7.1";
const SHELL = ["./", "./index.html", "./app.css", "./css/alive.css", "./fonts/fonts.css", "./fonts/fredoka-latin.woff2", "./fonts/fredoka-latin-ext.woff2", "./fonts/nunito-latin.woff2", "./fonts/nunito-latin-ext.woff2",
  "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/apple-touch-icon.png", "./img/place-day.webp", "./img/place-evening.webp", "./img/place-night.webp", "./img/future.webp", "./img/film.webp",
  "./js/icons.js", "./js/content.js", "./js/engine.js", "./js/morph.js", "./js/stage.js", "./js/modules.js", "./js/ui.js", "./js/place.js", "./js/edges.js", "./js/setup.js", "./js/shelf.js", "./js/study.js", "./js/post.js", "./js/goals.js", "./js/memory.js", "./js/pitch.js", "./js/voice.js", "./js/now.js", "./js/do.js", "./js/views.js", "./js/opening.js", "./js/boot.js",
  "./vendor/three.js", "./js/mods/world.js", "./js/mods/place-things.js", "./js/mods/timer.js", "./js/mods/hold.js", "./js/mods/bye.js", "./js/mods/breathe.js", "./js/mods/write.js", "./js/mods/call.js",
  "./js/mods/moves.js", "./js/mods/figure.js", "./js/mods/looks.js", "./js/mods/person.js", "./js/mods/look.js", "./js/mods/isles.js", "./js/mods/study.js", "./js/mods/climb.js", "./js/mods/pile.js", "./js/mods/grow.js", "./js/mods/portrait.js", "./js/mods/cards.js", "./js/mods/words.js", "./js/mods/beat.js", "./js/mods/sketch.js", "./js/mods/feed.js", "./js/mods/lamp.js", "./js/mods/story.js", "./js/mods/place-light.js", "./js/mods/future.js", "./js/mods/mood.js", "./js/mods/film.js", "./js/mods/films.js", "./js/mods/week.js"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache:"reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
let weakUntil = 0;
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || e.request.headers.has("range") || url.pathname.endsWith(".mp4")) return; // films are too big to keep
  // the network first, so releases arrive; the stored copy answers when there is no connection or it takes too long
  const stored = () => caches.match(e.request, { ignoreSearch:true }).then(m => m || (e.request.mode === "navigate" ? caches.match("./index.html") : undefined));
  const net = fetch(e.request).then(r => { if (r.ok && r.status === 200) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); } return r; });
  // when one request had to give up waiting, the next ones don't wait their turn: for half a minute the stored copy answers at once
  e.respondWith(new Promise((ok, no) => {
    const slow = setTimeout(() => stored().then(m => { if (m) { weakUntil = Date.now() + 30000; ok(m); } }), Date.now() < weakUntil ? 0 : 2500);
    net.then(r => { clearTimeout(slow); ok(r); }, (err) => { clearTimeout(slow); stored().then(m => m ? ok(m) : no(err)); });
  }));
});
