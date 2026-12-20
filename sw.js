const APP_CACHE = 'levant-app-v31';
const TILE_CACHE = 'levant-tiles-v1';
const STATIC_CDN_CACHE = 'levant-cdn-v1';
const CURRENT_CACHES = new Set([APP_CACHE, TILE_CACHE, STATIC_CDN_CACHE]);
const MAX_TILE_ENTRIES = 2000;

const APP_ASSETS = [
  './',
  './index.html',
  './favicon.svg',
  './styles.css?v=31',
  './app.js?v=29',
  './data.js',
  './color-picker.js',
  './utils.js?v=28',
  './golan-natural-earth.js',
  './inset-natural-earth.js',
  './fonts/majalla.ttf'
];

let isPruningTiles = false;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(APP_CACHE)
      .then((cache) => cache.addAll(APP_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => !CURRENT_CACHES.has(key))
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

function isStaticCdn(url) {
  if (url.hostname === 'unpkg.com' && url.pathname.startsWith('/maplibre-gl')) {
    return true;
  }
  return (
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com'
  );
}

function isMapTile(url) {
  if (url.hostname === 'tiles.openfreemap.org') {
    return true;
  }
  if (
    url.hostname === 's3.amazonaws.com' &&
    url.pathname.startsWith('/elevation-tiles-prod')
  ) {
    return true;
  }
  if (
    url.hostname === 'server.arcgisonline.com' &&
    url.pathname.startsWith('/ArcGIS/rest/services/World_Imagery')
  ) {
    return true;
  }
  return false;
}

function isCacheableResponse(response) {
  return Boolean(
    response && (response.status === 200 || response.type === 'opaque')
  );
}

async function pruneTileCache() {
  if (isPruningTiles) return;
  isPruningTiles = true;
  try {
    const cache = await caches.open(TILE_CACHE);
    const keys = await cache.keys();
    if (keys.length > MAX_TILE_ENTRIES) {
      const excess = keys.length - MAX_TILE_ENTRIES;
      await Promise.all(keys.slice(0, excess).map((key) => cache.delete(key)));
    }
  } catch {
    // Best-effort pruning; never break active requests.
  } finally {
    isPruningTiles = false;
  }
}

async function cacheFirst(request, cacheName, options = {}) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) {
    return cached;
  }

  try {
    const response = await fetch(request);
    if (isCacheableResponse(response)) {
      cache.put(request, response.clone()).then(() => {
        if (options.pruneTiles) {
          pruneTileCache();
        }
      }).catch(() => {
        // Ignore quota or transient cache write errors.
      });
    }
    return response;
  } catch {
    if (request.mode === 'navigate') {
      const fallback = await cache.match('./index.html');
      if (fallback) return fallback;
    }
    return new Response('', { status: 504, statusText: 'Offline' });
  }
}

async function networkFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (isCacheableResponse(response)) {
      cache.put(request, response.clone()).catch(() => {
        // Ignore quota or transient cache write errors.
      });
    }
    return response;
  } catch {
    const cached = await cache.match(request);
    if (cached) {
      return cached;
    }
    if (request.mode === 'navigate') {
      const fallback = await cache.match('./index.html');
      if (fallback) return fallback;
    }
    return new Response('', { status: 504, statusText: 'Offline' });
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  if (url.origin === self.location.origin) {
    if (url.pathname.endsWith('/fonts/majalla.ttf') || url.pathname === '/fonts/majalla.ttf') {
      event.respondWith(cacheFirst(request, APP_CACHE));
      return;
    }
    event.respondWith(networkFirst(request, APP_CACHE));
    return;
  }

  if (isStaticCdn(url)) {
    event.respondWith(cacheFirst(request, STATIC_CDN_CACHE));
    return;
  }

  if (isMapTile(url)) {
    event.respondWith(cacheFirst(request, TILE_CACHE, { pruneTiles: true }));
  }
});
