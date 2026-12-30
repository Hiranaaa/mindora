import { getEmptyStateSvg } from '../components/game-art.js';
import { renderGameCard, renderGameCardSkeleton } from '../components/game-card.js';
import { showToast } from '../components/toast.js';
import { getFavorites } from '../services/favorites.js';
import { getLanguage, getLocalizedGame, t } from '../services/i18n.js';
import { CATEGORIES, GAMES_CATALOG } from '../utils/constants.js';
import { attachPullToRefresh } from '../utils/gestures.js';
import { escapeHtml, iconSvg } from '../utils/helpers.js';
import { navigateTo } from '../utils/router.js';
import { scoreSearchMatch } from '../utils/search.js';

export function renderGamesPage({ queryParams } = {}) {
  const isId = getLanguage() === 'id';
  const initialCategory = queryParams?.get('category') || 'all';
  const validCat = initialCategory === 'favorites' || CATEGORIES.some((c) => c.id === initialCategory);
  const state = {
    search: queryParams?.get('q') || '',
    category: validCat ? initialCategory : 'all',
    difficulty: 'all',
    mode: 'all'
  };

  const countByCategory = (catId) => {
    if (catId === 'all') return GAMES_CATALOG.length;
    if (catId === 'favorites') return getFavorites().length;
    return GAMES_CATALOG.filter((g) => g.category === catId).length;
  };

  const pillsHtml = [
    ...CATEGORIES,
    { id: 'favorites', label: t('ui.savedFavorite') }
  ].map((cat) => {
    const active = state.category === cat.id;
    return `
      <button
        type="button"
        class="filter-pill ${active ? 'is-active' : ''}"
        data-category-pill="${escapeHtml(cat.id)}"
        aria-pressed="${active ? 'true' : 'false'}"
      >
        ${cat.id === 'favorites'
          ? iconSvg('bookmarkFilled', 13)
          : `<span class="category-dot category-dot--${escapeHtml(cat.id)}" aria-hidden="true"></span>`}
        <span>${escapeHtml(cat.label)}</span>
        <span class="filter-pill__count">(${countByCategory(cat.id)})</span>
      </button>
    `;
  }).join('');

  const html = `
    <div id="games-pull-indicator" class="pull-refresh-banner" aria-live="polite" data-pull-state="idle">
      ${iconSvg('refresh', 16)}
      <span data-pull-label>${escapeHtml(t('ui.pullToRefresh'))}</span>
    </div>

    <section aria-labelledby="library-heading">
      <div class="section-header" style="margin-bottom:var(--space-6);">
        <div class="section-header__copy">
          <h1 id="library-heading" class="section-h2 reveal-blur-focus" style="font-size:clamp(1.75rem,3vw,2.45rem);">
            <span class="text-highlight">${escapeHtml(t('games.title'))}</span>
          </h1>
          <p class="section-subtitle">
            ${escapeHtml(t('games.subtitle'))}
          </p>
        </div>
        <div class="section-header__meta" style="display:flex;align-items:center;gap:8px;">
          <span class="badge badge--navy tabular-nums" id="library-count-badge">${escapeHtml(t('games.titles', { count: GAMES_CATALOG.length }))}</span>
          <button
            type="button"
            id="games-refresh-btn"
            class="btn btn--ghost btn--icon btn--sm"
            aria-label="${escapeHtml(t('ui.refreshBtn'))}"
            title="${escapeHtml(t('ui.refreshBtn'))}"
          >
            ${iconSvg('refresh', 16)}
          </button>
        </div>
      </div>

      <div class="library-toolbar">
        <div class="library-toolbar__top">
          <div class="search-box">
            <span class="search-box__icon">${iconSvg('search', 18)}</span>
            <label for="library-search" class="sr-only">${escapeHtml(t('games.searchPlaceholder'))}</label>
            <input
              id="library-search"
              type="search"
              class="input-control"
              placeholder="${escapeHtml(t('games.searchPlaceholder'))}"
              value="${escapeHtml(state.search)}"
            />
          </div>

          <div class="field-group">
            <label for="filter-difficulty" class="sr-only">Filter by difficulty</label>
            <select id="filter-difficulty" class="select-control">
              <option value="all">${escapeHtml(t('games.allDifficulties'))}</option>
              <option value="Easy">${escapeHtml(t('level.tier.easy'))}</option>
              <option value="Medium">${escapeHtml(t('level.tier.medium'))}</option>
              <option value="Hard">${escapeHtml(t('level.tier.hard'))}</option>
            </select>
          </div>

          <div class="field-group">
            <label for="filter-mode" class="sr-only">Filter by mode</label>
            <select id="filter-mode" class="select-control">
              <option value="all">${escapeHtml(t('games.allModes'))}</option>
              <option value="Solo">Solo</option>
              <option value="Multiplayer">Versus / Arena</option>
            </select>
          </div>

          <button type="button" id="library-surprise-btn" class="btn btn--secondary btn--shimmer">
            ${iconSvg('shuffle', 16)}
            <span>${escapeHtml(t('home.surpriseMe'))}</span>
          </button>
        </div>

        <div class="filter-pills filter-pills--scroll snap-rail" role="group" aria-label="Game categories">
          ${pillsHtml}
        </div>
      </div>

      <div id="library-results-container"></div>
    </section>
  `;

  return {
    html,
    onMount(container) {
      const resultsEl = container.querySelector('#library-results-container');
      const countBadge = container.querySelector('#library-count-badge');
      const searchInput = container.querySelector('#library-search');
      const diffSelect = container.querySelector('#filter-difficulty');
      const modeSelect = container.querySelector('#filter-mode');
      const surpriseBtn = container.querySelector('#library-surprise-btn');
      const pillBtns = container.querySelectorAll('[data-category-pill]');

      const getFiltered = () => {
        const q = state.search.trim().toLowerCase();
        const favIds = state.category === 'favorites' ? new Set(getFavorites()) : null;

        const base = GAMES_CATALOG.filter((raw) => {
          if (state.category === 'favorites') {
            if (!favIds.has(raw.id)) return false;
          } else if (state.category !== 'all' && raw.category !== state.category) {
            return false;
          }
          if (state.difficulty !== 'all' && raw.difficulty !== state.difficulty) return false;
          if (state.mode !== 'all' && !raw.modes.includes(state.mode)) return false;
          return true;
        });

        if (!q) return base;

        return base
          .map((raw) => {
            const loc = getLocalizedGame(raw);
            const titleScore = scoreSearchMatch(q, raw.title) * 2;
            const metaScore = scoreSearchMatch(q, `${raw.category} ${raw.modeBadge}`);
            const descMatch = loc.description.toLowerCase().includes(q) ? 90 : 0;
            return { game: raw, score: Math.max(titleScore, metaScore, descMatch) };
          })
          .filter((item) => item.score > 0)
          .sort((a, b) => b.score - a.score)
          .map((item) => item.game);
      };

      const renderFiltered = () => {
        const filtered = getFiltered();

        if (countBadge) {
          countBadge.textContent = t('games.titles', { count: filtered.length });
        }

        const favPillCount = container.querySelector('[data-category-pill="favorites"] .filter-pill__count');
        if (favPillCount) {
          favPillCount.textContent = `(${getFavorites().length})`;
        }

        if (!resultsEl) return;

        if (filtered.length === 0) {
          resultsEl.innerHTML = `
            <div class="empty-state">
              ${getEmptyStateSvg()}
              <h2 class="card-h3">${escapeHtml(t('games.noMatches'))}</h2>
              <p class="empty-state__desc">
                ${escapeHtml(isId
                  ? 'Coba hapus salah satu filter atau cari nama game seperti "sudoku", "chess", atau "uno".'
                  : 'Clear one of your active filters or search by mechanic such as "sudoku", "chess", or "card".')}
              </p>
              <button type="button" class="btn btn--primary" id="library-reset-filters">
                ${iconSvg('refresh', 16)}
                <span>${escapeHtml(t('games.resetFilters'))}</span>
              </button>
            </div>
          `;
          resultsEl.querySelector('#library-reset-filters')?.addEventListener('click', () => {
            state.search = '';
            state.category = 'all';
            state.difficulty = 'all';
            state.mode = 'all';
            if (searchInput) searchInput.value = '';
            if (diffSelect) diffSelect.value = 'all';
            if (modeSelect) modeSelect.value = 'all';
            pillBtns.forEach((p) => {
              const isAll = p.getAttribute('data-category-pill') === 'all';
              p.classList.toggle('is-active', isAll);
              p.setAttribute('aria-pressed', isAll ? 'true' : 'false');
            });
            renderFiltered();
          });
          return;
        }

        resultsEl.innerHTML = `<div class="grid-games animate-fade-up">${filtered.map((g, idx) => renderGameCard(g, { eager: idx < 4 })).join('')}</div>`;
      };

      surpriseBtn?.addEventListener('click', () => {
        const pool = getFiltered();
        const source = pool.length > 0 ? pool : GAMES_CATALOG;
        const pick = source[Math.floor(Math.random() * source.length)];
        if (pick) navigateTo(pick.route.replace(/^#/, ''));
      });

      searchInput?.addEventListener('input', (e) => {
        state.search = e.target.value;
        renderFiltered();
      });

      diffSelect?.addEventListener('change', (e) => {
        state.difficulty = e.target.value;
        renderFiltered();
      });

      modeSelect?.addEventListener('change', (e) => {
        state.mode = e.target.value;
        renderFiltered();
      });

      pillBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          state.category = btn.getAttribute('data-category-pill') || 'all';
          pillBtns.forEach((p) => {
            const active = p === btn;
            p.classList.toggle('is-active', active);
            p.setAttribute('aria-pressed', active ? 'true' : 'false');
          });
          renderFiltered();
        });
      });

      const onFavSync = () => renderFiltered();
      window.addEventListener('mindora:favorites-changed', onFavSync);

      const pullCleanup = attachPullToRefresh(container, {
        indicatorEl: container.querySelector('#games-pull-indicator'),
        triggerBtn: container.querySelector('#games-refresh-btn'),
        onRefresh: () => new Promise((resolve) => {
          if (resultsEl) {
            resultsEl.innerHTML = `<div class="grid-games">${Array.from({ length: 4 }, renderGameCardSkeleton).join('')}</div>`;
          }
          window.setTimeout(() => {
            renderFiltered();
            showToast({ message: isId ? 'Katalog diperbarui.' : 'Library refreshed.', type: 'info', duration: 1600 });
            resolve();
          }, 260);
        })
      });

      renderFiltered();

      return () => {
        pullCleanup?.();
        window.removeEventListener('mindora:favorites-changed', onFavSync);
      };
    }
  };
}
