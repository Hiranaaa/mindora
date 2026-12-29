import { getLanguage, t } from '../services/i18n.js';
import { getSettings } from '../services/storage.js';
import { escapeHtml, iconSvg } from '../utils/helpers.js';
import { getAvatarSvg, getBrandMarkSvg } from './game-art.js';

const NAV_ITEMS = [
  { route: '/', key: 'nav.home' },
  { route: '/games', key: 'nav.games' },
  { route: '/brain-training', key: 'nav.brain' },
  { route: '/multiplayer', key: 'nav.arena' },
  { route: '/leaderboard', key: 'nav.leaderboard' }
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
        ${escapeHtml(t(item.key))}
      </a>
    `;
  }).join('');

  const username = profile?.username || 'Player-4821';
  const level = profile?.level || 1;
  const avatarId = profile?.avatarId || 'avatar-01';
  const profileActive = isRouteActive(activeRoute, '/profile');
  const settings = getSettings();
  const activeTheme = theme || settings.theme || 'light';
  const isDark = activeTheme === 'dark';
  const soundOn = settings.soundEnabled !== false;
  const lang = getLanguage();

  return `
    <header class="site-header">
      <div class="container site-header__inner">
        <a href="#/" class="brand-mark" aria-label="MINDORA ${escapeHtml(t('nav.home'))}">
          ${getBrandMarkSvg(34)}
          <span>MINDORA</span>
        </a>

        <form class="navbar-search" id="navbar-search-form" role="search" aria-label="${escapeHtml(t('nav.searchPlaceholder'))}">
          ${iconSvg('search', 16)}
          <input
            type="search"
            id="navbar-search-input"
            class="navbar-search__input"
            placeholder="${escapeHtml(t('nav.searchPlaceholder'))}"
            aria-label="${escapeHtml(t('nav.searchPlaceholder'))}"
            aria-autocomplete="list"
            aria-controls="navbar-elastic-dropdown"
            autocomplete="off"
          />
          <button
            type="button"
            class="navbar-search__kbd"
            data-open-command="true"
            aria-label="${escapeHtml(t('ui.commandTitle'))}"
            title="${escapeHtml(t('ui.commandTitle'))} (Ctrl/⌘K)"
          >
            ⌘K
          </button>
          <div id="navbar-elastic-dropdown" class="elastic-dropdown liquid-glass" hidden role="listbox"></div>
        </form>

        <nav class="primary-nav" aria-label="Primary">
          ${navLinks}
        </nav>

        <div class="header-actions">
          <button
            type="button"
            id="navbar-cmd-mobile-btn"
            class="theme-toggle-btn mobile-only-nav-action"
            data-open-command="true"
            aria-label="${escapeHtml(t('ui.commandTitle'))}"
            title="${escapeHtml(t('ui.commandTitle'))}"
          >
            ${iconSvg('search', 17)}
          </button>

          <button
            type="button"
            id="navbar-favorites-btn"
            class="theme-toggle-btn desktop-only-header-action nav-fav-btn"
            data-open-favorites="true"
            data-favorites-dock="true"
            aria-label="${escapeHtml(t('ui.favoritesTitle'))}"
            title="${escapeHtml(t('ui.favoritesTitle'))}"
          >
            ${iconSvg('bookmark', 17)}
            <span class="nav-fav-btn__count tabular-nums" data-favorites-count>0</span>
          </button>

          <button
            type="button"
            id="navbar-sound-toggle"
            class="theme-toggle-btn"
            data-toggle-sound="true"
            aria-pressed="${soundOn ? 'true' : 'false'}"
            aria-label="${soundOn ? (lang === 'id' ? 'Matikan Efek Suara' : 'Mute Sound Effects') : (lang === 'id' ? 'Aktifkan Efek Suara' : 'Enable Sound Effects')}"
            title="${soundOn ? (lang === 'id' ? 'Efek Suara: Aktif' : 'Sound Effects: ON') : (lang === 'id' ? 'Efek Suara: Mati' : 'Sound Effects: OFF')}"
          >
            ${iconSvg(soundOn ? 'volumeOn' : 'volumeOff', 18)}
          </button>

          <button
            type="button"
            id="navbar-lang-toggle"
            class="lang-toggle-btn"
            data-toggle-lang="true"
            aria-label="${lang === 'id' ? 'Switch language to English' : 'Ganti bahasa ke Bahasa Indonesia'}"
            title="${lang === 'id' ? 'Bahasa Indonesia (klik untuk English)' : 'English (click for Bahasa Indonesia)'}"
          >
            ${lang === 'id' ? 'ID' : 'EN'}
          </button>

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
            aria-label="${escapeHtml(t('nav.leaderboard'))}"
            title="${escapeHtml(t('nav.leaderboard'))}"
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
            aria-label="${escapeHtml(t('nav.settings'))}"
            title="${escapeHtml(t('nav.settings'))}"
          >
            ${iconSvg('settings', 19)}
          </a>
        </div>
      </div>
    </header>
  `;
}

export function renderFooter() {
  const isId = getLanguage() === 'id';
  return `
    <footer class="site-footer">
      <div class="container site-footer__inner">
        <div class="site-footer__brand">
          <strong style="font-family:var(--font-display);font-size:1rem;">MINDORA &bull; ${isId ? 'Game Papan, Teka-Teki &amp; Asah Otak Instan' : 'Instant Board, Puzzle &amp; Brain Games'}</strong>
          <p class="site-footer__tagline">${isId ? '21 game berlevel 1–10 &bull; Tanpa login, tanpa iklan &bull; Progres tersimpan lokal.' : '21 handcrafted browser games with Levels 1–10 &bull; Zero sign-up, zero ads &bull; Progress saved locally.'}</p>
        </div>
        <nav class="site-footer__links" aria-label="Footer">
          <a href="#/about" class="site-footer__link">${escapeHtml(t('nav.about'))}</a>
          <a href="#/help" class="site-footer__link">${escapeHtml(t('nav.help'))}</a>
          <a href="#/privacy" class="site-footer__link">${escapeHtml(t('nav.privacy'))}</a>
          <a href="#/terms" class="site-footer__link">${escapeHtml(t('nav.terms'))}</a>
          <a href="#/settings" class="site-footer__link">${escapeHtml(t('nav.settings'))}</a>
        </nav>
      </div>
    </footer>
  `;
}
