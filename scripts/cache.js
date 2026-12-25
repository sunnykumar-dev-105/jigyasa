// Only the static build inventory is eligible for offline storage.
self.addEventListener("install", (e) =>
  e.waitUntil(caches.open(version).then((c) => c.addAll(shell))),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("jigyasa-") && k !== version)
            .map((k) => caches.delete(k)),
        ),
      ),
  ),
);
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  const path = url.pathname === "/" ? "/index.html" : url.pathname;
  if (
    event.request.method !== "GET" ||
    url.origin !== location.origin ||
    !files.includes(path) ||
    url.search
  )
    return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(version);
      const hit = await cache.match(path);
      if (hit) return hit;
      const result = await fetch(event.request);
      if (result.ok && result.status === 200)
        await cache.put(path, result.clone()).catch(() => {});
      return result;
    })(),
  );
});
