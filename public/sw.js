/* MarketOS PWA service worker: installability + light static caching.
   FCM background push lives in firebase-messaging-sw.js, imported here so a
   single service worker at the root scope handles both. */
importScripts('/firebase-messaging-sw.js')

const STATIC_CACHE = 'mos-static-v1'
const STATIC_RE = /^\/(icons|brand|marketing)\/|\.(?:png|webp|jpg|jpeg|svg|ico|woff2?)$/

self.addEventListener('install', (event) => {
  self.skipWaiting()
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(['/icons/icon-192x192.png', '/logo-mark.png']).catch(() => {})),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  // Static assets: cache-first.
  if (STATIC_RE.test(url.pathname)) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request).then((res) => {
            if (res.ok) {
              const copy = res.clone()
              caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy))
            }
            return res
          }),
      ),
    )
    return
  }

  // Pages: network-first, no offline shell (app requires connectivity).
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match(request)))
  }
})
