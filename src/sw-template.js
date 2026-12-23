// Offline support. The build fills in VERSION and FILES (every built file),
// so the whole app is cached on the first visit and served from the cache after.
// A new version waits until every open copy of the app is closed, so a page
// never asks the new cache for the old version's files.
const VERSION = '__VERSION__'
const FILES = __FILES__
const CACHE = `iberia-infection-${VERSION}`

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(FILES))
  )
})

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
  )
})

self.addEventListener('fetch', event => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  // The BGA script always comes from the network, so a fix reaches the next sync.
  if (url.pathname.endsWith('/bga-link.js')) return
  const lookup = request.mode === 'navigate' ? './' : request
  event.respondWith(
    caches.match(lookup, { ignoreSearch: true, ignoreVary: true }).then(cached => cached || fetch(request))
  )
})
