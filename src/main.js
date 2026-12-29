import './styles/tokens.css';
import './styles/reset.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/pages.css';
import './styles/games.css';
import './styles/responsive.css';

import { renderBottomNavigation } from './components/bottom-navigation.js';
import { closeModal, openGameRulesModal } from './components/modal.js';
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
import { ensureGuestProfile } from './services/guest.js';
import { getLanguage, t, toggleLanguage } from './services/i18n.js';
import { applySettingsToDocument, getSettings, saveSettings, shouldWarnStorage, toggleTheme } from './services/storage.js';
import { getGameById } from './utils/constants.js';
import { iconSvg } from './utils/helpers.js';
import { matchRoute, navigateTo, parseHash } from './utils/router.js';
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
    appEl.innerHTML = `<div class="app-shell">${view.html}</div>`;
  } else {
    appEl.innerHTML = `
      <div class="app-shell">
        <div id="shell-navbar-mount">${renderNavbar({ activeRoute: path, profile })}</div>
        <main id="main-content" class="main-content">
          <div class="container">${view.html}</div>
        </main>
        ${renderFooter()}
        <div id="shell-bottom-mount">${renderBottomNavigation(path)}</div>
      </div>
    `;
  }

  if (typeof view.onMount === 'function') {
    const maybeCleanup = view.onMount(appEl);
    if (typeof maybeCleanup === 'function') {
      cleanupActivePage = maybeCleanup;
    }
  }

  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
}

// Global delegation for Sound, Language (EN/ID), Theme Toggle, Game Card Rules (?) modal, and universal UI SFX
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
  navigateTo(q ? `/games?q=${encodeURIComponent(q)}` : '/games');
});

// Boot application
initGlobalAudioUnlock();
applySettingsToDocument();
ensureGuestProfile();
if (shouldWarnStorage()) {
  showToast({
    message: 'Browser localStorage unavailable; session progress will persist only for this tab.',
    type: 'warning',
    duration: 5000
  });
}

window.addEventListener('hashchange', renderApp);
renderApp();
