import { t } from '../services/i18n.js';
import { escapeHtml, iconSvg } from '../utils/helpers.js';

const BOTTOM_ITEMS = [
  { route: '/', key: 'nav.home', icon: 'home' },
  { route: '/games', key: 'nav.games', icon: 'gamepad' },
  { route: '/brain-training', key: 'nav.brainShort', icon: 'brain' },
  { route: '/multiplayer', key: 'nav.arena', icon: 'users' },
  { route: '/profile', key: 'nav.profile', icon: 'user' }
];

function isActive(activeRoute, itemRoute) {
  if (itemRoute === '/') return activeRoute === '/';
  return activeRoute === itemRoute || activeRoute.startsWith(`${itemRoute}/`);
}

export function renderBottomNavigation(activeRoute = '/') {
  const itemsHtml = BOTTOM_ITEMS.map((item) => {
    const active = isActive(activeRoute, item.route);
    return `
      <a
        href="#${item.route}"
        class="bottom-nav__item ${active ? 'is-active' : ''}"
        ${active ? 'aria-current="page"' : ''}
      >
        <span class="bottom-nav__icon">${iconSvg(item.icon, 19)}</span>
        <span class="bottom-nav__label">${escapeHtml(t(item.key))}</span>
      </a>
    `;
  }).join('');

  return `
    <nav class="bottom-nav liquid-glass" aria-label="Mobile">
      ${itemsHtml}
    </nav>
  `;
}
