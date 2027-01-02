// Bump this cache version for each production app release so installed PWAs detect a new worker.
const CACHE_NAME = 'admin-hub-games-v102';
const CORE_ASSETS = ['/', '/manifest.webmanifest', '/favicon.svg', '/icons/icon-192.svg', '/icons/icon-512.svg', '/assets/khoi-khoi-hunt/wildlife/lion.glb', '/assets/khoi-khoi-hunt/wildlife/impala.glb', '/assets/khoi-khoi-hunt/wildlife/zebra.glb', '/assets/khoi-khoi-hunt/wildlife/giraffe.glb', '/assets/khoi-khoi-hunt/wildlife/rhino.glb', '/assets/khoi-khoi-hunt/wildlife/wildebeest.glb', '/assets/khoi-khoi-hunt/environment/baobab-tree/baobab-tree.glb', '/assets/khoi-khoi-hunt/environment/firewood-pile/firewood-pile.glb', '/assets/khoi-khoi-hunt/environment/mining-node-stone/mining-node-stone.glb', '/assets/khoi-khoi-hunt/environment/dead-tree/dead-tree.glb', '/assets/khoi-khoi-hunt/environment/village-well/village-well.glb', '/assets/khoi-khoi-hunt/environment/crafting-table/crafting-table.glb', '/assets/khoi-khoi-hunt/environment/boulder-rock-set/boulder-rock-set.glb', '/assets/khoi-khoi-hunt/environment/wood-log-bundle/wood-log-bundle.glb', '/assets/khoi-khoi-hunt/environment/straw-hut/straw-hut.glb', '/assets/khoi-khoi-hunt/environment/tree-branch/tree-branch.glb', '/assets/khoi-khoi-hunt/environment/wooden-fence/wooden-fence.glb', '/assets/khoi-khoi-hunt/environment/campfire/campfire.glb', '/assets/khoi-khoi-hunt/environment/beach-segment/beach-segment.glb', '/assets/khoi-khoi-hunt/environment/ocean-wave-tile/ocean-wave-tile.glb', '/assets/khoi-khoi-hunt/environment/sand-dune/sand-dune.glb'];

const OFFLINE_GAME_ASSETS = [
  // Dropbox-hosted GLB scene assets and the hunter character.
  "https://dl.dropboxusercontent.com/scl/fi/wwj1pzqh2ta0tg64k9pf9/crater.glb?rlkey=4nlpsdctdm3f16u3jo9nmcbyj&dl=0",
  "https://dl.dropboxusercontent.com/scl/fi/yxudb10sntuydbuie0f3u/crested-porcupine-rigged.glb?rlkey=3quzi74wh4gxnib5ok8x3kf8p&dl=0",
  "https://dl.dropboxusercontent.com/scl/fi/v0z05bg69djy3w44s83e0/clover-patch.glb?rlkey=u8n800vsrtvv1jvgslkk2xybd&dl=0",
  "https://dl.dropboxusercontent.com/scl/fi/ffsjzo016v05f42ssukti/tumbleweed.glb?rlkey=8eg7jps7r8rg7fkpa8fo09e77&dl=0",
  "https://dl.dropboxusercontent.com/scl/fi/mxuhhrmur19770et9pzqa/puddle.glb?rlkey=a0th2a223xa80esqhfsvkb3wo&dl=0",
  "https://dl.dropboxusercontent.com/scl/fi/8ubfa70d1klyj0jsyce2l/desert-rock-arch.glb?rlkey=e09aa9hlmz828yvesj9de5xga&dl=0",
  "https://dl.dropboxusercontent.com/scl/fi/g907cxahxczpus21o4qfo/grab3d-cozy-character.glb?rlkey=nyjyvw9kkcrgv8jkjgl0137ys&dl=0",
  // Retargeted Mixamo actions used by the hunter.
  "https://dl.dropboxusercontent.com/scl/fi/26vicb5s4y7b1fixnan5i/Dying.fbx?rlkey=e4290o4off7vstis6bmeu78cn&dl=1",
  "https://dl.dropboxusercontent.com/scl/fi/3qlehfrj59l8rglg4b56y/Hard-Landing.fbx?rlkey=4vwnxuyfqjrh5q6xy9q69xcj5&dl=1",
  "https://dl.dropboxusercontent.com/scl/fi/otkwaxjkohqqgani5nvj4/Running.fbx?rlkey=p7kirornty2sn5m93hsigd7zo&dl=1",
  "https://dl.dropboxusercontent.com/scl/fi/rqsefxvburq4znl0mc9kt/Stand-To-Freehang.fbx?rlkey=hd1p3f3zopg0xlvmlb8aty3c2&dl=1",
  "https://dl.dropboxusercontent.com/scl/fi/7x883bl2p27ta9cy9j27k/Throwing.fbx?rlkey=0freh4b6i2fiues5u4kt5ir2p&dl=1"
];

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
    // Pre-cache optional remote game assets with a bounded timeout. This preserves
    // the hunter, scene details and animation set offline without allowing one
    // unavailable Dropbox file to block service-worker activation indefinitely.
    const remoteResults = await Promise.allSettled(OFFLINE_GAME_ASSETS.map(async (url) => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 20000);
      try {
        const response = await fetch(url, { cache: "reload", signal: controller.signal });
        if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
        await cache.put(url, response);
      } finally {
        clearTimeout(timeout);
      }
    }));
    remoteResults.forEach((result, index) => {
      if (result.status === "rejected") console.warn("[PWA] Remote game asset not precached; runtime fallback remains available:", OFFLINE_GAME_ASSETS[index], result.reason);
    });
    results.forEach((result, index) => {
      if (result.status === "rejected") console.warn("[PWA] Core asset not precached:", CORE_ASSETS[index], result.reason);
    });
    // Keep the current app running until the player explicitly chooses RELOAD GAME.
    // The page sends SKIP_WAITING only after the update notice is accepted.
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
