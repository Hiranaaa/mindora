import { getLanguage } from './i18n.js';

let deferredPrompt = null;
let swRegistration = null;
let offlineStatus = {
  offlineReady: false,
  fullReady: false,
  cacheName: null,
  cachedCount: 0,
  totalCount: 0
};
const listeners = new Set();

function isOnlineNow() {
  if (typeof navigator === 'undefined' || typeof navigator.onLine !== 'boolean') return true;
  return navigator.onLine;
}

function notifyListeners() {
  const state = getPwaInstallState();
  listeners.forEach((cb) => {
    try {
      cb(state);
    } catch {
      // Ignore subscriber error
    }
  });
}

export async function refreshOfflineCacheCount() {
  if (typeof window === 'undefined' || !('caches' in window)) {
    return offlineStatus;
  }
  try {
    const keys = await window.caches.keys();
    const activeKey = keys.find((k) => k.startsWith('mindora-offline-')) || keys.find((k) => k.startsWith('mindora-'));
    if (!activeKey) return offlineStatus;
    const cache = await window.caches.open(activeKey);
    const entries = await cache.keys();
    offlineStatus = {
      offlineReady: entries.length >= 6 && (offlineStatus.totalCount === 0 || entries.length >= Math.min(offlineStatus.totalCount, 80)),
      cachedCount: entries.length,
      totalCount: Math.max(offlineStatus.totalCount, entries.length)
    };
    notifyListeners();
    return offlineStatus;
  } catch {
    return offlineStatus;
  }
}

export function isStandaloneMode() {
  if (typeof window === 'undefined') return false;
  return Boolean(
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
    window.navigator?.standalone === true
  );
}

export function isIosSafariHintNeeded() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return isIos && !isStandaloneMode();
}

export function getPwaInstallState() {
  const swControlled = typeof navigator !== 'undefined' && Boolean(navigator.serviceWorker?.controller);
  return {
    supported: typeof window !== 'undefined' && ('serviceWorker' in navigator),
    installed: isStandaloneMode(),
    canPrompt: Boolean(deferredPrompt),
    iosHint: isIosSafariHintNeeded(),
    swRegistered: Boolean(swRegistration) || swControlled,
    online: isOnlineNow(),
    offlineReady: offlineStatus.offlineReady || swControlled,
    fullReady: offlineStatus.fullReady,
    cacheName: offlineStatus.cacheName,
    cachedCount: offlineStatus.cachedCount,
    totalCount: offlineStatus.totalCount
  };
}

export function onPwaStateChange(callback) {
  if (typeof callback !== 'function') return () => {};
  listeners.add(callback);
  return () => listeners.delete(callback);
}

let warmupInFlight = null;

export async function warmOfflineFromWindow() {
  if (typeof window === 'undefined' || !('caches' in window) || !isOnlineNow()) {
    return offlineStatus;
  }
  if (warmupInFlight) return warmupInFlight;

  warmupInFlight = (async () => {
    try {
      const res = await fetch('./offline-manifest.json', { cache: 'no-store' });
      if (!res || !res.ok) return offlineStatus;
      const manifest = await res.json();
      if (!manifest?.cacheName || !Array.isArray(manifest.assets) || !manifest.assets.length) {
        return offlineStatus;
      }

      const cache = await window.caches.open(manifest.cacheName);
      const total = manifest.assets.length;
      const missing = [];
      for (const url of manifest.assets) {
        const hit = await cache.match(url, { ignoreSearch: true });
        if (!hit) missing.push(url);
      }

      const BATCH = 8;
      for (let i = 0; i < missing.length; i += BATCH) {
        await Promise.all(
          missing.slice(i, i + BATCH).map(async (url) => {
            try {
              const r = await fetch(url);
              if (r && r.ok && !r.redirected) await cache.put(url, r);
            } catch {
              // Skip transient offline blip
            }
          })
        );
      }

      const entries = await cache.keys();
      offlineStatus = {
        offlineReady: entries.length >= 6,
        fullReady: entries.length >= total,
        cacheName: manifest.cacheName,
        cachedCount: entries.length,
        totalCount: total
      };
      notifyListeners();
      return offlineStatus;
    } catch {
      return offlineStatus;
    } finally {
      warmupInFlight = null;
    }
  })();

  return warmupInFlight;
}

