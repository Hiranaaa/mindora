import { getGameArtSvg } from '../components/game-art.js';
import { BRAIN_DOMAIN_LIST, DAILY_CHALLENGE_DATA } from '../services/mock-data.js';
import { getDailyState, getStats } from '../services/storage.js';
import { getGameById } from '../utils/constants.js';
import { escapeHtml, formatNumber, iconSvg } from '../utils/helpers.js';

const WEEK_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

const MODULE_ITEMS = [
  { id: 'math-challenge', domain: 'Calculation', route: '#/play/math-challenge' },
  { id: 'iq-logic', domain: 'Logic & Reasoning', route: '#/play/iq-logic' },
  { id: 'memory-match', domain: 'Working Memory', route: '#/play/memory-match' },
  { id: 'attention-challenge', domain: 'Selective Focus', route: '#/play/attention-challenge' },
  { id: 'reaction-test', domain: 'Reaction Speed', route: '#/play/reaction-test' },
  { id: 'shape-rotation', domain: 'Spatial Rotation', route: '#/play/shape-rotation' }
];

export function renderBrainTrainingPage() {
  const stats = getStats();
  const daily = getDailyState();
  const streakCount = daily.streakDays || stats.currentStreak || 0;
  const completedDots = Math.min(7, streakCount);

  const moduleCardsHtml = MODULE_ITEMS.map((mod) => {
    const game = getGameById(mod.id);
    if (!game) return '';
    const perGame = stats.perGameStats[mod.id] || { plays: 0, bestScore: 0 };
    const bestLabel = perGame.bestScore > 0
      ? `Personal Best: ${formatNumber(perGame.bestScore)}`
      : `${perGame.plays} session${perGame.plays === 1 ? '' : 's'} played`;

    return `
      <article class="game-card">
        <a href="${escapeHtml(mod.route)}" class="game-card__art" aria-label="Train ${escapeHtml(game.title)}">
          ${getGameArtSvg(game.id)}
        </a>
        <div class="game-card__body">
          <div class="game-card__meta-top">
            <span class="game-card__category game-card__category--brain">${escapeHtml(mod.domain)}</span>
            <span class="badge badge--purple badge--tech">${escapeHtml(game.modeBadge)}</span>
          </div>
          <h3 class="game-card__title">${escapeHtml(game.title)}</h3>
          <p class="game-card__desc">${escapeHtml(game.description)}</p>
          <div class="game-card__tags">
            <span class="badge badge--neutral tabular-nums">${escapeHtml(bestLabel)}</span>
          </div>
          <div class="game-card__actions">
            <a href="${escapeHtml(mod.route)}" class="btn btn--primary btn--sm game-card__play">
              ${iconSvg('play', 14)}
              <span>Train Now</span>
            </a>
            <button type="button" class="btn btn--ghost btn--icon" data-open-rules="${escapeHtml(game.id)}" aria-label="${escapeHtml(game.title)} instructions">
              ${iconSvg('help', 18)}
            </button>
          </div>
        </div>
      </article>
    `;
  }).join('');

  const domainMetersHtml = BRAIN_DOMAIN_LIST.map((dom) => {
    const played = stats.perGameStats[dom.gameId]?.plays || 0;
    const scorePct = Math.min(98, dom.baseline + played * 4);
    return `
      <div class="domain-bar-item">
        <div class="xp-bar__meta">
          <span>${escapeHtml(dom.label)}</span>
          <span class="tabular-nums">${scorePct}%</span>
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
          <span class="eyebrow">Cognitive Fitness</span>
          <h1 id="brain-hub-heading" class="section-h2" style="font-size:clamp(1.75rem,3vw,2.5rem);">Brain Training Hub</h1>
          <p class="section-subtitle">
            Structured two-minute drills across calculation, deduction, working memory, focus, spatial reasoning, and reflex speed.
          </p>
        </div>
      </div>

      <div class="brain-hero-split">
        <article class="bento-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:20px;">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">
            <span class="badge badge--purple">Daily Brain Challenge</span>
            <span class="badge badge--yellow tabular-nums">+${DAILY_CHALLENGE_DATA.bonusXp} Bonus XP</span>
          </div>
          <div>
            <h2 class="section-h2" style="font-size:1.5rem;">${escapeHtml(DAILY_CHALLENGE_DATA.title)}</h2>
            <p style="color:var(--ink-secondary);margin-top:8px;">
              ${escapeHtml(DAILY_CHALLENGE_DATA.subtitle)}
            </p>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:12px;">
            <a href="#/play/math-challenge?daily=1" class="btn btn--primary">
              ${iconSvg('play', 16)}
              <span>Start Daily Sprint</span>
            </a>
            <a href="#/daily-challenge" class="btn btn--secondary">
              <span>View Daily Briefing</span>
            </a>
          </div>
        </article>

        <aside class="bento-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:16px;">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <span class="eyebrow">Training Streak</span>
            <span class="badge badge--yellow tabular-nums">${streakCount} Days</span>
          </div>
          <div class="streak-week">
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
          <div class="grid-cards-2" style="gap:12px;">
            <div class="stat-card" style="padding:12px 14px;">
              <span class="stat-card__label">Best Streak</span>
              <span class="stat-card__value" style="font-size:1.25rem;">${stats.bestStreak || streakCount}d</span>
            </div>
            <div class="stat-card" style="padding:12px 14px;">
              <span class="stat-card__label">Total Sessions</span>
              <span class="stat-card__value" style="font-size:1.25rem;">${stats.totalGames}</span>
            </div>
          </div>
        </aside>
      </div>
    </section>

    <section class="section-block--compact" aria-labelledby="modules-heading">
      <div class="section-header">
        <div class="section-header__copy">
          <span class="eyebrow">Focused Training</span>
          <h2 id="modules-heading">Cognitive Modules</h2>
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
            <span class="eyebrow">Training Statistics</span>
            <h2 id="perf-heading" class="card-h3">Domain Readiness Overview</h2>
          </div>
          <span class="badge badge--teal">Updates on Every Session</span>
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
