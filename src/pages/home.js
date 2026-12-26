import { getAvatarSvg, getHeroDioramaSvg } from '../components/game-art.js';
import { renderGameCard } from '../components/game-card.js';
import { ensureGuestProfile, getLevelProgress } from '../services/guest.js';
import { DAILY_CHALLENGE_DATA, getDailyMiniPuzzle } from '../services/mock-data.js';
import { getAchievements, getDailyState, getHistory, getStats } from '../services/storage.js';
import { ACHIEVEMENTS_LIST, GAMES_CATALOG, getGameById } from '../utils/constants.js';
import { getActiveStreak, getCurrentWeekStreakDays } from '../utils/date-streak.js';
import { escapeHtml, formatNumber, iconSvg } from '../utils/helpers.js';
import { navigateTo } from '../utils/router.js';

const HOME_CATEGORIES = [
  { id: 'all', label: 'All 21' },
  { id: 'board', label: 'Board Classics' },
  { id: 'card', label: 'Card Tables' },
  { id: 'logic', label: 'Logic Puzzles' },
  { id: 'brain', label: 'Brain Drills' },
  { id: 'multi', label: '2P & Arena' }
];

const FEATURED_DEFAULT_IDS = [
  'chess',
  'uno-2v2',
  'sudoku',
  'ludo',
  'math-challenge',
  'memory-match',
  'quiz-battle',
  'typing-race'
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

  const featuredGames = FEATURED_DEFAULT_IDS.map(getGameById).filter(Boolean);
  const brainDrills = ['reaction-test', 'attention-challenge', 'visual-search', 'iq-logic']
    .map(getGameById)
    .filter(Boolean);
  const tabletopVersus = ['checkers', 'connect-four', 'tic-tac-toe', 'memory-battle']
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

  const catStripHtml = HOME_CATEGORIES.map((cat) => `
    <button
      type="button"
      class="quick-chip ${cat.id === 'all' ? 'is-active' : ''}"
      data-home-cat="${escapeHtml(cat.id)}"
      aria-pressed="${cat.id === 'all' ? 'true' : 'false'}"
    >
      ${cat.id !== 'all' ? `<span class="category-dot category-dot--${escapeHtml(cat.id)}" aria-hidden="true"></span>` : ''}
      <span>${escapeHtml(cat.label)}</span>
    </button>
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
      <div class="grid-games">
        ${recentGames.map((g, idx) => renderGameCard(g, { eager: idx < 4 })).join('')}
      </div>
    </section>
  ` : '';

  const html = `
    <section class="home-top-strip" aria-labelledby="hero-heading">
      <div class="home-hero-banner">
        <div class="home-hero-banner__copy">
          <span class="hero-kicker">Play Instantly &middot; 21 Games</span>
          <h1 id="hero-heading">Pick a game.<br>Play in one tap.</h1>
          <p class="hero-copy__lead">
            Chess, UNO 2v2, Sudoku, Ludo, and rapid brain drills — zero sign-up, zero ads, private local progress.
          </p>
          <div class="hero-copy__actions">
            <a href="#/play/chess" class="btn btn--sun">
              ${iconSvg('play', 16)}
              <span>Quick Play Chess</span>
            </a>
            <button type="button" id="home-surprise-btn" class="btn btn--glass">
              ${iconSvg('shuffle', 16)}
              <span>Surprise Me</span>
            </button>
          </div>
        </div>
        <div class="home-hero-diorama">
          ${getHeroDioramaSvg()}
        </div>
      </div>

      <aside class="hero-showcase" aria-label="Today's 30-Sec Warmup">
        <div class="hero-showcase__top">
          <strong style="font-family:var(--font-display);font-size:0.96rem;">Today’s 30-Sec Warmup</strong>
          <span class="badge ${daily.completedToday ? 'badge--success' : 'badge--yellow'} tabular-nums" id="hero-mini-xp">
            ${daily.completedToday ? '✓ Complete' : `+${DAILY_CHALLENGE_DATA.bonusXp} XP`}
          </span>
        </div>

        <div class="mini-sudoku-preview" aria-label="Interactive 3 by 3 Sudoku block">
          ${miniCellsHtml}
        </div>

        <div class="mini-options-row" id="hero-mini-options">
          ${miniOptionsHtml}
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:22px;">
          <p id="hero-mini-feedback" style="font-size:0.78rem;font-weight:700;color:var(--ink-secondary);line-height:1.3;" aria-live="polite">
            ${escapeHtml(miniPuzzle.prompt)}
          </p>
          <a href="#/daily-challenge" style="font-family:var(--font-display);font-size:0.78rem;font-weight:800;color:var(--brand-primary);white-space:nowrap;">
            Full Daily →
          </a>
        </div>
      </aside>
    </section>

    <div class="home-cat-strip" role="group" aria-label="Filter featured games by category">
      ${catStripHtml}
    </div>

    ${jumpBackSection}

    <section class="section-block--compact" aria-labelledby="featured-heading">
      <div class="section-header">
        <div class="section-header__copy">
          <h2 id="featured-heading">Featured Games</h2>
          <p class="section-subtitle" id="home-featured-subtitle">Tap any tile to jump straight into play.</p>
        </div>
        <a href="#/games" id="home-featured-all-link" class="btn btn--ghost btn--sm">
          <span>All 21 Games</span>
          ${iconSvg('arrowRight', 15)}
        </a>
      </div>
      <div class="grid-games animate-fade-up" id="home-featured-grid">
        ${featuredGames.map((g, idx) => renderGameCard(g, { eager: idx < 4 })).join('')}
      </div>
    </section>

    <section class="section-block--compact" aria-labelledby="brain-picks-heading">
      <div class="section-header">
        <div class="section-header__copy">
          <h2 id="brain-picks-heading">Quick Brain Drills</h2>
          <p class="section-subtitle">Rapid 60-second sessions for reflexes, focus, visual search, and pattern logic.</p>
        </div>
        <a href="#/brain-training" class="btn btn--ghost btn--sm">
          <span>Brain Hub</span>
          ${iconSvg('arrowRight', 15)}
        </a>
      </div>
      <div class="grid-games">
        ${brainDrills.map((g) => renderGameCard(g)).join('')}
      </div>
    </section>

    <section class="section-block--compact" aria-labelledby="multi-picks-heading">
      <div class="section-header">
        <div class="section-header__copy">
          <h2 id="multi-picks-heading">Classics &amp; Local 2P</h2>
          <p class="section-subtitle">Face adaptive AI solo or share the board in Local 2P Pass-and-Play.</p>
        </div>
        <a href="#/multiplayer" class="btn btn--ghost btn--sm">
          <span>Open Arena</span>
          ${iconSvg('arrowRight', 15)}
        </a>
      </div>
      <div class="grid-games">
        ${tabletopVersus.map((g) => renderGameCard(g)).join('')}
      </div>
    </section>

    <section class="section-block--compact" aria-label="Your Play Pass">
      <div class="club-card">
        <div class="club-card__left">
          <div class="club-card__identity">
            ${getAvatarSvg(profile.avatarId, 'avatar--lg')}
            <div style="min-width:0;">
              <span class="eyebrow">Your Play Pass</span>
              <h2 class="card-h3" style="margin-top:2px;">${escapeHtml(profile.username)} &middot; Level ${levelInfo.level}</h2>
              <p style="font-size:0.84rem;color:var(--ink-secondary);margin-top:3px;">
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
            <a href="#/profile" class="btn btn--secondary btn--sm">Edit Profile</a>
          </div>

          <div class="streak-week" aria-label="This week's play calendar">
            ${weekDays.map((day) => `
              <div class="streak-day ${day.done ? 'is-done' : ''} ${day.isToday ? 'is-today' : ''}" title="${escapeHtml(day.dateKey)}">
                <span>${day.label}</span>
                <span class="streak-day__dot">${day.done ? iconSvg('check', 13) : ''}</span>
              </div>
            `).join('')}
          </div>

          <p style="font-size:0.83rem;color:var(--ink-secondary);">
            ${activeStreak > 0
              ? 'Finish any game each day to keep your play streak alive.'
              : 'Finish any game today to start your calendar streak.'}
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

      // Live Home Category Filter Strip
      const featuredGrid = container.querySelector('#home-featured-grid');
      const featuredHeading = container.querySelector('#featured-heading');
      const featuredSub = container.querySelector('#home-featured-subtitle');
      const allLink = container.querySelector('#home-featured-all-link');
      const catButtons = container.querySelectorAll('[data-home-cat]');

      catButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
          const catId = btn.getAttribute('data-home-cat') || 'all';
          catButtons.forEach((b) => {
            const on = b === btn;
            b.classList.toggle('is-active', on);
            b.setAttribute('aria-pressed', on ? 'true' : 'false');
          });
          if (!featuredGrid) return;
          const list = catId === 'all'
            ? featuredGames
            : GAMES_CATALOG.filter((g) => g.category === catId);
          featuredGrid.innerHTML = list.map((g, idx) => renderGameCard(g, { eager: idx < 4 })).join('');
          if (featuredHeading) {
            const label = HOME_CATEGORIES.find((c) => c.id === catId)?.label || 'Featured Games';
            featuredHeading.textContent = catId === 'all' ? 'Featured Games' : label;
          }
          if (featuredSub) {
            featuredSub.textContent = catId === 'all'
              ? 'Tap any tile to jump straight into play.'
              : `Showing ${list.length} games in this category — tap any tile to play.`;
          }
          if (allLink) {
            allLink.setAttribute('href', catId === 'all' ? '#/games' : `#/games?category=${encodeURIComponent(catId)}`);
          }
        });
      });

      // Interactive daily rotating 3x3 Sudoku warmup
      const targetCell = container.querySelector('#hero-mini-target');
      const feedback = container.querySelector('#hero-mini-feedback');
      const xpBadge = container.querySelector('#hero-mini-xp');
      container.querySelectorAll('[data-mini-choice]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const picked = Number(btn.getAttribute('data-mini-choice'));
          if (picked === miniPuzzle.answer) {
            if (targetCell) {
              targetCell.textContent = String(picked);
              targetCell.classList.remove('mini-sudoku-cell--target');
              targetCell.classList.add('mini-sudoku-cell--solved');
            }
            if (xpBadge && !daily.completedToday) {
              xpBadge.textContent = `✓ +${DAILY_CHALLENGE_DATA.bonusXp} XP`;
              xpBadge.classList.remove('badge--yellow');
              xpBadge.classList.add('badge--success');
            }
            if (feedback) {
              feedback.style.color = 'var(--status-success)';
              feedback.textContent = `Spot on! ${picked} completes the 1–9 block.`;
            }
          } else if (feedback) {
            feedback.style.color = 'var(--status-danger)';
            feedback.textContent = `${picked} is already in the block — try again.`;
          }
        });
      });
    }
  };
}
