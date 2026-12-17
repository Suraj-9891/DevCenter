import {
  cleanupOutdatedCaches,
  matchPrecache,
  precacheAndRoute,
} from "workbox-precaching";
import { registerRoute, setCatchHandler } from "workbox-routing";
import {
  CacheFirst,
  NetworkFirst,
  NetworkOnly,
  StaleWhileRevalidate,
} from "workbox-strategies";
import { ExpirationPlugin } from "workbox-expiration";

cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

// Never cache API calls, Digital Asset Links, authenticated requests, or Razorpay checkout scripts/endpoints
registerRoute(
  ({ url, request }) =>
    url.pathname.startsWith("/api") ||
    url.pathname.startsWith("/.well-known") ||
    request.headers.has("authorization") ||
    url.hostname.includes("razorpay.com"),
  new NetworkOnly()
);

// Navigation requests: always try network first, fall back to offline.html when offline
registerRoute(
  ({ request, url }) =>
    request.mode === "navigate" && !url.pathname.startsWith("/api"),
  new NetworkFirst({
    cacheName: "hubcenter-pages-v1",
    networkTimeoutSeconds: 4,
  })
);

// Static images & icons
registerRoute(
  ({ request, url }) =>
    request.destination === "image" && url.origin === self.location.origin,
  new CacheFirst({
    cacheName: "hubcenter-images-v1",
    plugins: [
      new ExpirationPlugin({
        maxEntries: 60,
        maxAgeSeconds: 30 * 24 * 60 * 60,
      }),
    ],
  })
);

// Static fonts
registerRoute(
  ({ request }) => request.destination === "font",
  new CacheFirst({
    cacheName: "hubcenter-fonts-v1",
    plugins: [
      new ExpirationPlugin({
        maxEntries: 20,
        maxAgeSeconds: 365 * 24 * 60 * 60,
      }),
    ],
  })
);

// Non-precached static scripts/styles
registerRoute(
  ({ request, url }) =>
    url.origin === self.location.origin &&
    (request.destination === "script" ||
      request.destination === "style" ||
      request.destination === "worker"),
  new StaleWhileRevalidate({
    cacheName: "hubcenter-static-v1",
    plugins: [
      new ExpirationPlugin({
        maxEntries: 60,
        maxAgeSeconds: 7 * 24 * 60 * 60,
      }),
    ],
  })
);

// Offline fallback when navigation fails without network
setCatchHandler(async ({ request }) => {
  if (request.destination === "document" || request.mode === "navigate") {
    const precachedOffline = await matchPrecache("/offline.html");
    if (precachedOffline) return precachedOffline;

    const cachedOffline = await caches.match("/offline.html");
    if (cachedOffline) return cachedOffline;
  }

  return Response.error();
});

// Activate immediately on first install so beforeinstallprompt fires without reload;
// preserve manual "Update Now" prompt for subsequent updates.
self.addEventListener("install", () => {
  if (!self.registration.active) {
    self.skipWaiting();
  }
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Activate updated service worker immediately when user clicks "Update Now"
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

// Handle Web Push notifications for assigned / urgent orders
self.addEventListener("push", (event) => {
  if (!event.data) return;
  let payload = { title: "HubCenter Update", body: "New delivery activity", url: "/" };
  try {
    payload = { ...payload, ...event.data.json() };
  } catch {
    payload.body = event.data.text();
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: "/pwa-192x192.png",
      badge: "/pwa-192x192.png",
      data: { url: payload.url || "/" },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ("focus" in client) {
          client.navigate?.(targetUrl);
          return client.focus();
        }
      }
      return self.clients.openWindow?.(targetUrl);
    })
  );
});
