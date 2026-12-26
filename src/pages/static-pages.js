import { getEmptyStateSvg, getGameArtSvg } from '../components/game-art.js';
import { DAILY_CHALLENGE_DATA } from '../services/mock-data.js';
import { getDailyState } from '../services/storage.js';
import { getGameById } from '../utils/constants.js';
import { escapeHtml, iconSvg } from '../utils/helpers.js';

export function renderDailyChallengePage() {
  const daily = getDailyState();
  const primary = getGameById(DAILY_CHALLENGE_DATA.primaryGameId);
  const secondary = getGameById(DAILY_CHALLENGE_DATA.secondaryGameId);

  const html = `
    <section aria-labelledby="daily-heading">
      <div style="margin-bottom:var(--space-5);">
        <a href="#/brain-training" class="btn btn--ghost btn--sm">
          ${iconSvg('arrowLeft', 16)}
          <span>Back to Brain Training Hub</span>
        </a>
      </div>

      <div class="bento-card" style="display:flex;flex-direction:column;gap:20px;">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">
          <span class="badge badge--purple">Today’s Daily Challenge</span>
          <span class="badge ${daily.completedToday ? 'badge--success' : 'badge--yellow'} tabular-nums">
            ${daily.completedToday ? 'Completed Today' : `+${DAILY_CHALLENGE_DATA.bonusXp} Bonus XP`}
          </span>
        </div>

        <div>
          <h1 id="daily-heading" class="section-h2">${escapeHtml(DAILY_CHALLENGE_DATA.title)}</h1>
          <p class="prose-limit" style="color:var(--ink-secondary);margin-top:8px;">
            ${escapeHtml(DAILY_CHALLENGE_DATA.subtitle)}
          </p>
        </div>

        <div class="grid-cards-2">
          <div class="surface-card" style="padding:20px;display:flex;flex-direction:column;gap:14px;">
            <div style="border-radius:12px;overflow:clip;border:1.5px solid var(--border-crisp);aspect-ratio:16/9;">
              ${getGameArtSvg(primary.id, { eager: true })}
            </div>
            <div>
              <span class="eyebrow">Track 01 &middot; Speed Arithmetic</span>
              <h2 class="card-h3" style="margin-top:4px;">${escapeHtml(primary.title)} (Daily Sprint)</h2>
              <p style="font-size:0.875rem;color:var(--ink-secondary);margin-top:4px;">60-second rapid-fire arithmetic challenge.</p>
            </div>
            <a href="#/play/math-challenge?daily=1" class="btn btn--primary">
              ${iconSvg('play', 16)}
              <span>Launch Math Daily</span>
            </a>
          </div>

          <div class="surface-card" style="padding:20px;display:flex;flex-direction:column;gap:14px;">
            <div style="border-radius:12px;overflow:clip;border:1.5px solid var(--border-crisp);aspect-ratio:16/9;">
              ${getGameArtSvg(secondary.id, { eager: true })}
            </div>
            <div>
              <span class="eyebrow">Track 02 &middot; Pure Deduction</span>
              <h2 class="card-h3" style="margin-top:4px;">${escapeHtml(secondary.title)} (Daily Grid)</h2>
              <p style="font-size:0.875rem;color:var(--ink-secondary);margin-top:4px;">Unique-solution 9×9 deduction with pencil notes.</p>
            </div>
            <a href="#/play/sudoku?daily=1" class="btn btn--secondary">
              ${iconSvg('play', 16)}
              <span>Launch Sudoku Daily</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  `;

  return { html };
}

export function renderAboutPage() {
  return {
    html: `
      <section aria-labelledby="about-heading" style="max-width:820px;margin-inline:auto;">
        <span class="eyebrow">About MINDORA</span>
        <h1 id="about-heading" class="section-h2" style="margin-top:6px;">21 Instant Board, Puzzle &amp; Brain Games in Your Browser.</h1>
        <div class="bento-card" style="margin-top:24px;display:flex;flex-direction:column;gap:16px;">
          <p class="prose-limit">
            MINDORA is a fast, modern browser game arcade built for crisp readability, tactile satisfaction, zero ads, and instant one-tap play — available in both bright Playground Pop and dark Midnight Console themes.
          </p>
          <p class="prose-limit" style="color:var(--ink-secondary);">
            Instead of account walls or downloads, MINDORA welcomes you straight to the table with 21 classic board, card, logic, and brain-training games while storing your profile, streaks, and match log privately on your device.
          </p>
          <p class="prose-limit" style="color:var(--ink-secondary);">
            Open-board 1v1 classics (Chess, Checkers, Connect Four, Tic Tac Toe, and Memory Battle) support both smart AI bots and Local 2P Pass-and-Play on the same device, while 4-seat Arena tables run locally against responsive bots with zero matchmaking wait.
          </p>
          <div>
            <a href="#/games" class="btn btn--primary">Explore All 21 Games</a>
          </div>
        </div>
      </section>
    `
  };
}

