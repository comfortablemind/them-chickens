// Keeps the trucks on the iPad, so that they drive without internet. With internet the newest version wins.
const KEEP = 'trucks-2', FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png']
self.addEventListener('install', e => e.waitUntil(caches.open(KEEP).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())))
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(all => Promise.all(all.filter(k => k.startsWith('trucks-') && k != KEEP).map(k => caches.delete(k)))).then(() => self.clients.claim())))
self.addEventListener('fetch', e => {
  if (e.request.method != 'GET' || new URL(e.request.url).origin != location.origin) return
  const page = e.request.mode == 'navigate', key = page ? './' : e.request
  e.respondWith(caches.open(KEEP).then(async c => {
    const kept = await c.match(key, { ignoreSearch: true })
    const fresh = fetch(page ? './' : e.request.url, { cache: 'no-cache' }).then(r => { if (r.ok) return c.put(key, r.clone()).then(() => r); return kept || r })
    if (!kept) return fresh
    // a weak signal should not keep him waiting
    return Promise.race([fresh.catch(() => kept), new Promise(done => setTimeout(done, 2500, kept))])
  }))
})
