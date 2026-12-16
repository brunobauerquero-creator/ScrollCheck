/* ScrollWell offline support: the app shell is cached, so the app opens without a connection.
   Weather and fonts come from the network when it is there. Bump VERSION when files change. */
const VERSION = "scrollwell-v3.0.0";
const SHELL = ["./", "./index.html", "./app.css", "./manifest.webmanifest", "./js/icons.js", "./js/content.js", "./js/engine.js",
  "./js/ui.js", "./js/setup.js", "./js/now.js", "./js/views.js", "./js/boot.js", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/apple-touch-icon.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  // network first for the app itself, so updates arrive; the cache is the fallback when offline
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request).then(m => m || caches.match("./index.html"))));
});