export function renderHelpPage() {
  const faqs = [
    {
      q: 'Do I need an account or password to play on MINDORA?',
      a: 'No. MINDORA sets up a private local club card (e.g. Player-4821) automatically when you arrive. You can change your display name and pick from 12 illustrated animal club portraits anytime on the Profile page.'
    },
    {
      q: 'Where are my XP, streaks, and match history stored?',
      a: 'Everything stays privately inside your browser’s localStorage. Clearing site data or opening MINDORA on another device starts a fresh local profile.'
    },
    {
      q: 'How do Tabletop Arena and Local 2P Pass-and-Play work?',
      a: 'Five open-board 1v1 classics (Chess, Checkers, Connect Four, Tic Tac Toe, and Memory Battle) let you switch between vs AI and Local 2P Pass-and-Play on the same screen. Multi-seat Arena tables (UNO, UNO 2v2, Ludo, Quiz Battle, and Typing Race) run locally against smart AI challengers with customizable timers and pace.'
    },
    {
      q: 'Are the IQ & Logic drills medically or clinically validated?',
      a: 'No. Brain Training and IQ/Logic modules are designed strictly for enjoyable daily practice, pattern fluency, and recreation.'
    }
  ];

  return {
    html: `
      <section aria-labelledby="help-heading" style="max-width:820px;margin-inline:auto;">
        <span class="eyebrow">Support</span>
        <h1 id="help-heading" class="section-h2" style="margin-top:6px;">Help Center</h1>
        <p class="section-subtitle" style="margin-top:6px;margin-bottom:24px;">Clear answers about guest play, local storage, Pass-and-Play, and Arena tables.</p>
        <div style="display:flex;flex-direction:column;gap:12px;">
          ${faqs.map((item, idx) => `
            <details class="faq-item" ${idx === 0 ? 'open' : ''}>
              <summary>${escapeHtml(item.q)}</summary>
              <div class="faq-item__body">${escapeHtml(item.a)}</div>
            </details>
          `).join('')}
        </div>
      </section>
    `
  };
}

export function renderPrivacyPage() {
  return {
    html: `
      <section aria-labelledby="privacy-heading" style="max-width:820px;margin-inline:auto;">
        <span class="eyebrow">Privacy &amp; Transparency</span>
        <h1 id="privacy-heading" class="section-h2" style="margin-top:6px;">Privacy Policy</h1>
        <div class="bento-card" style="margin-top:24px;display:flex;flex-direction:column;gap:14px;">
          <p class="prose-limit">
            MINDORA collects zero passwords, zero email addresses, zero analytics trackers, and zero personal documents.
          </p>
          <p class="prose-limit" style="color:var(--ink-secondary);">
            Your chosen display name, portrait selection, gameplay settings, XP, calendar streaks, and match history remain inside your browser's local storage. You can reset all locally stored data at any time from Settings.
          </p>
        </div>
      </section>
    `
  };
}

export function renderTermsPage() {
  return {
    html: `
      <section aria-labelledby="terms-heading" style="max-width:820px;margin-inline:auto;">
        <span class="eyebrow">Club Rules</span>
        <h1 id="terms-heading" class="section-h2" style="margin-top:6px;">Terms of Use</h1>
        <div class="bento-card" style="margin-top:24px;display:flex;flex-direction:column;gap:14px;">
          <p class="prose-limit">
            MINDORA games and brain-training drills are offered free for recreation, daily skill practice, and friendly play.
          </p>
          <p class="prose-limit" style="color:var(--ink-secondary);">
            Scores, streaks, and domain readiness indicators are for personal enjoyment and do not constitute medical, psychological, or educational certification.
          </p>
        </div>
      </section>
    `
  };
}

export function renderNotFoundPage() {
  return {
    html: `
      <section class="empty-state" aria-labelledby="notfound-heading">
        ${getEmptyStateSvg()}
        <span class="eyebrow">404 &middot; Empty Table</span>
        <h1 id="notfound-heading" class="section-h2">Page Not Found</h1>
        <p class="empty-state__desc">
          That seat isn’t on the board. Head back to the Club Lounge or explore all 21 games in the library.
        </p>
        <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;">
          <a href="#/" class="btn btn--primary">Back to Home</a>
          <a href="#/games" class="btn btn--secondary">Browse All 21 Games</a>
        </div>
      </section>
    `
  };
}
