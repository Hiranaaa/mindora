import { CATEGORY_LABELS } from '../utils/constants.js';
import { escapeHtml, iconSvg } from '../utils/helpers.js';
import { getGameArtSvg } from './game-art.js';

export function renderGameCard(game, { ctaLabel = 'Play' } = {}) {
  const categoryLabel = CATEGORY_LABELS[game.category] || game.category;
  return `
    <article class="game-card" data-game-id="${escapeHtml(game.id)}">
      <a href="${escapeHtml(game.route)}" class="game-card__art" aria-label="Launch ${escapeHtml(game.title)}">
        ${getGameArtSvg(game.id)}
      </a>
      <div class="game-card__body">
        <div class="game-card__meta-top">
          <span class="game-card__category game-card__category--${escapeHtml(game.category)}">${escapeHtml(categoryLabel)}</span>
          <span class="badge badge--neutral badge--tech">${escapeHtml(game.modeBadge)}</span>
        </div>
        <h3 class="game-card__title">${escapeHtml(game.title)}</h3>
        <p class="game-card__desc">${escapeHtml(game.description)}</p>
        <div class="game-card__tags">
          <span class="badge badge--neutral">${escapeHtml(game.difficulty)}</span>
          <span class="badge badge--navy tabular-nums">+${game.xpBase} XP</span>
        </div>
        <div class="game-card__actions">
          <a href="${escapeHtml(game.route)}" class="btn btn--primary btn--sm game-card__play">
            ${iconSvg('play', 14)}
            <span>${escapeHtml(ctaLabel)}</span>
          </a>
          <button
            type="button"
            class="btn btn--ghost btn--icon"
            data-open-rules="${escapeHtml(game.id)}"
            aria-label="View rules for ${escapeHtml(game.title)}"
            title="Game rules"
          >
            ${iconSvg('help', 18)}
          </button>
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
        <div class="skeleton" style="height:14px;width:45%;"></div>
        <div class="skeleton" style="height:20px;width:75%;margin-top:4px;"></div>
        <div class="skeleton" style="height:14px;width:95%;"></div>
        <div class="skeleton" style="height:40px;width:100%;margin-top:12px;"></div>
      </div>
    </div>
  `;
}
