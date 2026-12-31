// Keeps the game on the device, so that the fish bite without internet too, and never makes anyone wait for a weak signal.
// The files only work as a set. So a visit gets all of them from here, and afterwards the page asks for a new set (renew):
// all of it or, if anything goes wrong, none of it. A change is therefore seen on the second visit after it. Nothing has to be numbered.
// Other games share this domain: only caches whose names start with "fishing-" are ours to clear.
const KEEP = 'fishing-1'
const FILES = ['./', 'data.js', 'words.js', 'fish.js', 'scene.js', 'sound.js', 'game.js', 'manifest.webmanifest']
const NICE = ['icon-180.png', 'icon-512.png']   // the game runs without these
const HOME = new URL('./', location.href).href
// addAll keeps nothing at all unless every file has come
const fetchSet = how => caches.open(KEEP).then(c => c.addAll(FILES.map(f => new Request(f, { cache: how }))).then(() => Promise.all(NICE.map(f => c.add(new Request(f, { cache: how })).catch(() => {})))))
self.addEventListener('install', e => e.waitUntil(fetchSet('reload').then(() => self.skipWaiting())))
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(all => Promise.all(all.filter(k => k.startsWith('fishing-') && k != KEEP).map(k => caches.delete(k))))
  .then(() => self.clients.claim())))
self.addEventListener('message', e => { if (e.data == 'renew') e.waitUntil(fetchSet('no-cache').catch(() => {})) })
self.addEventListener('fetch', e => {
  const url = e.request.url.split(/[?#]/)[0], page = url == HOME || url == HOME + 'index.html'
  if (e.request.method != 'GET' || !url.startsWith(HOME)) return
  e.respondWith(caches.open(KEEP).then(c => c.match(page ? './' : url, { ignoreVary: true })).then(kept => kept || fetch(e.request)))
})
