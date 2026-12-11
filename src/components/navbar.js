import { escapeHtml, iconSvg } from '../utils/helpers.js';
import { getAvatarSvg, getBrandMarkSvg } from './game-art.js';

const NAV_ITEMS = [
  { route: '/', label: 'Home' },
  { route: '/games', label: 'Games' },
  { route: '/brain-training', label: 'Brain Training' },
  { route: '/multiplayer', label: 'Multiplayer' },
  { route: '/leaderboard', label: 'Leaderboard' },
  { route: '/profile', label: 'Profile' }
];

function isRouteActive(activeRoute, itemRoute) {
  if (itemRoute === '/') return activeRoute === '/';
  return activeRoute === itemRoute || activeRoute.startsWith(`${itemRoute}/`);
}

export function renderNavbar({ activeRoute = '/', profile } = {}) {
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

  return `
    <header class="site-header">
      <div class="container site-header__inner">
        <a href="#/" class="brand-mark" aria-label="MINDORA Home">
          ${getBrandMarkSvg(32)}
          <span>MINDORA</span>
        </a>

        <nav class="primary-nav" aria-label="Primary Navigation">
          ${navLinks}
        </nav>

        <div class="header-actions">
          <a
            href="#/leaderboard"
            class="btn btn--ghost btn--icon mobile-only-nav-action"
            aria-label="Leaderboard"
            title="Leaderboard"
          >
            ${iconSvg('trophy', 20)}
          </a>

          <a href="#/profile" class="guest-pill" aria-label="Guest profile: ${escapeHtml(username)}">
            ${getAvatarSvg(avatarId, 'avatar--sm')}
            <span class="guest-pill__meta">
              <span class="guest-pill__name">${escapeHtml(username)}</span>
              <span class="guest-pill__level">Lv.${level} Guest</span>
            </span>
          </a>

          <a
            href="#/settings"
            class="btn btn--ghost btn--icon desktop-only-header-action"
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
          <strong style="font-family:var(--font-display);font-size:1rem;">MINDORA</strong>
          <p class="site-footer__tagline">Play Smart. Think Fast. Connect Together. Guest-first local storage mode.</p>
        </div>
        <nav class="site-footer__links" aria-label="Footer Navigation">
          <a href="#/about" class="site-footer__link">About</a>
          <a href="#/help" class="site-footer__link">Help Center</a>
          <a href="#/privacy" class="site-footer__link">Privacy Policy</a>
          <a href="#/terms" class="site-footer__link">Terms</a>
        </nav>
      </div>
    </footer>
  `;
}
