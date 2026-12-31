// Bump this cache version for each production app release so installed PWAs detect a new worker.
const CACHE_NAME = 'admin-hub-games-v85';
const CORE_ASSETS = ['/', '/manifest.webmanifest', '/favicon.svg', '/icons/icon-192.svg', '/icons/icon-512.svg', '/assets/khoi-khoi-hunt/wildlife/lion.glb', '/assets/khoi-khoi-hunt/wildlife/impala.glb', '/assets/khoi-khoi-hunt/wildlife/zebra.glb', '/assets/khoi-khoi-hunt/wildlife/giraffe.glb', '/assets/khoi-khoi-hunt/wildlife/rhino.glb', '/assets/khoi-khoi-hunt/wildlife/wildebeest.glb', '/assets/khoi-khoi-hunt/environment/baobab-tree/baobab-tree.glb', '/assets/khoi-khoi-hunt/environment/firewood-pile/firewood-pile.glb', '/assets/khoi-khoi-hunt/environment/mining-node-stone/mining-node-stone.glb', '/assets/khoi-khoi-hunt/environment/dead-tree/dead-tree.glb', '/assets/khoi-khoi-hunt/environment/village-well/village-well.glb', '/assets/khoi-khoi-hunt/environment/crafting-table/crafting-table.glb', '/assets/khoi-khoi-hunt/environment/boulder-rock-set/boulder-rock-set.glb', '/assets/khoi-khoi-hunt/environment/wood-log-bundle/wood-log-bundle.glb', '/assets/khoi-khoi-hunt/environment/straw-hut/straw-hut.glb', '/assets/khoi-khoi-hunt/environment/tree-branch/tree-branch.glb', '/assets/khoi-khoi-hunt/environment/wooden-fence/wooden-fence.glb', '/assets/khoi-khoi-hunt/environment/campfire/campfire.glb', '/assets/khoi-khoi-hunt/environment/beach-segment/beach-segment.glb', '/assets/khoi-khoi-hunt/environment/ocean-wave-tile/ocean-wave-tile.glb', '/assets/khoi-khoi-hunt/environment/sand-dune/sand-dune.glb'];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Cache core assets independently: one unavailable optional shell asset
    // must not prevent the new worker from installing and serving the game.
    const results = await Promise.allSettled(CORE_ASSETS.map(async (url) => {
      const response = await fetch(url, { cache: "reload" });
      if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
      await cache.put(url, response);
    }));
    results.forEach((result, index) => {
      if (result.status === "rejected") console.warn("[PWA] Core asset not precached:", CORE_ASSETS[index], result.reason);
    });
    await self.skipWaiting();
  })());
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
  const approvedAssetHost = requestUrl.hostname === 'dl.dropboxusercontent.com' || requestUrl.hostname === 'www.dropbox.com' || requestUrl.hostname === 'mint.gg' || requestUrl.hostname === 'grab3d.com';
  // Three.js loaders request GLB/GLTF/FBX through fetch/XHR, whose request
  // destination is commonly empty. Cache by extension as well as destination.
  const isModelAsset = /\.(glb|gltf|fbx)$/i.test(requestUrl.pathname);
  if (!sameOrigin && !approvedAssetHost) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then((response) => { if (response.ok) { const copy = response.clone(); void caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)); } return response; }).catch(() => caches.match(request).then((cached) => cached || caches.match('/'))));
    return;
  }
  const destination = request.destination;
  const cacheable = approvedAssetHost || isModelAsset || destination === 'script' || destination === 'style' || destination === 'image' || destination === 'font' || destination === 'audio' || request.url.endsWith('.json') || request.url.endsWith('.webmanifest');
  if (!cacheable) return;
  event.respondWith(caches.match(request).then((cached) => cached || fetch(request).then(async (response) => {
    if (response.ok) {
      try { await caches.open(CACHE_NAME).then((cache) => cache.put(request, response.clone())); }
      catch (error) { console.warn('[PWA] Asset cache write failed:', request.url, error); }
    }
    return response;
  })));
});
