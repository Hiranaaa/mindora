import { escapeHtml, iconSvg } from '../utils/helpers.js';

const BOTTOM_ITEMS = [
  { route: '/', label: 'Home', icon: 'home' },
  { route: '/games', label: 'Games', icon: 'gamepad' },
  { route: '/brain-training', label: 'Brain', icon: 'brain' },
  { route: '/multiplayer', label: 'Multi', icon: 'users' },
  { route: '/profile', label: 'Profile', icon: 'user' }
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
        ${iconSvg(item.icon, 20)}
        <span>${escapeHtml(item.label)}</span>
      </a>
    `;
  }).join('');

  return `
    <nav class="bottom-nav" aria-label="Mobile Navigation">
      ${itemsHtml}
    </nav>
  `;
}
