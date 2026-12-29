import { renderGameCard } from '../components/game-card.js';
import { BRAIN_DOMAIN_LIST, DAILY_CHALLENGE_DATA } from '../services/mock-data.js';
import { getDailyState, getStats } from '../services/storage.js';
import { getGameById } from '../utils/constants.js';
import { computeDomainReadiness, getActiveStreak, getCurrentWeekStreakDays } from '../utils/date-streak.js';
import { escapeHtml, formatNumber, iconSvg } from '../utils/helpers.js';

const MODULE_ITEMS = [
  { id: 'math-challenge', domain: '60s Sprint' },
  { id: 'iq-logic', domain: 'Logic' },
  { id: 'memory-match', domain: 'Memory' },
  { id: 'attention-challenge', domain: 'Focus' },
  { id: 'reaction-test', domain: 'Reflex' },
  { id: 'shape-rotation', domain: 'Spatial' }
];

export function renderBrainTrainingPage() {
  const stats = getStats();
  const daily = getDailyState();
  const streakCount = getActiveStreak(stats);
  const weekDays = getCurrentWeekStreakDays(stats.playedDates);

  const moduleCardsHtml = MODULE_ITEMS.map((mod) => {
    const game = getGameById(mod.id);
    if (!game) return '';
    const perGame = stats.perGameStats[mod.id] || { plays: 0, bestScore: 0 };
    const statLabel = perGame.bestScore > 0
      ? `Best: ${formatNumber(perGame.bestScore)}`
      : `${perGame.plays} session${perGame.plays === 1 ? '' : 's'}`;

    return renderGameCard(game, {
      ctaLabel: 'Train',
      eager: true,
      badgeOverride: mod.domain,
      subtitleStat: statLabel
    });
  }).join('');

  const domainMetersHtml = BRAIN_DOMAIN_LIST.map((dom) => {
    const perGame = stats.perGameStats[dom.gameId];
    const scorePct = computeDomainReadiness(perGame);
    const plays = perGame?.plays || 0;
    const statusText = plays === 0 ? 'Not trained yet · 0%' : `${scorePct}%`;
    return `
      <div class="domain-bar-item">
        <div class="xp-bar__meta">
          <span>${escapeHtml(dom.label)}</span>
          <span class="tabular-nums">${escapeHtml(statusText)}</span>
        </div>
        <div class="xp-bar__track">
          <div class="xp-bar__fill xp-bar__fill--teal" style="width:${scorePct}%;"></div>
        </div>
      </div>
    `;
  }).join('');

  const html = `
    <section aria-labelledby="brain-hub-heading">
      <div class="section-header" style="margin-bottom:var(--space-6);">
        <div class="section-header__copy">
          <h1 id="brain-hub-heading" class="section-h2 reveal-blur-focus" style="font-size:clamp(1.75rem,3vw,2.45rem);"><span class="text-highlight">Brain Training Hub</span></h1>
          <p class="section-subtitle">
            Structured two-minute drills across calculation, deduction, working memory, focus, spatial reasoning, and reflex speed.
          </p>
        </div>
      </div>

      <div class="brain-hero-split reveal-fade-up">
        <article class="bento-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:20px;">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">
            <span class="badge badge--purple">Daily Brain Challenge</span>
            <span class="badge ${daily.completedToday ? 'badge--success' : 'badge--yellow'} tabular-nums">
              ${daily.completedToday ? 'Completed Today' : `+${DAILY_CHALLENGE_DATA.bonusXp} Bonus XP`}
            </span>
          </div>
          <div>
            <h2 class="section-h2" style="font-size:1.5rem;">${escapeHtml(DAILY_CHALLENGE_DATA.title)}</h2>
            <p style="color:var(--ink-secondary);margin-top:8px;">
              ${escapeHtml(DAILY_CHALLENGE_DATA.subtitle)}
            </p>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:12px;">
            <a href="#/play/math-challenge?daily=1" class="btn btn--primary btn--shimmer">
              ${iconSvg('play', 16)}
              <span>${daily.completedToday ? 'Replay Daily Sprint' : 'Start Daily Sprint'}</span>
            </a>
            <a href="#/daily-challenge" class="btn btn--secondary">
              <span>View Daily Briefing</span>
            </a>
          </div>
        </article>

        <aside class="bento-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:16px;">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <span class="eyebrow">Play Streak</span>
            <span class="badge badge--yellow tabular-nums">${streakCount} Day${streakCount === 1 ? '' : 's'}</span>
          </div>
          <div class="streak-week" aria-label="This week's calendar">
            ${weekDays.map((day) => `
              <div class="streak-day ${day.done ? 'is-done' : ''} ${day.isToday ? 'is-today' : ''}" title="${escapeHtml(day.dateKey)}">
                <span>${day.label}</span>
                <span class="streak-day__dot">${day.done ? iconSvg('check', 13) : ''}</span>
              </div>
            `).join('')}
          </div>
          <div class="grid-cards-2" style="gap:12px;">
            <div class="stat-card" style="padding:12px 14px;">
              <span class="stat-card__label">Best Streak</span>
              <span class="stat-card__value" style="font-size:1.25rem;" data-counter="${stats.bestStreak || 0}" data-counter-suffix="d">${stats.bestStreak || 0}d</span>
            </div>
            <div class="stat-card" style="padding:12px 14px;">
              <span class="stat-card__label">Total Sessions</span>
              <span class="stat-card__value" style="font-size:1.25rem;" data-counter="${stats.totalGames}">${stats.totalGames}</span>
            </div>
          </div>
        </aside>
      </div>
    </section>

    <section class="section-block--compact" aria-labelledby="modules-heading">
      <div class="section-header">
        <div class="section-header__copy">
          <h2 id="modules-heading">Cognitive Modules</h2>
          <p class="section-subtitle">Six focused drills with real personal-best tracking.</p>
        </div>
      </div>
      <div class="grid-cards-3">
        ${moduleCardsHtml}
      </div>
    </section>

    <section class="section-block--compact" aria-labelledby="perf-heading">
      <div class="bento-card">
        <div class="section-header" style="margin-bottom:var(--space-5);">
          <div class="section-header__copy">
            <h2 id="perf-heading" class="card-h3">Domain Readiness Overview</h2>
            <p class="section-subtitle">Starts at 0% and reflects your real recorded wins, accuracy, and practice consistency.</p>
          </div>
          <span class="badge badge--teal">Real Session Data</span>
        </div>
        <div class="domain-bars-grid">
          ${domainMetersHtml}
        </div>
      </div>
    </section>

    <section class="section-block--compact" aria-label="Cognitive Disclaimer">
      <div class="notice-banner">
        <span class="notice-banner__icon">${iconSvg('info', 18)}</span>
        <p class="prose-limit">
          <strong>Cognitive Disclaimer:</strong> IQ, logic, and brain-training exercises on MINDORA are created for structured cognitive practice and entertainment. They are not validated clinical or diagnostic psychometric assessments.
        </p>
      </div>
    </section>
  `;

  return { html };
}
