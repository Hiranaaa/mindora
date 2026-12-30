import './styles/tokens.css';
import './styles/reset.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/pages.css';
import './styles/games.css';
import './styles/responsive.css';
import './styles/motion-shell.css';

import { renderBottomNavigation } from './components/bottom-navigation.js';
import { bindCommandPaletteGlobalShortcuts, openCommandPalette } from './components/command-palette.js';
import { mountFloatingShell, renderFloatingShell, updateFavoritesDockCount } from './components/floating-shell.js';
import { getGameArtSvg } from './components/game-art.js';
import { closeModal, openFavoritesSheet, openGameRulesModal } from './components/modal.js';
import { renderFooter, renderNavbar } from './components/navbar.js';
import { showToast } from './components/toast.js';
import { renderBrainTrainingPage } from './pages/brain-training.js';
import { renderGamesPage } from './pages/games.js';
import { renderHomePage } from './pages/home.js';
import { renderLeaderboardPage } from './pages/leaderboard.js';
import {
  renderCreateRoomPage,
  renderJoinRoomPage,
  renderLobbyPage,
  renderMatchResultsPage,
  renderMultiplayerHubPage
} from './pages/multiplayer.js';
import { renderPlayShellPage } from './pages/play-shell.js';
import { renderProfilePage } from './pages/profile.js';
import { renderSettingsPage } from './pages/settings.js';
import {
  renderAboutPage,
  renderDailyChallengePage,
  renderHelpPage,
  renderNotFoundPage,
  renderPrivacyPage,
  renderTermsPage
} from './pages/static-pages.js';
import { toggleFavorite } from './services/favorites.js';
import { ensureGuestProfile } from './services/guest.js';
import { getLanguage, t, toggleLanguage } from './services/i18n.js';
import { initPwaSupport, onPwaStateChange } from './services/pwa.js';
import { applySettingsToDocument, getSettings, saveSettings, shouldWarnStorage, toggleTheme } from './services/storage.js';
import { getGameById } from './utils/constants.js';
import { flyToTarget } from './utils/fx.js';
import { escapeHtml, iconSvg } from './utils/helpers.js';
import {
  animateCounters,
  bindFlipCards,
  initGlobalScrollTracker,
  initScrollRevealAndParallax,
  syncGlobalScrollState
} from './utils/motion.js';
import { matchRoute, navigateTo, parseHash } from './utils/router.js';
import { highlightQueryMatch, searchCatalogAndActions } from './utils/search.js';
import { didToneFireInCurrentClick, initGlobalAudioUnlock, playTone, unlockAudio } from './utils/sound.js';

let cleanupActivePage = null;

function syncSoundToggleControls() {
  const soundOn = getSettings().soundEnabled !== false;
  const isId = getLanguage() === 'id';
  document.querySelectorAll('[data-toggle-sound]').forEach((btn) => {
    btn.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
    btn.setAttribute(
      'aria-label',
      soundOn ? (isId ? 'Matikan Efek Suara' : 'Mute Sound Effects') : (isId ? 'Aktifkan Efek Suara' : 'Enable Sound Effects')
    );
    btn.setAttribute(
      'title',
      soundOn ? (isId ? 'Efek Suara: Aktif' : 'Sound Effects: ON') : (isId ? 'Efek Suara: Mati' : 'Sound Effects: OFF')
    );
    btn.innerHTML = iconSvg(soundOn ? 'volumeOn' : 'volumeOff', 18);
  });
  const trBtn = document.getElementById('tr-sfx-toggle');
  if (trBtn) {
    trBtn.className = `btn btn--sm ${soundOn ? 'btn--primary' : 'btn--secondary'}`;
    trBtn.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
    trBtn.innerHTML = `<span>⌨ ${isId ? 'SFX Keyboard' : 'Key SFX'}: ${soundOn ? 'ON' : 'OFF'}</span>`;
  }
}

function syncThemeToggleControls() {
  const isDark = getSettings().theme === 'dark';
  document.querySelectorAll('[data-toggle-theme]').forEach((btn) => {
    btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    btn.setAttribute(
      'aria-label',
      isDark ? 'Switch to Playground Pop Light Mode' : 'Switch to Midnight Console Dark Mode'
    );
    btn.setAttribute(
      'title',
      isDark ? 'Switch to Light Mode (Playground Pop)' : 'Switch to Dark Mode (Midnight Console)'
    );
    btn.innerHTML = iconSvg(isDark ? 'sun' : 'moon', 18);
  });
  const settingsSwitch = document.getElementById('settings-theme-switch');
  if (settingsSwitch) {
    settingsSwitch.setAttribute('aria-checked', isDark ? 'true' : 'false');
  }
}

