const CACHE = "dl-updaz-v1";
const OFFLINE = "offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.add(OFFLINE)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k.startsWith("dl-updaz-") && k !== CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

// Network first; fall back to a saved copy, then the offline page.
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const fresh = await fetch(req);
      if (fresh.ok) event.waitUntil(cache.put(req, fresh.clone()));
      return fresh;
    } catch (err) {
      const saved = await cache.match(req);
      if (saved) return saved;
      if (req.mode === "navigate") return cache.match(OFFLINE);
      return Response.error();
    }
  })());
});
