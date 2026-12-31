// Bump this cache version for each production app release so installed PWAs detect a new worker.
const CACHE_NAME = 'admin-hub-games-v67';
const CORE_ASSETS = ['/', '/manifest.webmanifest', '/favicon.svg', '/icons/icon-192.svg', '/icons/icon-512.svg', '/assets/khoi-khoi-hunt/wildlife/lion.glb', '/assets/khoi-khoi-hunt/wildlife/impala.glb', '/assets/khoi-khoi-hunt/wildlife/zebra.glb', '/assets/khoi-khoi-hunt/wildlife/giraffe.glb', '/assets/khoi-khoi-hunt/wildlife/rhino.glb', '/assets/khoi-khoi-hunt/wildlife/wildebeest.glb'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith('admin-hub-games-') && key !== CACHE_NAME).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const requestUrl = new URL(request.url);
  const sameOrigin = requestUrl.origin === self.location.origin;
  const approvedAssetHost = requestUrl.hostname === 'dl.dropboxusercontent.com' || requestUrl.hostname === 'mint.gg' || requestUrl.hostname === 'grab3d.com';
  if (!sameOrigin && !approvedAssetHost) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then((response) => { if (response.ok) { const copy = response.clone(); void caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)); } return response; }).catch(() => caches.match(request).then((cached) => cached || caches.match('/'))));
    return;
  }
  const destination = request.destination;
  const cacheable = approvedAssetHost || destination === 'script' || destination === 'style' || destination === 'image' || destination === 'font' || destination === 'audio' || request.url.endsWith('.json') || request.url.endsWith('.webmanifest');
  if (!cacheable) return;
  event.respondWith(caches.match(request).then((cached) => cached || fetch(request).then((response) => { if (response.ok) { const copy = response.clone(); void caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)); } return response; })));
});
