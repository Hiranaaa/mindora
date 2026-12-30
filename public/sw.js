const CACHE_NAME = /* __MINDORA_CACHE_NAME__ */ 'mindora-offline-dev';
const RUNTIME_FONTS = 'mindora-fonts-v1';

const CRITICAL_ASSETS = /* __MINDORA_CRITICAL_START__ */ [
  './',
  './index.html',
  './favicon.svg',
  './manifest.webmanifest',
  './icons/icon-192.png'
] /* __MINDORA_CRITICAL_END__ */;

const PRECACHE_ASSETS = /* __MINDORA_PRECACHE_START__ */ [
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
] /* __MINDORA_PRECACHE_END__ */;

function toCleanResponse(res) {
  if (!res || !res.redirected) return res;
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers: new Headers(res.headers)
  });
}

async function precacheCriticalAssets(cache) {
  await Promise.all(
    CRITICAL_ASSETS.map(async (url) => {
      const req = new Request(url, { cache: 'reload' });
      const res = await fetch(req);
      if (!res || !res.ok) {
        throw new Error(`Critical precache failed for ${url}`);
      }
      const clean = toCleanResponse(res);
      await cache.put(url, clean);
    })
  );
}

async function precacheMediaAssets(cache, urls) {
  const BATCH_SIZE = 10;
  for (let i = 0; i < urls.length; i += BATCH_SIZE) {
    const batch = urls.slice(i, i + BATCH_SIZE);
    await Promise.all(
      batch.map(async (url) => {
        try {
          const existing = await cache.match(url, { ignoreSearch: true });
          if (existing) return;
          const req = new Request(url, { cache: 'reload' });
          const res = await fetch(req);
          if (res && res.ok) {
            await cache.put(url, toCleanResponse(res));
          }
        } catch {
          // Optional media retryable via MINDORA_PRECACHE_ALL
        }
      })
    );
  }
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
    (await cache.match('./index.html', { ignoreSearch: true })) ||
    (await cache.match('./', { ignoreSearch: true }))
  );
}

async function handleNavigateRequest(request, url) {
  const cache = await caches.open(CACHE_NAME);
  let timerId;
  const timeoutPromise = new Promise((resolve) => {
    timerId = setTimeout(() => resolve(null), 2200);
  });

  try {
    const netRes = await Promise.race([
      fetch(request).then(async (res) => {
        if (res && res.ok) {
          const clean = toCleanResponse(res.clone());
          await cache.put('./index.html', clean.clone()).catch(() => {});
          if (url.pathname === '/' || url.pathname.endsWith('/index.html')) {
            await cache.put('./', clean).catch(() => {});
          }
        }
        return res;
      }),
      timeoutPromise
    ]);
    clearTimeout(timerId);
    if (netRes && netRes.ok) return toCleanResponse(netRes);
  } catch {
    clearTimeout(timerId);
  }

  const fallback = await matchCachedFallback(request, url);
  return fallback ? toCleanResponse(fallback) : new Response(
    '<!DOCTYPE html><html><body style="font-family:system-ui;padding:32px;text-align:center;"><h2>MINDORA Offline</h2><p>Buka sekali selagi online untuk menyimpan game offline.</p><button onclick="location.reload()" style="padding:10px 18px;border-radius:10px;border:0;background:#2563EB;color:#fff;font-weight:700;">Muat Ulang</button></body></html>',
    { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
  );
}

async function handleStaticRequest(event, request, url) {
  const cache = await caches.open(CACHE_NAME);
  const cached =
    (await cache.match(request, { ignoreSearch: true })) ||
    (await cache.match(url.pathname, { ignoreSearch: true })) ||
    (await caches.match(request, { ignoreSearch: true }));

  if (cached) {
    const isImmutableBundle = /\/assets\/index-[^/]+\.(?:js|css)$/i.test(url.pathname);
    if (!isImmutableBundle && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
      event.waitUntil(
        fetch(request)
          .then((res) => (res && res.ok ? cache.put(request, toCleanResponse(res.clone())) : null))
          .catch(() => {})
      );
    }
    if (request.headers.has('range')) {
      return buildRangeResponse(cached, request.headers.get('range'));
    }
    return toCleanResponse(cached);
  }

  try {
    const cleanReq = request.headers.has('range') ? new Request(request.url) : request;
    const netRes = await fetch(cleanReq);
    if (netRes && netRes.ok) {
      const clean = toCleanResponse(netRes);
      await cache.put(cleanReq, clean.clone()).catch(() => {});
      if (request.headers.has('range')) {
        return buildRangeResponse(clean, request.headers.get('range'));
      }
      return clean;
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
  if (cached) return cached;

  try {
    const res = await fetch(request);
    if (res && (res.ok || res.type === 'opaque')) {
      await fontCache.put(request, res.clone()).catch(() => {});
    }
    return res;
  } catch {
    const isCss = request.url.includes('fonts.googleapis.com');
    return new Response('', {
      status: 200,
      headers: { 'Content-Type': isCss ? 'text/css; charset=utf-8' : 'application/octet-stream' }
    });
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(async (cache) => {
        await precacheCriticalAssets(cache);
        await precacheMediaAssets(cache, PRECACHE_ASSETS);
      })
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
        const total = CRITICAL_ASSETS.length + PRECACHE_ASSETS.length;
        await broadcastStatus({
          type: 'MINDORA_OFFLINE_STATUS',
          ready: keys.length >= CRITICAL_ASSETS.length,
          cachedCount: keys.length,
          totalCount: total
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
        await precacheCriticalAssets(cache);
        await precacheMediaAssets(cache, PRECACHE_ASSETS);
        const keys = await cache.keys();
        const total = CRITICAL_ASSETS.length + PRECACHE_ASSETS.length;
        await broadcastStatus({
          type: 'MINDORA_OFFLINE_STATUS',
          ready: keys.length >= CRITICAL_ASSETS.length,
          cachedCount: keys.length,
          totalCount: total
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
