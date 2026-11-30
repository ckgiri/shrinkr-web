// shrinkr service worker: keeps the app shell available offline.
// - Pages: network first, falling back to the cached copy when offline.
// - /_next/static/* (hashed, immutable) and icons: cache first.
// Only same-origin GET requests are handled; everything else goes straight to the network.
const CACHE = "shrinkr-v1";
const PAGES = ["/", "/compress-image", "/resize-image", "/convert-to-webp", "/remove-exif", "/image-metadata-viewer"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      for (const page of PAGES) {
        try {
          const res = await fetch(page, { credentials: "same-origin" });
          if (!res.ok) continue;
          const html = await res.clone().text();
          await cache.put(page, res);
          // Cache the scripts and styles the page needs.
          const assets = new Set(html.match(/\/_next\/static\/[^"'\s)\\]+/g) || []);
          await Promise.all([...assets].map((url) => cache.add(url).catch(() => {})));
        } catch {
          // Offline during install: the page will be cached on the next visit.
        }
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const res = await fetch(req);
          if (res.ok && res.type === "basic") {
            const cache = await caches.open(CACHE);
            await cache.put(url.pathname, res.clone());
          }
          return res;
        } catch {
          const cached = (await caches.match(url.pathname)) || (await caches.match("/"));
          return cached || new Response("You're offline.", { status: 503, headers: { "Content-Type": "text/plain" } });
        }
      })(),
    );
    return;
  }

  const cacheable = url.pathname.startsWith("/_next/static/") || /\.(png|svg|ico)$/.test(url.pathname);
  if (!cacheable) return;
  event.respondWith(
    (async () => {
      const cached = await caches.match(req);
      if (cached) return cached;
      const res = await fetch(req);
      if (res.ok && res.type === "basic") {
        const cache = await caches.open(CACHE);
        await cache.put(req, res.clone());
      }
      return res;
    })(),
  );
});
