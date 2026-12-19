// Each build owns its entire shell. A waiting worker never changes a live client's cache.
self.addEventListener("install", (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(shell);
      await cache.addAll(
        files.map((file) => new Request(file, { cache: "reload" })),
      );
      const index = await (await cache.match("/index.html")).text();
      if (
        !files
          .filter((f) => /^\/assets\/index-.*\.(js|css)$/.test(f))
          .every((f) => index.includes(f))
      )
        throw Error("Incomplete deployment");
    })(),
  ),
);
self.addEventListener("message", (event) => {
  if (event.data === "activate-saved")
    event.waitUntil(
      (async () => {
        // Another open window may still be training. Let normal activation wait for it.
        const windows = await self.clients.matchAll({
          type: "window",
          includeUncontrolled: true,
        });
        if (windows.every((w) => w.id === event.source?.id))
          await self.skipWaiting();
      })(),
    );
});
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (
          key !== shell &&
          (key.startsWith("statforge-shell-") ||
            key.startsWith("workbox-precache-"))
        )
          await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (url.origin !== location.origin || event.request.method !== "GET") return;
  const path = url.pathname === "/" ? "/index.html" : url.pathname;
  if (files.includes(path))
    event.respondWith(
      caches
        .open(shell)
        .then(
          async (cache) => (await cache.match(path)) ?? fetch(event.request),
        ),
    );
});
