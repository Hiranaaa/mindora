const CACHE_NAME = /* __MINDORA_CACHE_NAME__ */ 'mindora-offline-dev';
const RUNTIME_FONTS = 'mindora-fonts-v1';
const PRECACHE_ASSETS = /* __MINDORA_PRECACHE_START__ */ [
  './',
  './index.html',
  './favicon.svg',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
] /* __MINDORA_PRECACHE_END__ */;

async function precacheAssetList(cache, urls) {
  const BATCH_SIZE = 10;
  let stored = 0;

  for (let i = 0; i < urls.length; i += BATCH_SIZE) {
    const batch = urls.slice(i, i + BATCH_SIZE);
    await Promise.all(
      batch.map(async (url) => {
        try {
          const existing = await cache.match(url, { ignoreSearch: true });
          if (existing) {
            stored += 1;
            return;
          }
          const req = new Request(url, { cache: 'reload' });
          const res = await fetch(req);
          if (res && res.ok) {
            await cache.put(url, res);
            stored += 1;
          }
        } catch {
          // Skip transient miss; core shell keeps activating cleanly
        }
      })
    );
  }

  return stored;
}

async function broadcastStatus(payload) {
  const clients = await self.clients.matchAll({ includeUncontrolled: true, type: 'window' });
  clients.forEach((client) => client.postMessage(payload));
}

async function buildRangeResponse(response, rangeHeader) {
  const buffer = await response.arrayBuffer();
  const total = buffer.byteLength;
  const match = /bytes=(\d+)-(\d*)/.exec(rangeHeader || '');
  if (!match) return new Response(buffer, { status: 200, headers: response.headers });

  const start = Math.min(Number(match[1]), Math.max(0, total - 1));
  const end = match[2] ? Math.min(Number(match[2]), total - 1) : total - 1;
  const chunk = buffer.slice(start, end + 1);
  const headers = new Headers(response.headers);
  headers.set('Content-Range', `bytes ${start}-${end}/${total}`);
  headers.set('Accept-Ranges', 'bytes');
  headers.set('Content-Length', String(chunk.byteLength));
  return new Response(chunk, { status: 206, statusText: 'Partial Content', headers });
}

async function matchCachedFallback(request, url) {
  const cache = await caches.open(CACHE_NAME);
  return (
    (await cache.match(request, { ignoreSearch: true })) ||
    (await cache.match(url.pathname, { ignoreSearch: true })) ||
    (await caches.match(request, { ignoreSearch: true })) ||
    (await cache.match('./index.html', { ignoreSearch: true })) ||
    (await cache.match('./'))
  );
}

async function handleNavigateRequest(request, url) {
  const cache = await caches.open(CACHE_NAME);
  let timerId;
  const timeoutPromise = new Promise((resolve) => {
    timerId = setTimeout(() => resolve(null), 2500);
  });

  try {
    const netRes = await Promise.race([
      fetch(request).then(async (res) => {
        if (res && res.ok) {
          await cache.put('./index.html', res.clone()).catch(() => {});
          if (url.pathname === '/' || url.pathname.endsWith('/index.html')) {
            await cache.put('./', res.clone()).catch(() => {});
          }
        }
        return res;
      }),
      timeoutPromise
    ]);
    clearTimeout(timerId);
    if (netRes && netRes.ok) return netRes;
  } catch {
    clearTimeout(timerId);
  }

  const fallback = await matchCachedFallback(request, url);
  return fallback || new Response('Offline cache missing. Reload once when online.', {
    status: 503,
    headers: { 'Content-Type': 'text/plain; charset=utf-8' }
  });
}

async function handleStaticRequest(event, request, url) {
  const cache = await caches.open(CACHE_NAME);
  let cached =
    (await cache.match(request, { ignoreSearch: true })) ||
    (await cache.match(url.pathname, { ignoreSearch: true })) ||
    (await caches.match(request, { ignoreSearch: true }));

  if (cached) {
    const isImmutableBundle = /\/assets\/index-[^/]+\.(?:js|css)$/i.test(url.pathname);
    if (!isImmutableBundle && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
      event.waitUntil(
        fetch(request)
          .then((res) => (res && res.ok ? cache.put(request, res.clone()) : null))
          .catch(() => {})
      );
    }
    if (request.headers.has('range')) {
      return buildRangeResponse(cached, request.headers.get('range'));
    }
    return cached;
  }

  try {
    const cleanReq = request.headers.has('range') ? new Request(request.url) : request;
    const netRes = await fetch(cleanReq);
    if (netRes && netRes.ok) {
      await cache.put(cleanReq, netRes.clone()).catch(() => {});
      if (request.headers.has('range')) {
        return buildRangeResponse(netRes, request.headers.get('range'));
      }
    }
    return netRes;
  } catch {
    if (url.pathname.endsWith('/')) {
      const shell = await matchCachedFallback(request, url);
      if (shell) return shell;
    }
    return Response.error();
  }
}

async function handleFontRequest(request) {
  const fontCache = await caches.open(RUNTIME_FONTS);
  const cached = await fontCache.match(request);
  const netPromise = fetch(request)
    .then((res) => {
      if (res && (res.ok || res.type === 'opaque')) {
        fontCache.put(request, res.clone()).catch(() => {});
      }
      return res;
    })
    .catch(() => cached || Response.error());
  return cached || netPromise;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => precacheAssetList(cache, PRECACHE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((k) => k !== CACHE_NAME && k !== RUNTIME_FONTS)
          .map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
      .then(async () => {
        const cache = await caches.open(CACHE_NAME);
        const keys = await cache.keys();
        await broadcastStatus({
          type: 'MINDORA_OFFLINE_STATUS',
          ready: keys.length > 0,
          cachedCount: keys.length,
          totalCount: PRECACHE_ASSETS.length
        });
      })
  );
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data !== 'object') return;
  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }
  if (data.type === 'MINDORA_PRECACHE_ALL') {
    event.waitUntil(
      caches.open(CACHE_NAME).then(async (cache) => {
        await precacheAssetList(cache, PRECACHE_ASSETS);
        const keys = await cache.keys();
        await broadcastStatus({
          type: 'MINDORA_OFFLINE_STATUS',
          ready: keys.length > 0,
          cachedCount: keys.length,
          totalCount: PRECACHE_ASSETS.length
        });
      })
    );
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(handleFontRequest(request));
    return;
  }

  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate' || request.destination === 'document') {
    event.respondWith(handleNavigateRequest(request, url));
    return;
  }

  event.respondWith(handleStaticRequest(event, request, url));
});