function refreshHeaderAndNav(activePath) {
  const profile = ensureGuestProfile();
  const headerMount = document.getElementById('shell-navbar-mount');
  const bottomMount = document.getElementById('shell-bottom-mount');
  if (headerMount) headerMount.innerHTML = renderNavbar({ activeRoute: activePath, profile });
  if (bottomMount) bottomMount.innerHTML = renderBottomNavigation(activePath);
  updateFavoritesDockCount();
}

function bindElasticNavbarSearch(container) {
  const form = container.querySelector('#navbar-search-form');
  const input = container.querySelector('#navbar-search-input');
  const dropdown = container.querySelector('#navbar-elastic-dropdown');
  if (!form || !input || !dropdown) return () => {};

  const renderHits = (q) => {
    const query = q.trim();
    if (!query) {
      dropdown.hidden = true;
      dropdown.innerHTML = '';
      return;
    }
    const { games } = searchCatalogAndActions(query);
    const hits = games.slice(0, 6);
    if (!hits.length) {
      dropdown.innerHTML = `<div style="padding:10px 12px;font-size:0.82rem;color:var(--ink-secondary);">${escapeHtml(t('ui.commandEmpty'))}</div>`;
      dropdown.hidden = false;
      return;
    }
    dropdown.innerHTML = hits.map((g) => {
      const marked = highlightQueryMatch(g.title, query)
        .map((p) => (p.match ? `<mark class="elastic-mark">${escapeHtml(p.text)}</mark>` : escapeHtml(p.text)))
        .join('');
      return `
        <a href="${escapeHtml(g.route)}" class="elastic-item" role="option" data-elastic-pick="true">
          <span class="elastic-item__thumb">${getGameArtSvg(g.id, { eager: true })}</span>
          <span class="elastic-item__meta">
            <strong>${marked}</strong>
            <span>${escapeHtml(g.modeBadge)} · +${g.xpBase} XP</span>
          </span>
        </a>
      `;
    }).join('');
    dropdown.hidden = false;
  };

  let timer = null;
  const onInput = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => renderHits(input.value), 55);
  };
  const onFocus = () => {
    if (input.value.trim()) renderHits(input.value);
  };
  const onDocClick = (e) => {
    if (!form.contains(e.target)) {
      dropdown.hidden = true;
    }
  };
  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      dropdown.hidden = true;
      input.blur();
    }
  };

  input.addEventListener('input', onInput);
  input.addEventListener('focus', onFocus);
  input.addEventListener('keydown', onKeyDown);
  document.addEventListener('click', onDocClick);

  return () => {
    window.clearTimeout(timer);
    input.removeEventListener('input', onInput);
    input.removeEventListener('focus', onFocus);
    input.removeEventListener('keydown', onKeyDown);
    document.removeEventListener('click', onDocClick);
  };
}

const ROUTES = [
  { path: '/', render: () => renderHomePage() },
  { path: '/games', render: (ctx) => renderGamesPage(ctx) },
  { path: '/brain-training', render: () => renderBrainTrainingPage() },
  { path: '/daily-challenge', render: () => renderDailyChallengePage() },
  { path: '/multiplayer', render: () => renderMultiplayerHubPage() },
  { path: '/multiplayer/create', render: () => renderCreateRoomPage() },
  { path: '/multiplayer/join', render: () => renderJoinRoomPage() },
  { path: '/multiplayer/lobby/:code', render: (ctx) => renderLobbyPage(ctx) },
  { path: '/multiplayer/results/:matchId', render: (ctx) => renderMatchResultsPage(ctx) },
  { path: '/leaderboard', render: () => renderLeaderboardPage() },
  {
    path: '/profile',
    render: (ctx) => renderProfilePage({ onProfileChange: () => refreshHeaderAndNav(ctx.path) })
  },
  {
    path: '/settings',
    render: (ctx) => renderSettingsPage({
      onReset: () => refreshHeaderAndNav(ctx.path),
      onThemeChange: () => syncThemeToggleControls(),
      onLanguageChange: () => renderApp()
    })
  },
  { path: '/about', render: () => renderAboutPage() },
  { path: '/help', render: () => renderHelpPage() },
  { path: '/privacy', render: () => renderPrivacyPage() },
  { path: '/terms', render: () => renderTermsPage() },
  {
    path: '/play/:slug',
    render: (ctx) => renderPlayShellPage({ ...ctx, onProgressUpdate: () => refreshHeaderAndNav(ctx.path) })
  },
  { path: '*', render: () => renderNotFoundPage() }
];

