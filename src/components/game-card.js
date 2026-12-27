import { CATEGORY_LABELS } from '../utils/constants.js';
import { escapeHtml, iconSvg } from '../utils/helpers.js';
import { getGameArtSvg } from './game-art.js';

const SHORT_CATEGORY = {
  board: 'Board',
  card: 'Cards',
  logic: 'Logic',
  brain: 'Brain',
  multi: 'Arena'
};

export function renderGameCard(game, { eager = false, badgeOverride = null, subtitleStat = null } = {}) {
  const categoryLabel = SHORT_CATEGORY[game.category] || CATEGORY_LABELS[game.category] || game.category;
  const modeLabel = badgeOverride || game.modeBadge;
  const subLabel = subtitleStat ? `${categoryLabel} · ${subtitleStat}` : categoryLabel;

  return `
    <article class="game-card" data-game-id="${escapeHtml(game.id)}">
      <div class="game-card__art">
        ${getGameArtSvg(game.id, { eager })}
        <button
          type="button"
          class="game-card__rules-fab game-card__rules-btn"
          data-open-rules="${escapeHtml(game.id)}"
          aria-label="View rules for ${escapeHtml(game.title)}"
          title="How to play ${escapeHtml(game.title)}"
        >
          ${iconSvg('help', 15)}
        </button>
        <span class="game-card__mode-pill">${escapeHtml(modeLabel)}</span>
      </div>
      <div class="game-card__body">
        <h3 class="game-card__title">
          <a href="${escapeHtml(game.route)}" class="game-card__link">${escapeHtml(game.title)}</a>
        </h3>
        <div class="game-card__sub">
          <span class="game-card__cat-label">${escapeHtml(subLabel)}</span>
          <span class="game-card__xp">+${game.xpBase} XP</span>
        </div>
      </div>
    </article>
  `;
}

export function renderGameCardSkeleton() {
  return `
    <div class="game-card" aria-hidden="true">
      <div class="game-card__art skeleton" style="border-radius:0;"></div>
      <div class="game-card__body">
        <div class="skeleton" style="height:18px;width:72%;"></div>
        <div class="skeleton" style="height:14px;width:54%;margin-top:4px;"></div>
      </div>
    </div>
  `;
}
