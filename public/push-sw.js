// Web Push handlers, pulled into the generated Workbox service worker via
// `workbox.importScripts` (nuxt.config.ts). Payload from laksamana-push:
// { title, body, url, tag }. Tapping opens the installed app at `url`
// (on iPhone this is the only way to open the home-screen app from outside).
self.addEventListener('push', (event) => {
  let d = {}
  try { d = event.data ? event.data.json() : {} } catch { d = { body: event.data && event.data.text() } }
  event.waitUntil(self.registration.showNotification(d.title || 'Laksamana Office', {
    body: d.body || '',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag: d.tag || undefined,
    data: { url: d.url || '/' },
  }))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = new URL((event.notification.data && event.notification.data.url) || '/', self.location.origin).href
  event.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    for (const c of list) {
      if (new URL(c.url).origin === self.location.origin && 'focus' in c) {
        await c.focus()
        if ('navigate' in c) return c.navigate(url)
        return
      }
    }
    return self.clients.openWindow(url)
  })())
})