function renderApp() {
  const appEl = document.getElementById('app');
  if (!appEl) return;

  if (typeof cleanupActivePage === 'function') {
    cleanupActivePage();
    cleanupActivePage = null;
  }

  closeModal();
  document.getElementById('toast-root')?.replaceChildren();
  const profile = ensureGuestProfile();
  const { path, params } = parseHash();
  const matched = matchRoute(path, ROUTES) || { def: ROUTES[ROUTES.length - 1], routeParams: {} };

  const view = matched.def.render({
    path,
    queryParams: params,
    routeParams: matched.routeParams
  });

  if (view.isPlayShell) {
    appEl.innerHTML = `
      <div class="app-shell">
        <div id="floating-shell-mount">${renderFloatingShell({ isPlayShell: true })}</div>
        ${view.html}
      </div>
    `;
  } else {
    appEl.innerHTML = `
      <div class="app-shell">
        <div id="shell-navbar-mount">${renderNavbar({ activeRoute: path, profile })}</div>
        <main id="main-content" class="main-content">
          <div class="container">${view.html}</div>
        </main>
        ${renderFooter()}
        <div id="shell-bottom-mount">${renderBottomNavigation(path)}</div>
        <div id="floating-shell-mount">${renderFloatingShell({ isPlayShell: false })}</div>
      </div>
    `;
  }

  const cleanups = [];
  if (typeof view.onMount === 'function') {
    const maybeCleanup = view.onMount(appEl);
    if (typeof maybeCleanup === 'function') {
      cleanups.push(maybeCleanup);
    }
  }

  cleanups.push(bindElasticNavbarSearch(appEl));
  cleanups.push(mountFloatingShell(appEl));
  cleanups.push(initScrollRevealAndParallax(appEl));
  cleanups.push(animateCounters(appEl));
  cleanups.push(bindFlipCards(appEl));
  updateFavoritesDockCount();

  cleanupActivePage = () => {
    cleanups.forEach((fn) => {
      if (typeof fn === 'function') fn();
    });
  };

  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  syncGlobalScrollState();
}

