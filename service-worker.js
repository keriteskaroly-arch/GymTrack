const CACHE_NAME = "gymtrack-shell-v15";
const APP_SHELL = [
  "./",
  "./index.html",
  "./css/style.css",
  "./js/body-map.js",
  "./js/icons.js",
  "./js/store.js",
  "./js/app.js",
  "./js/workouts.js",
  "./js/progress.js",
  "./js/coach.js",
  "./manifest.json",
  "./assets/icon.svg",
  "./assets/apple-touch-icon.png",
  "./assets/fonts/barlow-latin-400-normal.woff2",
  "./assets/fonts/barlow-latin-ext-400-normal.woff2",
  "./assets/fonts/barlow-latin-600-normal.woff2",
  "./assets/fonts/barlow-latin-ext-600-normal.woff2",
  "./assets/fonts/barlow-latin-700-normal.woff2",
  "./assets/fonts/barlow-latin-ext-700-normal.woff2",
  "./assets/fonts/barlow-condensed-latin-700-normal.woff2",
  "./assets/fonts/barlow-condensed-latin-ext-700-normal.woff2",
];
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;
  // Newest version first, saved copy when offline or the network takes over 4 s.
  event.respondWith(
    fetch(event.request, { cache: "no-cache", signal: AbortSignal.timeout(4000) })
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(async () => (await caches.match(event.request)) || caches.match("./index.html")),
  );
});
