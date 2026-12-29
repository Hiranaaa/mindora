import { getLanguage, t } from '../services/i18n.js';
import { isFavorite } from '../services/favorites.js';
import { getGameLevelState, isLeveledGame } from '../services/levels.js';
import { CATEGORY_LABELS } from '../utils/constants.js';
import { escapeHtml, iconSvg } from '../utils/helpers.js';
import { getGameArtSvg } from './game-art.js';

const SHORT_CATEGORY_EN = {
  board: 'Board',
  card: 'Cards',
  logic: 'Logic',
  brain: 'Brain',
  multi: 'Arena'
};

const SHORT_CATEGORY_ID = {
  board: 'Papan',
  card: 'Kartu',
  logic: 'Logika',
  brain: 'Otak',
  multi: 'Arena'
};

export function renderGameCard(game, { eager = false, badgeOverride = null, subtitleStat = null } = {}) {
  const isId = getLanguage() === 'id';
  const map = isId ? SHORT_CATEGORY_ID : SHORT_CATEGORY_EN;
  const categoryLabel = map[game.category] || CATEGORY_LABELS[game.category] || game.category;
  const modeLabel = badgeOverride || game.modeBadge;
  const lvTag = isLeveledGame(game.id) && getGameLevelState(game.id).unlockedLevel > 1
    ? `Lv.${getGameLevelState(game.id).unlockedLevel}`
    : '';
  const extra = subtitleStat || lvTag;
  const subLabel = extra ? `${categoryLabel} · ${extra}` : categoryLabel;
  const fav = isFavorite(game.id);

  return `
    <article class="game-card" data-game-id="${escapeHtml(game.id)}">
      <div class="game-card__art">
        ${getGameArtSvg(game.id, { eager })}
        <button
          type="button"
          class="game-card__rules-fab game-card__rules-btn"
          data-open-rules="${escapeHtml(game.id)}"
          aria-label="${escapeHtml(t('play.rules'))}: ${escapeHtml(game.title)}"
          title="${escapeHtml(t('ui.quickView'))}: ${escapeHtml(game.title)}"
        >
          ${iconSvg('help', 15)}
        </button>
        <button
          type="button"
          class="game-card__fav-btn ${fav ? 'is-saved' : ''}"
          data-toggle-fav="${escapeHtml(game.id)}"
          aria-pressed="${fav ? 'true' : 'false'}"
          aria-label="${escapeHtml(t('ui.saveFavorite'))}: ${escapeHtml(game.title)}"
          title="${escapeHtml(fav ? t('ui.savedFavorite') : t('ui.saveFavorite'))}"
        >
          ${iconSvg(fav ? 'bookmarkFilled' : 'bookmark', 14)}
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
    <div class="game-card game-card--skeleton" aria-hidden="true">
      <div class="game-card__art skeleton" style="border-radius:0;"></div>
      <div class="game-card__body">
        <div class="skeleton" style="height:18px;width:72%;"></div>
        <div class="skeleton" style="height:14px;width:54%;margin-top:4px;"></div>
      </div>
    </div>
  `;
}
