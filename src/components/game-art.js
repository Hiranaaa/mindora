/**
 * MINDORA v2 — 100% Unified 3D Tactile Studio Artwork & Mascot Registry
 * Serves 21 bespoke 3D Tactile game covers, 12 glossy mascot avatars,
 * hero diorama & spot illustrations, and the Playground Pop 4-tile brand mark.
 */

import { GAMES_CATALOG, AVATARS } from '../utils/constants.js';

const VALID_GAME_IDS = new Set(GAMES_CATALOG.map((g) => g.id));
const VALID_AVATAR_IDS = new Set(AVATARS.map((a) => a.id));

export function getBrandMarkSvg(size = 34) {
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 40 40" fill="none" aria-hidden="true" class="brand-mark__icon">
      <rect width="40" height="40" rx="12" fill="#2563EB"/>
      <rect x="8" y="8" width="10" height="10" rx="3" fill="#FFFFFF"/>
      <rect x="22" y="8" width="10" height="10" rx="3" fill="#FACC15"/>
      <rect x="8" y="22" width="10" height="10" rx="3" fill="#34D399"/>
      <circle cx="27" cy="27" r="5" fill="#FB7185"/>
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

export function getHeroDioramaSvg() {
  return `<img class="hero-diorama-img" src="./assets/illustrations/hero-diorama.webp" alt="" aria-hidden="true" width="640" height="380" decoding="async" loading="eager" fetchpriority="high" />`;
}

export function getEmptyStateSvg() {
  return `<img class="spot-illustration spot-illustration--empty" src="./assets/illustrations/empty-table.webp" alt="" aria-hidden="true" width="240" height="160" decoding="async" loading="lazy" />`;
}

export function getTrophyIllustrationSvg() {
  return `<img class="spot-illustration spot-illustration--victory" src="./assets/illustrations/victory.webp" alt="" aria-hidden="true" width="128" height="128" decoding="async" loading="eager" />`;
}
