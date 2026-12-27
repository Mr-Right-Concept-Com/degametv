/// <reference lib="webworker" />

import { clientsClaim } from "@vite-pwa/workbox-swkit/core";
import { cleanupOutdatedCaches, precacheAndRoute } from "@vite-pwa/workbox-swkit/precaching";

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: Array<string | { url: string; revision?: string | null }>;
};

precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();
clientsClaim();

// Activation is user-controlled by PwaUpdateManager after critical flows finish.
self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") void self.skipWaiting();
});

// Keep the existing image cache policy without caching HTML, API responses,
// authenticated content, payment responses, or other user-specific data.
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== "https://images.unsplash.com") return;

  event.respondWith((async () => {
    const cache = await caches.open("images-cache");
    const cached = await cache.match(request);
    if (cached) return cached;

    const response = await fetch(request);
    if (response.ok) {
      await cache.put(request, response.clone());
      const keys = await cache.keys();
      if (keys.length > 50) {
        await Promise.all(keys.slice(0, keys.length - 50).map((key) => cache.delete(key)));
      }
    }
    return response;
  })());
});