// Global delegation for Sound, Language (EN/ID), Theme, Command Palette, Favorites Fly-to-Tray, Quick View & UI SFX
document.addEventListener('click', (event) => {
  const soundBtn = event.target.closest?.('[data-toggle-sound]');
  if (soundBtn) {
    const nextSound = !(getSettings().soundEnabled !== false);
    saveSettings({ soundEnabled: nextSound });
    syncSoundToggleControls();
    if (nextSound) {
      unlockAudio();
      playTone('success');
    }
    const isId = getLanguage() === 'id';
    showToast({
      message: nextSound
        ? (isId ? 'Efek suara diaktifkan' : 'Sound effects enabled')
        : (isId ? 'Efek suara dimatikan' : 'Sound effects muted'),
      type: 'info',
      duration: 1800
    });
    return;
  }

  const langBtn = event.target.closest?.('[data-toggle-lang]');
  if (langBtn) {
    playTone('uiTap');
    const nextLang = toggleLanguage();
    renderApp();
    showToast({
      message: nextLang === 'id' ? t('lang.switchedToId') : t('lang.switchedToEn'),
      type: 'info',
      duration: 2000
    });
    return;
  }

  const themeBtn = event.target.closest?.('[data-toggle-theme]');
  if (themeBtn) {
    playTone('uiTap');
    const next = toggleTheme();
    syncThemeToggleControls();
    showToast({
      message: next.theme === 'dark' ? 'Midnight Console (Dark Mode)' : 'Playground Pop (Light Mode)',
      type: 'info',
      duration: 2000
    });
    return;
  }

  const cmdTrigger = event.target.closest?.('[data-open-command]');
  if (cmdTrigger) {
    playTone('uiTap');
    openCommandPalette();
    return;
  }

  const favSheetTrigger = event.target.closest?.('[data-open-favorites]');
  if (favSheetTrigger) {
    playTone('uiTap');
    openFavoritesSheet();
    return;
  }

  const favBtn = event.target.closest?.('[data-toggle-fav]');
  if (favBtn) {
    const gameId = favBtn.getAttribute('data-toggle-fav');
    const game = getGameById(gameId);
    if (game) {
      const res = toggleFavorite(gameId);
      document.querySelectorAll(`[data-toggle-fav="${gameId}"]`).forEach((btn) => {
        btn.classList.toggle('is-saved', res.saved);
        btn.setAttribute('aria-pressed', res.saved ? 'true' : 'false');
        btn.setAttribute('title', res.saved ? t('ui.savedFavorite') : t('ui.saveFavorite'));
        btn.innerHTML = iconSvg(res.saved ? 'bookmarkFilled' : 'bookmark', 14);
      });
      if (res.saved) {
        playTone('success');
        flyToTarget(favBtn, null, { label: game.title });
      } else {
        playTone('uiTap');
      }
      updateFavoritesDockCount();
      showToast({
        message: t(res.saved ? 'ui.savedToast' : 'ui.removedToast', { title: game.title }),
        type: res.saved ? 'success' : 'info',
        duration: 2200
      });
    }
    return;
  }

  const trigger = event.target.closest?.('[data-open-rules]');
  if (trigger) {
    playTone('uiTap');
    const gameId = trigger.getAttribute('data-open-rules');
    const game = getGameById(gameId);
    if (game) {
      openGameRulesModal(game);
    }
    return;
  }

  if (!didToneFireInCurrentClick()) {
    const navTarget = event.target.closest?.('a.primary-nav__link, a.bottom-nav__item, a.game-card__link, a.btn');
    if (navTarget) {
      playTone('nav');
      return;
    }
    const uiTarget = event.target.closest?.('button:not(:disabled), [role="tab"], [role="switch"]');
    if (uiTarget) {
      playTone('uiTap');
    }
  }
});

// Global delegation for Desktop Navbar Quick Search
document.addEventListener('submit', (event) => {
  const searchForm = event.target.closest?.('#navbar-search-form');
  if (!searchForm) return;
  event.preventDefault();
  playTone('nav');
  const input = searchForm.querySelector('#navbar-search-input');
  const q = (input?.value || '').trim();
  const dropdown = searchForm.querySelector('#navbar-elastic-dropdown');
  if (dropdown) dropdown.hidden = true;
  navigateTo(q ? `/games?q=${encodeURIComponent(q)}` : '/games');
});

// Boot application
initGlobalAudioUnlock();
applySettingsToDocument();
ensureGuestProfile();
initPwaSupport();
onPwaStateChange((pwaState) => {
  if (!pwaState?.fullReady || !pwaState?.cacheName) return;
  try {
    const key = 'mindora_offline_toast_ver';
    if (localStorage.getItem(key) !== pwaState.cacheName) {
      localStorage.setItem(key, pwaState.cacheName);
      showToast({ message: t('ui.offlineReadyToast'), type: 'success', duration: 4000 });
    }
  } catch {
    // Ignore storage failure
  }
});
initGlobalScrollTracker();
document.documentElement.toggleAttribute('data-offline', typeof navigator !== 'undefined' && navigator.onLine === false);
window.addEventListener('offline', () => {
  document.documentElement.setAttribute('data-offline', 'true');
  showToast({ message: t('ui.offlineToast'), type: 'info', duration: 4500 });
});
window.addEventListener('online', () => {
  document.documentElement.removeAttribute('data-offline');
  showToast({ message: t('ui.onlineToast'), type: 'success', duration: 2800 });
});
bindCommandPaletteGlobalShortcuts((kind) => {
  if (kind === 'theme') syncThemeToggleControls();
  if (kind === 'sound') syncSoundToggleControls();
  if (kind === 'lang') renderApp();
});
if (shouldWarnStorage()) {
  showToast({
    message: 'Browser localStorage unavailable; session progress will persist only for this tab.',
    type: 'warning',
    duration: 5000
  });
}

window.addEventListener('hashchange', renderApp);
renderApp();
if (typeof window !== 'undefined') window.__MINDORA_MOUNTED__ = true;
