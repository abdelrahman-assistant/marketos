/* MarketOS push handler. Imported by sw.js so one worker owns the root scope.
   No third-party scripts: FCM Web Push delivers a standard Push API payload
   ({ notification: { title, body }, data: { link } }) that we show ourselves. */
self.addEventListener('push', (event) => {
  let payload = {}
  try {
    payload = event.data ? event.data.json() : {}
  } catch (e) {
    payload = { notification: { title: 'MarketOS', body: event.data ? event.data.text() : '' } }
  }
  const n = payload.notification || {}
  const data = payload.data || {}
  const title = n.title || data.title || 'MarketOS'
  event.waitUntil(
    self.registration.showNotification(title, {
      body: n.body || data.body || '',
      icon: '/icons/icon-192x192.png',
      badge: '/icons/icon-192x192.png',
      dir: 'auto',
      data: { link: data.link || '/' },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const link = (event.notification.data && event.notification.data.link) || '/'
  const url = new URL(link, self.location.origin).href
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if (c.url.startsWith(self.location.origin) && 'focus' in c) {
          if ('navigate' in c) c.navigate(url).catch(() => {})
          return c.focus()
        }
      }
      return self.clients.openWindow(url)
    }),
  )
})
