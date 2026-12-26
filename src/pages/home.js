import { getAvatarSvg } from '../components/game-art.js';
import { renderGameCard } from '../components/game-card.js';
import { ensureGuestProfile, getLevelProgress } from '../services/guest.js';
import { DAILY_CHALLENGE_DATA, getDailyMiniPuzzle } from '../services/mock-data.js';
import { getAchievements, getDailyState, getHistory, getStats } from '../services/storage.js';
import { ACHIEVEMENTS_LIST, GAMES_CATALOG, getGameById } from '../utils/constants.js';
import { getActiveStreak, getCurrentWeekStreakDays } from '../utils/date-streak.js';
import { escapeHtml, formatNumber, iconSvg } from '../utils/helpers.js';
import { navigateTo } from '../utils/router.js';

const QUICK_CATEGORIES = [
  { id: 'board', label: 'Board Classics' },
  { id: 'card', label: 'Card Tables' },
  { id: 'logic', label: 'Logic Puzzles' },
  { id: 'brain', label: 'Brain Drills' },
  { id: 'multi', label: 'Tabletop Arena' }
];

export function renderHomePage() {
  const profile = ensureGuestProfile();
  const levelInfo = getLevelProgress(profile);
  const stats = getStats();
  const daily = getDailyState();
  const history = getHistory();
  const achievements = getAchievements();

  const recentGames = [];
  const seenRecent = new Set();
  for (const item of history) {
    if (!item?.gameId || seenRecent.has(item.gameId)) continue;
    const found = getGameById(item.gameId);
    if (found) {
      seenRecent.add(item.gameId);
      recentGames.push(found);
      if (recentGames.length >= 4) break;
    }
  }

  const clubFavorites = ['chess', 'sudoku', 'uno-2v2', 'ludo'].map(getGameById).filter(Boolean);
  const brainDrills = ['math-challenge', 'memory-match', 'reaction-test', 'attention-challenge']
    .map(getGameById)
    .filter(Boolean);
  const tabletopVersus = ['quiz-battle', 'typing-race', 'checkers', 'connect-four']
    .map(getGameById)
    .filter(Boolean);

  const winRate = stats.totalGames > 0
    ? ((stats.wins / stats.totalGames) * 100).toFixed(1)
    : '0.0';

  const latestAchObj = achievements.length
    ? ACHIEVEMENTS_LIST.find((a) => a.id === achievements[0].id)
    : null;

  const activeStreak = getActiveStreak(stats);
  const weekDays = getCurrentWeekStreakDays(stats.playedDates);
  const miniPuzzle = getDailyMiniPuzzle();

  const miniCellsHtml = miniPuzzle.cells.map((val) => {
    if (val === null) {
      return '<div class="mini-sudoku-cell mini-sudoku-cell--target" id="hero-mini-target">?</div>';
    }
    return `<div class="mini-sudoku-cell">${val}</div>`;
  }).join('');

  const miniOptionsHtml = miniPuzzle.options.map((opt) => `
    <button type="button" class="btn btn--secondary btn--sm tabular-nums" data-mini-choice="${opt}">
      ${opt}
    </button>
  `).join('');

  const quickChipsHtml = QUICK_CATEGORIES.map((cat) => `
    <a href="#/games?category=${escapeHtml(cat.id)}" class="quick-chip">
      <span class="category-dot category-dot--${escapeHtml(cat.id)}" aria-hidden="true"></span>
      <span>${escapeHtml(cat.label)}</span>
    </a>
  `).join('');

  const jumpBackSection = recentGames.length > 0 ? `
    <section class="section-block--compact" aria-labelledby="recent-heading">
      <div class="section-header">
        <div class="section-header__copy">
          <h2 id="recent-heading">Jump Back In</h2>
          <p class="section-subtitle">Pick up right where you left off on this device.</p>
        </div>
        <a href="#/profile" class="btn btn--ghost btn--sm">
          <span>Match Log</span>
          ${iconSvg('arrowRight', 15)}
        </a>
      </div>
      <div class="curated-row">
        ${recentGames.map((g, idx) => renderGameCard(g, { eager: idx < 2 })).join('')}
      </div>
    </section>
  ` : '';

  const html = `
    <section class="hero-grid" aria-labelledby="hero-heading">
      <div class="hero-copy">
        <span class="hero-kicker">Tabletop &amp; Brain Club &middot; Instant Play</span>
        <h1 id="hero-heading">Pull up a chair.<br>Play something sharp.</h1>
        <p class="hero-copy__lead">
          21 wooden board classics, card tables, logic puzzles, and quick brain drills — ready in one click with zero sign-up, zero ads, and your progress kept privately on this device.
        </p>
        <div class="hero-copy__actions">
          <a href="#/games" class="btn btn--primary btn--lg">
            ${iconSvg('play', 17)}
            <span>Browse All 21 Games</span>
          </a>
          <button type="button" id="home-surprise-btn" class="btn btn--secondary btn--lg">
            ${iconSvg('shuffle', 17)}
            <span>Surprise Me</span>
          </button>
        </div>
        <div class="hero-quick-chips" aria-label="Quick category shortcuts">
          ${quickChipsHtml}
        </div>
      </div>

      <aside class="hero-showcase" aria-label="Today's Quick Puzzle">
        <div class="hero-showcase__top">
          <span class="badge badge--purple">Today’s Quick Puzzle</span>
          <span class="badge ${daily.completedToday ? 'badge--success' : 'badge--yellow'} tabular-nums">
            ${daily.completedToday ? 'Daily Complete' : `+${DAILY_CHALLENGE_DATA.bonusXp} XP Daily`}
          </span>
        </div>
        <div>
          <h2 class="card-h3">${escapeHtml(DAILY_CHALLENGE_DATA.title)}</h2>
          <p style="font-size:0.875rem;color:var(--ink-secondary);margin-top:4px;">
            ${escapeHtml(miniPuzzle.prompt)}
          </p>
        </div>

        <div class="mini-sudoku-preview" aria-label="Interactive 3 by 3 Sudoku block">
          ${miniCellsHtml}
        </div>

        <div class="mini-options-row" id="hero-mini-options">
          ${miniOptionsHtml}
        </div>
        <p id="hero-mini-feedback" style="font-size:0.8125rem;font-weight:700;color:var(--ink-secondary);min-height:20px;" aria-live="polite">
          Tap a digit to complete today’s warm-up block.
        </p>

        <a href="#/daily-challenge" class="btn btn--primary btn--full">
          <span>Open Daily Challenge</span>
          ${iconSvg('arrowRight', 16)}
        </a>
      </aside>
    </section>

    ${jumpBackSection}

    <section class="section-block--compact" aria-labelledby="favorites-heading">
      <div class="section-header">
        <div class="section-header__copy">
          <h2 id="favorites-heading">Club Favorites</h2>
          <p class="section-subtitle">Our four signature tables — click any card to sit down and play.</p>
        </div>
        <a href="#/games" class="btn btn--ghost btn--sm">
          <span>All 21 Games</span>
          ${iconSvg('arrowRight', 15)}
        </a>
      </div>
      <div class="curated-row">
        ${clubFavorites.map((g, idx) => renderGameCard(g, { eager: recentGames.length === 0 && idx < 2 })).join('')}
      </div>
    </section>

    <section class="section-block--compact" aria-labelledby="brain-picks-heading">
      <div class="section-header">
        <div class="section-header__copy">
          <h2 id="brain-picks-heading">Quick Brain Drills</h2>
          <p class="section-subtitle">Short two-minute sessions for arithmetic, memory, focus, and reflexes.</p>
        </div>
        <a href="#/brain-training" class="btn btn--ghost btn--sm">
          <span>Brain Hub</span>
          ${iconSvg('arrowRight', 15)}
        </a>
      </div>
      <div class="curated-row">
        ${brainDrills.map((g) => renderGameCard(g, { ctaLabel: 'Train' })).join('')}
      </div>
    </section>

    <section class="section-block--compact" aria-labelledby="multi-picks-heading">
      <div class="section-header">
        <div class="section-header__copy">
          <h2 id="multi-picks-heading">Tabletop &amp; Versus</h2>
          <p class="section-subtitle">Challenge smart bots solo or share the board in Local 2P Pass-and-Play.</p>
        </div>
        <a href="#/multiplayer" class="btn btn--ghost btn--sm">
          <span>Open Arena</span>
          ${iconSvg('arrowRight', 15)}
        </a>
      </div>
      <div class="curated-row">
        ${tabletopVersus.map((g) => renderGameCard(g)).join('')}
      </div>
    </section>

    <section class="section-block--compact" aria-label="Club Membership Card">
      <div class="club-card">
        <div class="club-card__left">
          <div class="club-card__identity">
            ${getAvatarSvg(profile.avatarId, 'avatar--lg')}
            <div style="min-width:0;">
              <span class="eyebrow">Your Club Card</span>
              <h2 class="card-h3" style="margin-top:2px;">${escapeHtml(profile.username)} &middot; Level ${levelInfo.level}</h2>
              <p style="font-size:0.85rem;color:var(--ink-secondary);margin-top:3px;">
                Latest badge: <strong>${escapeHtml(latestAchObj ? latestAchObj.title : 'Complete any game to unlock')}</strong>
              </p>
            </div>
          </div>

          <div class="xp-bar">
            <div class="xp-bar__meta">
              <span>Level ${levelInfo.level} Progress</span>
              <span>${levelInfo.current} / ${levelInfo.needed} XP</span>
            </div>
            <div class="xp-bar__track"><div class="xp-bar__fill" style="width:${levelInfo.pct}%;"></div></div>
          </div>

          <div class="club-card__metrics">
            <div class="snapshot-stat">
              <span class="snapshot-stat__label">Games Played</span>
              <span class="snapshot-stat__value">${formatNumber(stats.totalGames)}</span>
            </div>
            <div class="snapshot-stat">
              <span class="snapshot-stat__label">Win Rate</span>
              <span class="snapshot-stat__value">${winRate}%</span>
            </div>
            <div class="snapshot-stat">
              <span class="snapshot-stat__label">Best Streak</span>
              <span class="snapshot-stat__value">${stats.bestStreak || 0}d</span>
            </div>
          </div>
        </div>

        <div class="club-card__right">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
            <div>
              <span class="eyebrow">Play Streak</span>
              <h3 class="card-h3 tabular-nums" style="margin-top:2px;">${activeStreak} Day${activeStreak === 1 ? '' : 's'} Active</h3>
            </div>
            <a href="#/profile" class="btn btn--secondary btn--sm">Customize Profile</a>
          </div>

          <div class="streak-week" aria-label="This week's play calendar">
            ${weekDays.map((day) => `
              <div class="streak-day ${day.done ? 'is-done' : ''} ${day.isToday ? 'is-today' : ''}" title="${escapeHtml(day.dateKey)}">
                <span>${day.label}</span>
                <span class="streak-day__dot">${day.done ? iconSvg('check', 13) : ''}</span>
              </div>
            `).join('')}
          </div>

          <p style="font-size:0.84rem;color:var(--ink-secondary);">
            ${activeStreak > 0
              ? 'Finish any game each day to keep your tabletop streak burning.'
              : 'Play any game today to start your calendar streak.'}
          </p>
        </div>
      </div>
    </section>
  `;

  return {
    html,
    onMount(container) {
      // Surprise Me random game launcher
      container.querySelector('#home-surprise-btn')?.addEventListener('click', () => {
        const pick = GAMES_CATALOG[Math.floor(Math.random() * GAMES_CATALOG.length)];
        if (pick) navigateTo(pick.route.replace(/^#/, ''));
      });

      // Interactive daily rotating 3x3 Sudoku teaser
      const targetCell = container.querySelector('#hero-mini-target');
      const feedback = container.querySelector('#hero-mini-feedback');
      container.querySelectorAll('[data-mini-choice]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const picked = Number(btn.getAttribute('data-mini-choice'));
          if (picked === miniPuzzle.answer) {
            if (targetCell) {
              targetCell.textContent = String(picked);
              targetCell.classList.remove('mini-sudoku-cell--target');
              targetCell.classList.add('mini-sudoku-cell--solved');
            }
            if (feedback) {
              feedback.style.color = 'var(--status-success)';
              feedback.textContent = `Spot on! ${picked} completes today’s 1–9 block. Ready for the full Daily Challenge?`;
            }
          } else if (feedback) {
            feedback.style.color = 'var(--status-danger)';
            feedback.textContent = `${picked} is already in the 3×3 block — try another digit.`;
          }
        });
      });
    }
  };
}
