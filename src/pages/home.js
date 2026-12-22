import { getAvatarSvg, getGameArtSvg } from '../components/game-art.js';
import { renderGameCard } from '../components/game-card.js';
import { showToast } from '../components/toast.js';
import { ensureGuestProfile, getLevelProgress } from '../services/guest.js';
import { DAILY_CHALLENGE_DATA } from '../services/mock-data.js';
import { getAchievements, getDailyState, getStats } from '../services/storage.js';
import { joinRoomByCode } from '../services/supabase.js';
import { ACHIEVEMENTS_LIST, GAMES_CATALOG, getGameById } from '../utils/constants.js';
import { escapeHtml, formatNumber, iconSvg } from '../utils/helpers.js';
import { navigateTo } from '../utils/router.js';

const WEEK_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function renderHomePage() {
  const profile = ensureGuestProfile();
  const levelInfo = getLevelProgress(profile);
  const stats = getStats();
  const daily = getDailyState();
  const achievements = getAchievements();

  const spotlight = getGameById('chess');
  const popularGames = ['sudoku', 'uno-2v2', 'ludo', 'checkers'].map(getGameById).filter(Boolean);
  const brainPicks = ['math-challenge', 'memory-match', 'reaction-test'].map(getGameById).filter(Boolean);
  const multiPicks = ['quiz-battle', 'memory-battle', 'typing-race'].map(getGameById).filter(Boolean);

  const winRate = stats.totalGames > 0
    ? ((stats.wins / stats.totalGames) * 100).toFixed(1)
    : '0.0';

  const latestAchObj = achievements.length
    ? ACHIEVEMENTS_LIST.find((a) => a.id === achievements[0].id)
    : null;

  const activeStreak = daily.streakDays || stats.currentStreak || 0;
  const completedDots = Math.min(7, activeStreak);

  const miniCellsHtml = DAILY_CHALLENGE_DATA.miniPuzzle.cells.map((val) => {
    if (val === null) {
      return '<div class="mini-sudoku-cell mini-sudoku-cell--target" id="hero-mini-target">?</div>';
    }
    return `<div class="mini-sudoku-cell">${val}</div>`;
  }).join('');

  const miniOptionsHtml = DAILY_CHALLENGE_DATA.miniPuzzle.options.map((opt) => `
    <button type="button" class="btn btn--secondary btn--sm tabular-nums" data-mini-choice="${opt}">
      ${opt}
    </button>
  `).join('');

  const html = `
    <section class="hero-grid" aria-labelledby="hero-heading">
      <div class="hero-copy">
        <span class="eyebrow">Instant Browser Arcade &amp; Brain Studio</span>
        <h1 id="hero-heading">Play. Train.<br>Compete.</h1>
        <p class="hero-copy__lead">
          21 board classics, logic puzzles, and brain drills built for distraction-free play. Start immediately with zero sign-up, zero ads, and progress saved privately on your device.
        </p>
        <div class="hero-copy__actions">
          <a href="#/games" class="btn btn--primary btn--lg">
            ${iconSvg('play', 18)}
            <span>Play Now</span>
          </a>
          <a href="#/brain-training" class="btn btn--secondary btn--lg">
            <span>Brain Training</span>
            ${iconSvg('arrowRight', 18)}
          </a>
        </div>
        <div class="hero-trust-strip" aria-label="Platform highlights">
          <span class="hero-trust-item">${iconSvg('check', 16)} 21 Playable Games</span>
          <span class="hero-trust-item">${iconSvg('check', 16)} No Account Needed</span>
          <span class="hero-trust-item">${iconSvg('check', 16)} 100% Free &amp; Ad-Free</span>
        </div>
      </div>

      <aside class="hero-showcase" aria-label="Daily Brain Challenge Preview">
        <div class="hero-showcase__top">
          <span class="badge badge--purple">Daily Brain Challenge</span>
          <span class="badge badge--yellow tabular-nums">+${DAILY_CHALLENGE_DATA.bonusXp} XP</span>
        </div>
        <div>
          <h2 class="card-h3">${escapeHtml(DAILY_CHALLENGE_DATA.title)}</h2>
          <p style="font-size:0.875rem;color:var(--ink-secondary);margin-top:4px;">
            ${escapeHtml(DAILY_CHALLENGE_DATA.miniPuzzle.prompt)}
          </p>
        </div>

        <div class="mini-sudoku-preview" aria-label="Interactive 3 by 3 puzzle preview">
          ${miniCellsHtml}
        </div>

        <div class="mini-options-row" id="hero-mini-options">
          ${miniOptionsHtml}
        </div>
        <p id="hero-mini-feedback" style="font-size:0.8125rem;font-weight:700;color:var(--ink-secondary);min-height:20px;">
          Tap a digit above to solve the teaser.
        </p>

        <a href="#/daily-challenge" class="btn btn--primary btn--full">
          <span>Start Daily Challenge</span>
          ${iconSvg('arrowRight', 16)}
        </a>
      </aside>
    </section>

    <section class="section-block" aria-labelledby="bento-heading">
      <div class="section-header">
        <div class="section-header__copy">
          <span class="eyebrow">Quick Start &amp; Daily Rhythm</span>
          <h2 id="bento-heading">Built for Immediate Play</h2>
        </div>
      </div>

      <div class="bento-grid">
        <article class="bento-card bento-spotlight">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
            <span class="badge badge--navy">Featured Strategy</span>
            <span class="badge badge--neutral">Solo vs Bot • 2P</span>
          </div>
          <div class="bento-spotlight__art">
            ${getGameArtSvg(spotlight.id)}
          </div>
          <div>
            <h3 class="section-h2" style="font-size:1.5rem;">${escapeHtml(spotlight.title)} — 8x8 Tactical Duel</h3>
            <p style="color:var(--ink-secondary);margin-top:6px;">
              ${escapeHtml(spotlight.description)}
            </p>
          </div>
          <div style="display:flex;align-items:center;gap:12px;">
            <a href="#/play/chess" class="btn btn--primary" style="flex:1;">
              ${iconSvg('play', 16)}
              <span>Play Chess</span>
            </a>
            <button type="button" class="btn btn--secondary btn--icon" data-open-rules="chess" aria-label="Chess rules">
              ${iconSvg('help', 18)}
            </button>
          </div>
        </article>

        <article class="bento-card bento-streak">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
            <div>
              <span class="eyebrow">Daily Challenge Streak</span>
              <h3 class="card-h3 tabular-nums" style="margin-top:4px;">${activeStreak} Day${activeStreak === 1 ? '' : 's'} Active</h3>
            </div>
            <a href="#/brain-training" class="btn btn--ghost btn--sm">
              <span>Brain Hub</span>
              ${iconSvg('arrowRight', 15)}
            </a>
          </div>
          <div class="streak-week" aria-label="7-day streak progress">
            ${WEEK_LABELS.map((day, idx) => {
              const done = idx < completedDots;
              return `
                <div class="streak-day ${done ? 'is-done' : ''}">
                  <span>${day}</span>
                  <span class="streak-day__dot">${done ? iconSvg('check', 13) : ''}</span>
                </div>
              `;
            }).join('')}
          </div>
          <p style="font-size:0.875rem;color:var(--ink-secondary);">
            ${daily.completedToday ? 'Today’s Daily Challenge is complete. Great consistency.' : 'Complete a Brain Training session today to keep your streak climbing.'}
          </p>
        </article>

        <article class="bento-card bento-join">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
            <div>
              <span class="eyebrow">Practice Tables</span>
              <h3 class="card-h3" style="margin-top:4px;">Join a Table by Code</h3>
            </div>
            <a href="#/multiplayer/create" class="btn btn--ghost btn--sm">New Table</a>
          </div>
          <form id="home-quick-join-form" class="quick-join-form" novalidate>
            <label for="home-room-code" class="sr-only">6-character table code</label>
            <input
              id="home-room-code"
              type="text"
              maxlength="6"
              placeholder="Try MND482"
              class="input-control input-control--code"
              autocomplete="off"
            />
            <button type="submit" class="btn btn--primary">
              <span>Enter Table</span>
            </button>
          </form>
          <p id="home-join-error" class="field-error" style="min-height:18px;" aria-live="polite"></p>
        </article>
      </div>
    </section>

    <section class="section-block" aria-labelledby="popular-heading">
      <div class="section-header">
        <div class="section-header__copy">
          <span class="eyebrow">Curated Lineup</span>
          <h2 id="popular-heading">Popular Games</h2>
        </div>
        <a href="#/games" class="btn btn--ghost btn--sm">
          <span>View All (21)</span>
          ${iconSvg('arrowRight', 15)}
        </a>
      </div>
      <div class="curated-row">
        ${popularGames.map((g) => renderGameCard(g)).join('')}
      </div>
    </section>

    <section class="section-block--compact" aria-labelledby="brain-picks-heading">
      <div class="section-header">
        <div class="section-header__copy">
          <span class="eyebrow">Cognitive Practice</span>
          <h2 id="brain-picks-heading">Brain Training Picks</h2>
        </div>
        <a href="#/brain-training" class="btn btn--ghost btn--sm">
          <span>Brain Hub</span>
          ${iconSvg('arrowRight', 15)}
        </a>
      </div>
      <div class="curated-row curated-row--3">
        ${brainPicks.map((g) => renderGameCard(g, { ctaLabel: 'Train' })).join('')}
      </div>
    </section>

    <section class="section-block--compact" aria-labelledby="multi-picks-heading">
      <div class="section-header">
        <div class="section-header__copy">
          <span class="eyebrow">Play Together</span>
          <h2 id="multi-picks-heading">Multiplayer Picks</h2>
        </div>
        <a href="#/multiplayer" class="btn btn--ghost btn--sm">
          <span>Multiplayer Hub</span>
          ${iconSvg('arrowRight', 15)}
        </a>
      </div>
      <div class="curated-row curated-row--3">
        ${multiPicks.map((g) => renderGameCard(g)).join('')}
      </div>
    </section>

    <section class="section-block" aria-label="Player Progress Summary">
      <div class="player-snapshot">
        <div class="player-snapshot__identity">
          ${getAvatarSvg(profile.avatarId, 'avatar--lg')}
          <div>
            <span class="eyebrow">Your Player Card</span>
            <h2 class="card-h3" style="margin-top:2px;">${escapeHtml(profile.username)} • Level ${levelInfo.level}</h2>
            <p style="font-size:0.875rem;color:var(--ink-secondary);margin-top:4px;">
              Latest Badge: <strong>${escapeHtml(latestAchObj ? latestAchObj.title : 'Complete any game to unlock')}</strong>
            </p>
          </div>
        </div>

        <div class="player-snapshot__metrics">
          <div class="snapshot-stat">
            <span class="snapshot-stat__label">Games</span>
            <span class="snapshot-stat__value">${formatNumber(stats.totalGames)}</span>
          </div>
          <div class="snapshot-stat">
            <span class="snapshot-stat__label">Win Rate</span>
            <span class="snapshot-stat__value">${winRate}%</span>
          </div>
          <div class="snapshot-stat" style="min-width:160px;">
            <span class="snapshot-stat__label">Level Progress</span>
            <div class="xp-bar" style="margin-top:4px;">
              <div class="xp-bar__track"><div class="xp-bar__fill" style="width:${levelInfo.pct}%;"></div></div>
              <span class="tabular-nums" style="font-size:0.75rem;color:var(--ink-secondary);">${levelInfo.current} / ${levelInfo.needed} XP</span>
            </div>
          </div>
          <a href="#/profile" class="btn btn--secondary">
            <span>Customize Profile</span>
          </a>
        </div>
      </div>
    </section>
  `;

  return {
    html,
    onMount(container) {
      // Interactive Daily Challenge mini-Sudoku teaser
      const targetCell = container.querySelector('#hero-mini-target');
      const feedback = container.querySelector('#hero-mini-feedback');
      container.querySelectorAll('[data-mini-choice]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const picked = Number(btn.getAttribute('data-mini-choice'));
          if (picked === DAILY_CHALLENGE_DATA.miniPuzzle.answer) {
            if (targetCell) {
              targetCell.textContent = String(picked);
              targetCell.classList.remove('mini-sudoku-cell--target');
              targetCell.classList.add('mini-sudoku-cell--solved');
            }
            if (feedback) {
              feedback.style.color = 'var(--accent-teal-text)';
              feedback.textContent = 'Correct! 6 completes the 1-9 block. Launch full Daily Challenge below.';
            }
          } else {
            if (feedback) {
              feedback.style.color = 'var(--status-danger)';
              feedback.textContent = `${picked} is already in the 3x3 block. Try another digit.`;
            }
          }
        });
      });

      // Quick Join Room form
      const form = container.querySelector('#home-quick-join-form');
      const input = container.querySelector('#home-room-code');
      const errEl = container.querySelector('#home-join-error');
      form?.addEventListener('submit', (e) => {
        e.preventDefault();
        const code = (input?.value || '').trim().toUpperCase();
        const res = joinRoomByCode(code);
        if (!res.ok) {
          input?.classList.add('is-error');
          if (errEl) errEl.textContent = res.error;
          showToast({ message: res.error, type: 'error' });
          return;
        }
        input?.classList.remove('is-error');
        if (errEl) errEl.textContent = '';
        navigateTo(`/multiplayer/lobby/${res.room.code}`);
      });
    }
  };
}
