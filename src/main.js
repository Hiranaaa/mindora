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
import { applySettingsToDocument, shouldWarnStorage } from './services/storage.js';
import { getGameById } from './utils/constants.js';
import { matchRoute, parseHash } from './utils/router.js';

let cleanupActivePage = null;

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
    render: (ctx) => renderSettingsPage({ onReset: () => refreshHeaderAndNav(ctx.path) })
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

// Global delegation for Game Card Rules (?) modal
document.addEventListener('click', (event) => {
  const trigger = event.target.closest?.('[data-open-rules]');
  if (!trigger) return;
  const gameId = trigger.getAttribute('data-open-rules');
  const game = getGameById(gameId);
  if (game) {
    openGameRulesModal(game);
  }
});

// Boot application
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