export async function syncOfflineCache() {
  const isId = getLanguage() === 'id';
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return {
      ok: false,
      message: isId ? 'Browser ini tidak mendukung Service Worker offline.' : 'Offline Service Worker is unsupported in this browser.'
    };
  }
  try {
    const reg = swRegistration || (await navigator.serviceWorker.getRegistration('./'));
    const target = navigator.serviceWorker.controller || reg?.active || reg?.installing || reg?.waiting;
    if (target) {
      target.postMessage({ type: 'MINDORA_PRECACHE_ALL' });
    }
    await navigator.serviceWorker.ready;
    await warmOfflineFromWindow();
    const status = await refreshOfflineCacheCount();
    return {
      ok: status.cachedCount > 0,
      cachedCount: status.cachedCount,
      message: status.cachedCount > 0
        ? (isId ? `Mode offline siap (${status.cachedCount} aset tersimpan di perangkat).` : `Offline mode ready (${status.cachedCount} assets saved on device).`)
        : (isId ? 'Cache offline sedang disiapkan di latar belakang.' : 'Offline cache is warming up in the background.')
    };
  } catch {
    return {
      ok: false,
      message: isId ? 'Gagal memeriksa cache offline.' : 'Could not verify offline cache.'
    };
  }
}

export function initPwaSupport() {
  if (typeof window === 'undefined') return;

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
    notifyListeners();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    notifyListeners();
  });

  window.addEventListener('online', () => {
    notifyListeners();
    warmOfflineFromWindow();
  });
  window.addEventListener('offline', notifyListeners);

  if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
    const hadController = Boolean(navigator.serviceWorker.controller);

    navigator.serviceWorker.addEventListener('message', (event) => {
      const data = event.data;
      if (data && data.type === 'MINDORA_OFFLINE_STATUS') {
        offlineStatus = {
          offlineReady: Boolean(data.ready),
          fullReady: Boolean(data.fullReady),
          cacheName: data.cacheName || null,
          cachedCount: Number(data.cachedCount) || 0,
          totalCount: Number(data.totalCount) || 0
        };
        notifyListeners();
      }
    });

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController) {
        try {
          if (!window.sessionStorage?.getItem('mindora_sw_reloaded')) {
            window.sessionStorage?.setItem('mindora_sw_reloaded', '1');
            window.location.reload();
            return;
          }
        } catch {
          window.location.reload();
          return;
        }
      }
      refreshOfflineCacheCount();
      warmOfflineFromWindow();
    });

    navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' })
      .then((reg) => {
        swRegistration = reg;
        if (isOnlineNow()) {
          reg.update?.().catch(() => {});
        }
        reg.addEventListener?.('updatefound', () => {
          const worker = reg.installing;
          worker?.addEventListener('statechange', () => {
            if (worker.state === 'activated') {
              refreshOfflineCacheCount();
              warmOfflineFromWindow();
            }
          });
        });
        navigator.serviceWorker.ready.then(() => {
          warmOfflineFromWindow();
        }).catch(() => {});
        refreshOfflineCacheCount();
        notifyListeners();
      })
      .catch(() => {
        // Silent in restricted/sandbox preview contexts
      });

    document.addEventListener?.('visibilitychange', () => {
      if (document.visibilityState === 'visible' && isOnlineNow()) {
        swRegistration?.update?.().catch(() => {});
        warmOfflineFromWindow();
      }
    });
  }
}

export async function promptPwaInstall() {
  const isId = getLanguage() === 'id';
  if (isStandaloneMode()) {
    return {
      outcome: 'already-installed',
      message: isId ? 'MINDORA sudah terpasang sebagai aplikasi.' : 'MINDORA is already installed as an app.'
    };
  }
  if (deferredPrompt && typeof deferredPrompt.prompt === 'function') {
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      deferredPrompt = null;
      notifyListeners();
      return {
        outcome: choice?.outcome || 'dismissed',
        message: choice?.outcome === 'accepted'
          ? (isId ? 'MINDORA sedang dipasang ke perangkatmu!' : 'Installing MINDORA to your device!')
          : (isId ? 'Pemasangan dibatalkan.' : 'App installation cancelled.')
      };
    } catch {
      return { outcome: 'error', message: isId ? 'Gagal memunculkan prompt instalasi.' : 'Unable to open install prompt.' };
    }
  }
  if (isIosSafariHintNeeded()) {
    return {
      outcome: 'ios-instructions',
      message: isId
        ? 'Di Safari iOS: ketuk ikon Bagikan (Share) lalu pilih "Tambah ke Layar Utama".'
        : 'In iOS Safari: tap the Share button, then choose "Add to Home Screen".'
    };
  }
  return {
    outcome: 'manual-instructions',
    message: isId
      ? 'Buka menu browser Anda lalu pilih "Install MINDORA" atau "Add to Home Screen".'
      : 'Open your browser menu and choose "Install MINDORA" or "Add to Home Screen".'
  };
}
