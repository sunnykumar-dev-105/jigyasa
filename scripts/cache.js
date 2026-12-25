// Cloudflare redirects /index.html to /. Cache a direct response because a
// navigation cannot use a cached response with a redirect history.
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(version);
      await cache.addAll(shell);
      await self.skipWaiting();
    })(),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      await self.clients.claim();
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k.startsWith("jigyasa-") && k !== version)
          .map((k) => caches.delete(k)),
      );
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== location.origin) return;
  const path = url.pathname;
  if (!files.includes(path) || (url.search && path !== "/")) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(version);
      const hit = await cache.match(path);
      if (hit && !hit.redirected) return hit;
      const result = await fetch(event.request);
      if (result.status === 200 && !result.redirected)
        await cache.put(path, result.clone()).catch(() => {});
      return result;
    })(),
  );
});
