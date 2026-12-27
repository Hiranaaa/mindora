import { getEmptyStateSvg } from '../components/game-art.js';
import { renderGameCard } from '../components/game-card.js';
import { t } from '../services/i18n.js';
import { CATEGORIES, GAMES_CATALOG } from '../utils/constants.js';
import { escapeHtml, iconSvg } from '../utils/helpers.js';
import { navigateTo } from '../utils/router.js';

export function renderGamesPage({ queryParams } = {}) {
  const initialCategory = queryParams?.get('category') || 'all';
  const state = {
    search: queryParams?.get('q') || '',
    category: CATEGORIES.some((c) => c.id === initialCategory) ? initialCategory : 'all',
    difficulty: 'all',
    mode: 'all'
  };

  const countByCategory = (catId) => {
    if (catId === 'all') return GAMES_CATALOG.length;
    return GAMES_CATALOG.filter((g) => g.category === catId).length;
  };

  const pillsHtml = CATEGORIES.map((cat) => {
    const active = state.category === cat.id;
    return `
      <button
        type="button"
        class="filter-pill ${active ? 'is-active' : ''}"
        data-category-pill="${escapeHtml(cat.id)}"
        aria-pressed="${active ? 'true' : 'false'}"
      >
        <span class="category-dot category-dot--${escapeHtml(cat.id)}" aria-hidden="true"></span>
        <span>${escapeHtml(cat.label)}</span>
        <span class="filter-pill__count">(${countByCategory(cat.id)})</span>
      </button>
    `;
  }).join('');

  const html = `
    <section aria-labelledby="library-heading">
      <div class="section-header" style="margin-bottom:var(--space-6);">
        <div class="section-header__copy">
          <h1 id="library-heading" class="section-h2" style="font-size:clamp(1.75rem,3vw,2.45rem);">${escapeHtml(t('games.title'))}</h1>
          <p class="section-subtitle">
            ${escapeHtml(t('games.subtitle'))}
          </p>
        </div>
        <span class="badge badge--navy tabular-nums" id="library-count-badge">${escapeHtml(t('games.titles', { count: GAMES_CATALOG.length }))}</span>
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

          <button type="button" id="library-surprise-btn" class="btn btn--secondary">
            ${iconSvg('shuffle', 16)}
            <span>${escapeHtml(t('home.surpriseMe'))}</span>
          </button>
        </div>

        <div class="filter-pills filter-pills--scroll" role="group" aria-label="Game categories">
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
        return GAMES_CATALOG.filter((game) => {
          if (state.category !== 'all' && game.category !== state.category) return false;
          if (state.difficulty !== 'all' && game.difficulty !== state.difficulty) return false;
          if (state.mode !== 'all' && !game.modes.includes(state.mode)) return false;
          if (q) {
            const hay = `${game.title} ${game.description} ${game.category} ${game.modeBadge}`.toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });
      };

      const renderFiltered = () => {
        const filtered = getFiltered();

        if (countBadge) {
          countBadge.textContent = `${filtered.length} ${filtered.length === 1 ? 'Title' : 'Titles'}`;
        }

        if (!resultsEl) return;

        if (filtered.length === 0) {
          resultsEl.innerHTML = `
            <div class="empty-state">
              ${getEmptyStateSvg()}
              <h2 class="card-h3">No games match "${escapeHtml(state.search || state.difficulty)}"</h2>
              <p class="empty-state__desc">
                Clear one of your active filters or search by mechanic such as "sudoku", "chess", or "card".
              </p>
              <button type="button" class="btn btn--primary" id="library-reset-filters">
                ${iconSvg('refresh', 16)}
                <span>Reset All Filters</span>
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

      renderFiltered();
    }
  };
}
