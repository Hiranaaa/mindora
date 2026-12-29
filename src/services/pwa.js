import { getLanguage } from './i18n.js';

let deferredPrompt = null;
let swRegistration = null;
const listeners = new Set();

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
  return {
    supported: typeof window !== 'undefined' && ('serviceWorker' in navigator),
    installed: isStandaloneMode(),
    canPrompt: Boolean(deferredPrompt),
    iosHint: isIosSafariHintNeeded(),
    swRegistered: Boolean(swRegistration)
  };
}

export function onPwaStateChange(callback) {
  if (typeof callback !== 'function') return () => {};
  listeners.add(callback);
  return () => listeners.delete(callback);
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

  if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('./sw.js', { scope: './' })
      .then((reg) => {
        swRegistration = reg;
        notifyListeners();
      })
      .catch(() => {
        // Silent in restricted/sandbox preview contexts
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
