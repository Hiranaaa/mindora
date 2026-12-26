/**
 * MINDORA Warm Tabletop Club Artwork & Avatar Registry
 * Serves bespoke WebP tabletop illustrations, storybook animal club avatars,
 * editorial spot illustrations, and the forest-green + brass tabletop crest.
 */

import { GAMES_CATALOG, AVATARS } from '../utils/constants.js';

const VALID_GAME_IDS = new Set(GAMES_CATALOG.map((g) => g.id));
const VALID_AVATAR_IDS = new Set(AVATARS.map((a) => a.id));

export function getBrandMarkSvg(size = 32) {
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" aria-hidden="true" class="brand-mark__icon">
      <rect width="64" height="64" rx="16" fill="#1E4D3B"/>
      <rect x="4" y="4" width="56" height="56" rx="12" stroke="#D99B26" stroke-opacity="0.45" stroke-width="1.5"/>
      <rect x="13" y="13" width="16" height="16" rx="4.5" fill="#FFFDF9"/>
      <rect x="35" y="13" width="16" height="16" rx="4.5" fill="#D99B26"/>
      <rect x="13" y="35" width="16" height="16" rx="4.5" fill="#C85A32"/>
      <circle cx="43" cy="43" r="8" fill="#FFFDF9"/>
      <circle cx="43" cy="43" r="3.5" fill="#1E4D3B"/>
    </svg>
  `;
}

export function getGameArtSvg(gameId, opts = {}) {
  const safeId = VALID_GAME_IDS.has(gameId) ? gameId : 'sudoku';
  const loading = opts && opts.eager ? 'eager' : 'lazy';
  const fetchPriority = opts && opts.eager ? ' fetchpriority="high"' : '';
  return `<img class="game-art-img" src="./assets/games/${safeId}.webp" alt="" aria-hidden="true" width="640" height="360" decoding="async" loading="${loading}"${fetchPriority} />`;
}

export function getAvatarSvg(avatarId, sizeClass = 'avatar--md', opts = {}) {
  const safeId = VALID_AVATAR_IDS.has(avatarId) ? avatarId : 'avatar-01';
  const loading = opts && opts.eager ? 'eager' : 'lazy';
  return `
    <span class="avatar ${sizeClass}" aria-hidden="true">
      <img class="avatar__img" src="./assets/avatars/${safeId}.webp" alt="" width="256" height="256" decoding="async" loading="${loading}" />
    </span>
  `;
}

export function getEmptyStateSvg() {
  return `<img class="spot-illustration spot-illustration--empty" src="./assets/illustrations/empty-table.webp" alt="" aria-hidden="true" width="240" height="160" decoding="async" loading="lazy" />`;
}

export function getTrophyIllustrationSvg() {
  return `<img class="spot-illustration spot-illustration--victory" src="./assets/illustrations/victory.webp" alt="" aria-hidden="true" width="128" height="128" decoding="async" loading="eager" />`;
}
