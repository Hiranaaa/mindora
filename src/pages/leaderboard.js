import { getAvatarSvg } from '../components/game-art.js';
import { ensureGuestProfile } from '../services/guest.js';
import { MOCK_LEADERBOARD_PLAYERS } from '../services/mock-data.js';
import { getHistory, getStats } from '../services/storage.js';
import { GAMES_CATALOG } from '../utils/constants.js';
import { computeGuestLeaderboardXp } from '../utils/date-streak.js';
import { escapeHtml, formatNumber, iconSvg } from '../utils/helpers.js';

export function renderLeaderboardPage() {
  const state = {
    timeframe: 'global', // global | weekly | daily
    gameId: 'all'
  };

  const gameOptionsHtml = GAMES_CATALOG.map(
    (g) => `<option value="${escapeHtml(g.id)}">${escapeHtml(g.title)}</option>`
  ).join('');

  const html = `
    <section aria-labelledby="leaderboard-heading">
      <div class="section-header" style="margin-bottom:var(--space-6);flex-wrap:wrap;">
        <div class="section-header__copy">
          <h1 id="leaderboard-heading" class="section-h2" style="font-size:clamp(1.75rem,3vw,2.45rem);">Leaderboard</h1>
          <p class="section-subtitle">
            Compare your personal XP and win rate against MINDORA's Practice League challengers on this device.
          </p>
        </div>
        <span class="badge badge--navy">Local Practice League</span>
      </div>

      <div class="library-toolbar" style="flex-direction:row;flex-wrap:wrap;justify-content:space-between;align-items:center;">
        <div class="filter-pills" role="tablist" aria-label="Leaderboard timeframe">
          <button type="button" role="tab" id="lb-tab-global" class="filter-pill is-active" data-lb-tab="global" aria-selected="true" tabindex="0">Global</button>
          <button type="button" role="tab" id="lb-tab-weekly" class="filter-pill" data-lb-tab="weekly" aria-selected="false" tabindex="-1">Weekly</button>
          <button type="button" role="tab" id="lb-tab-daily" class="filter-pill" data-lb-tab="daily" aria-selected="false" tabindex="-1">Daily</button>
        </div>

        <div style="min-width:220px;">
          <label for="lb-game-filter" class="sr-only">Filter by game</label>
          <select id="lb-game-filter" class="select-control">
            <option value="all">Game: All Games</option>
            ${gameOptionsHtml}
          </select>
        </div>
      </div>

      <div id="leaderboard-content" role="tabpanel" aria-labelledby="lb-tab-global"></div>
    </section>
  `;

  return {
    html,
    onMount(container) {
      const contentEl = container.querySelector('#leaderboard-content');
      const tabBtns = [...container.querySelectorAll('[role="tab"]')];
      const gameSelect = container.querySelector('#lb-game-filter');

      const buildStandings = () => {
        const profile = ensureGuestProfile();
        const stats = getStats();
        const history = getHistory();
        const xpField = state.timeframe === 'daily'
          ? 'dailyXp'
          : state.timeframe === 'weekly'
            ? 'weeklyXp'
            : 'globalXp';

        const guestWinRate = stats.totalGames > 0
          ? Number(((stats.wins / stats.totalGames) * 100).toFixed(1))
          : 0;

        const guestXp = computeGuestLeaderboardXp({
          history,
          totalXp: profile.totalXp || 0,
          timeframe: state.timeframe,
          gameId: state.gameId
        });

        const pool = MOCK_LEADERBOARD_PLAYERS
          .filter((p) => state.gameId === 'all' || p.favoriteGame === state.gameId || p[xpField] > 200)
          .map((p) => ({
            id: p.id,
            username: p.username,
            avatarId: p.avatarId,
            level: p.level,
            xp: state.gameId === 'all' ? p[xpField] : Math.round(p[xpField] * (p.favoriteGame === state.gameId ? 0.65 : 0.3)),
            winRate: p.winRate,
            isGuest: false
          }));

        const guestRow = {
          id: profile.id,
          username: `${profile.username} (You)`,
          avatarId: profile.avatarId,
          level: profile.level || 1,
          xp: guestXp,
          winRate: guestWinRate,
          isGuest: true
        };

        const combined = [...pool, guestRow].sort((a, b) => b.xp - a.xp);
        const guestRank = combined.findIndex((item) => item.isGuest) + 1;
        const top3 = combined.slice(0, 3);
        const rest = combined.slice(3);

        if (!contentEl) return;

        const podiumOrder = [top3[1], top3[0], top3[2]].filter(Boolean);
        const podiumHtml = podiumOrder.map((p) => {
          const rank = combined.indexOf(p) + 1;
          const variant = rank === 1 ? 'podium-card--first' : rank === 2 ? 'podium-card--second' : 'podium-card--third';
          const badgeClass = rank === 1 ? 'badge--yellow' : rank === 2 ? 'badge--navy' : 'badge--board';
          return `
            <article class="podium-card ${variant}">
              <span class="badge ${badgeClass} tabular-nums">
                ${rank === 1 ? iconSvg('crown', 14) : ''}
                <span>#${rank}</span>
              </span>
              ${getAvatarSvg(p.avatarId, 'avatar--lg')}
              <div>
                <h2 class="card-h3">${escapeHtml(p.username)}</h2>
                <p class="tabular-nums" style="font-size:0.85rem;color:var(--ink-secondary);margin-top:2px;">
                  Lv.${p.level} &middot; ${p.winRate}% Win
                </p>
              </div>
              <strong class="tabular-nums" style="font-family:var(--font-display);font-size:1.25rem;color:var(--brand-primary);">
                ${formatNumber(p.xp)} XP
              </strong>
            </article>
          `;
        }).join('');

        const rowsHtml = rest.map((p) => {
          const rank = combined.indexOf(p) + 1;
          return `
            <div class="leaderboard-row ${p.isGuest ? 'leaderboard-row--guest' : ''}" style="margin-bottom:0;">
              <strong class="tabular-nums">#${rank}</strong>
              <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                ${getAvatarSvg(p.avatarId, 'avatar--sm')}
                <strong style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(p.username)}</strong>
              </div>
              <span class="leaderboard-row__hide-sm tabular-nums" style="color:var(--ink-secondary);">Lv.${p.level}</span>
              <span class="leaderboard-row__hide-sm tabular-nums" style="color:var(--ink-secondary);">${p.winRate}% Win</span>
              <strong class="tabular-nums" style="text-align:right;font-family:var(--font-display);">${formatNumber(p.xp)} XP</strong>
            </div>
          `;
        }).join('');

        contentEl.innerHTML = `
          <div class="podium-grid">${podiumHtml}</div>

          <div class="leaderboard-row leaderboard-row--guest" aria-label="Your current rank">
            <strong class="tabular-nums">#${guestRank}</strong>
            <div style="display:flex;align-items:center;gap:10px;min-width:0;">
              ${getAvatarSvg(guestRow.avatarId, 'avatar--sm')}
              <strong>${escapeHtml(guestRow.username)}</strong>
            </div>
            <span class="leaderboard-row__hide-sm tabular-nums">Lv.${guestRow.level}</span>
            <span class="leaderboard-row__hide-sm tabular-nums">${guestRow.winRate}% Win</span>
            <strong class="tabular-nums" style="text-align:right;font-family:var(--font-display);">${formatNumber(guestRow.xp)} XP</strong>
          </div>

          <div class="leaderboard-list">
            ${rowsHtml}
          </div>
        `;
      };

      const activateTab = (btn) => {
        state.timeframe = btn.getAttribute('data-lb-tab') || 'global';
        tabBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-selected', active ? 'true' : 'false');
          b.setAttribute('tabindex', active ? '0' : '-1');
        });
        if (contentEl && btn.id) {
          contentEl.setAttribute('aria-labelledby', btn.id);
        }
        buildStandings();
      };

      tabBtns.forEach((btn, idx) => {
        btn.addEventListener('click', () => activateTab(btn));
        btn.addEventListener('keydown', (e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
            e.preventDefault();
            const nextIdx = e.key === 'ArrowRight'
              ? (idx + 1) % tabBtns.length
              : (idx - 1 + tabBtns.length) % tabBtns.length;
            tabBtns[nextIdx].focus();
            activateTab(tabBtns[nextIdx]);
          }
        });
      });

      gameSelect?.addEventListener('change', (e) => {
        state.gameId = e.target.value;
        buildStandings();
      });

      buildStandings();
    }
  };
}
