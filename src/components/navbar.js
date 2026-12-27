import { getSettings } from '../services/storage.js';
import { escapeHtml, iconSvg } from '../utils/helpers.js';
import { getAvatarSvg, getBrandMarkSvg } from './game-art.js';

const NAV_ITEMS = [
  { route: '/', label: 'Home' },
  { route: '/games', label: 'Games' },
  { route: '/brain-training', label: 'Brain Training' },
  { route: '/multiplayer', label: 'Arena' },
  { route: '/leaderboard', label: 'Leaderboard' }
];

function isRouteActive(activeRoute, itemRoute) {
  if (itemRoute === '/') return activeRoute === '/';
  return activeRoute === itemRoute || activeRoute.startsWith(`${itemRoute}/`);
}

export function renderNavbar({ activeRoute = '/', profile, theme } = {}) {
  const navLinks = NAV_ITEMS.map((item) => {
    const active = isRouteActive(activeRoute, item.route);
    return `
      <a
        href="#${item.route}"
        class="primary-nav__link ${active ? 'is-active' : ''}"
        ${active ? 'aria-current="page"' : ''}
      >
        ${escapeHtml(item.label)}
      </a>
    `;
  }).join('');

  const username = profile?.username || 'Player-4821';
  const level = profile?.level || 1;
  const avatarId = profile?.avatarId || 'avatar-01';
  const profileActive = isRouteActive(activeRoute, '/profile');
  const activeTheme = theme || getSettings().theme || 'light';
  const isDark = activeTheme === 'dark';

  return `
    <header class="site-header">
      <div class="container site-header__inner">
        <a href="#/" class="brand-mark" aria-label="MINDORA Home">
          ${getBrandMarkSvg(34)}
          <span>MINDORA</span>
        </a>

        <form class="navbar-search" id="navbar-search-form" role="search" aria-label="Quick search games">
          ${iconSvg('search', 16)}
          <input
            type="search"
            id="navbar-search-input"
            class="navbar-search__input"
            placeholder="Search 21 games..."
            aria-label="Search 21 games"
            autocomplete="off"
          />
        </form>

        <nav class="primary-nav" aria-label="Primary">
          ${navLinks}
        </nav>

        <div class="header-actions">
          <button
            type="button"
            id="navbar-theme-toggle"
            class="theme-toggle-btn"
            data-toggle-theme="true"
            aria-pressed="${isDark ? 'true' : 'false'}"
            aria-label="${isDark ? 'Switch to Playground Pop Light Mode' : 'Switch to Midnight Console Dark Mode'}"
            title="${isDark ? 'Switch to Light Mode (Playground Pop)' : 'Switch to Dark Mode (Midnight Console)'}"
          >
            ${iconSvg(isDark ? 'sun' : 'moon', 18)}
          </button>

          <a
            href="#/leaderboard"
            class="btn btn--ghost btn--icon mobile-only-nav-action"
            aria-label="Leaderboard"
            title="Leaderboard"
          >
            ${iconSvg('trophy', 20)}
          </a>

          <a
            href="#/profile"
            class="guest-pill ${profileActive ? 'is-active' : ''}"
            ${profileActive ? 'aria-current="page"' : ''}
            aria-label="Player profile: ${escapeHtml(username)}, Level ${level}"
          >
            ${getAvatarSvg(avatarId, 'avatar--sm', { eager: true })}
            <span class="guest-pill__meta">
              <span class="guest-pill__name">${escapeHtml(username)}</span>
              <span class="guest-pill__level">Lv.${level}</span>
            </span>
          </a>

          <a
            href="#/settings"
            class="btn btn--ghost btn--icon"
            aria-label="Settings"
            title="Settings"
          >
            ${iconSvg('settings', 19)}
          </a>
        </div>
      </div>
    </header>
  `;
}

export function renderFooter() {
  return `
    <footer class="site-footer">
      <div class="container site-footer__inner">
        <div class="site-footer__brand">
          <strong style="font-family:var(--font-display);font-size:1rem;">MINDORA &bull; Instant Board, Puzzle &amp; Brain Games</strong>
          <p class="site-footer__tagline">21 handcrafted browser games &bull; Zero sign-up, zero ads &bull; Progress saved privately on this device.</p>
        </div>
        <nav class="site-footer__links" aria-label="Footer">
          <a href="#/about" class="site-footer__link">About</a>
          <a href="#/help" class="site-footer__link">Help Center</a>
          <a href="#/privacy" class="site-footer__link">Privacy</a>
          <a href="#/terms" class="site-footer__link">Terms</a>
          <a href="#/settings" class="site-footer__link">Settings</a>
        </nav>
      </div>
    </footer>
  `;
}
