import { CATEGORY_LABELS } from '../utils/constants.js';
import { escapeHtml, iconSvg } from '../utils/helpers.js';
import { getGameArtSvg } from './game-art.js';

export function renderGameCard(game, { ctaLabel = 'Play', eager = false, badgeOverride = null, subtitleStat = null } = {}) {
  const categoryLabel = CATEGORY_LABELS[game.category] || game.category;
  const modeLabel = badgeOverride || game.modeBadge;

  return `
    <article class="game-card" data-game-id="${escapeHtml(game.id)}">
      <div class="game-card__art">
        ${getGameArtSvg(game.id, { eager })}
        <span class="game-card__mode-pill">${escapeHtml(modeLabel)}</span>
      </div>
      <div class="game-card__body">
        <div class="game-card__meta-top">
          <span class="game-card__cat-wrap">
            <span class="category-dot category-dot--${escapeHtml(game.category)}" aria-hidden="true"></span>
            <span class="game-card__category game-card__category--${escapeHtml(game.category)}">${escapeHtml(categoryLabel)}</span>
          </span>
          <span class="game-card__diff">${escapeHtml(subtitleStat || game.difficulty)}</span>
        </div>
        <h3 class="game-card__title">
          <a href="${escapeHtml(game.route)}" class="game-card__link">${escapeHtml(game.title)}</a>
        </h3>
        <p class="game-card__desc">${escapeHtml(game.description)}</p>
        <div class="game-card__footer">
          <div class="game-card__footer-left">
            <span class="badge badge--navy tabular-nums">+${game.xpBase} XP</span>
            <span class="game-card__play-cue" aria-hidden="true">
              <span>${escapeHtml(ctaLabel)}</span>
              ${iconSvg('arrowRight', 14)}
            </span>
          </div>
          <button
            type="button"
            class="btn btn--ghost btn--icon game-card__rules-btn"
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
        <div class="skeleton" style="height:36px;width:100%;margin-top:12px;"></div>
      </div>
    </div>
  `;
}
