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
          <span class="badge ${daily.completedToday ? 'badge--teal' : 'badge--yellow'} tabular-nums">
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
            <div style="border-radius:12px;overflow:hidden;border:1px solid var(--border-crisp);">
              ${getGameArtSvg(primary.id)}
            </div>
            <div>
              <span class="eyebrow">Track 01 • Speed Arithmetic</span>
              <h2 class="card-h3" style="margin-top:4px;">${escapeHtml(primary.title)} (Daily Sprint)</h2>
              <p style="font-size:0.875rem;color:var(--ink-secondary);margin-top:4px;">60-second rapid-fire arithmetic challenge.</p>
            </div>
            <a href="#/play/math-challenge?daily=1" class="btn btn--primary">
              ${iconSvg('play', 16)}
              <span>Launch Math Daily</span>
            </a>
          </div>

          <div class="surface-card" style="padding:20px;display:flex;flex-direction:column;gap:14px;">
            <div style="border-radius:12px;overflow:hidden;border:1px solid var(--border-crisp);">
              ${getGameArtSvg(secondary.id)}
            </div>
            <div>
              <span class="eyebrow">Track 02 • Pure Deduction</span>
              <h2 class="card-h3" style="margin-top:4px;">${escapeHtml(secondary.title)} (Daily Grid)</h2>
              <p style="font-size:0.875rem;color:var(--ink-secondary);margin-top:4px;">Classic 9x9 deduction with pencil notes.</p>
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
      <section aria-labelledby="about-heading" style="max-width:800px;">
        <span class="eyebrow">About MINDORA</span>
        <h1 id="about-heading" class="section-h2" style="margin-top:6px;">Play Smart. Think Fast. Connect Together.</h1>
        <div class="bento-card" style="margin-top:24px;display:flex;flex-direction:column;gap:16px;">
          <p class="prose-limit">
            MINDORA is a fast, clutter-free browser arcade and cognitive training space built around crisp board-game clarity, zero ads, and instant play without sign-up walls.
          </p>
          <p class="prose-limit" style="color:var(--ink-secondary);">
            Instead of forcing visitors to register an email or download an app, MINDORA lets you jump straight into 21 classic board, card, logic, and brain-training games while keeping your stats private on your own device.
          </p>
          <p class="prose-limit" style="color:var(--ink-secondary);">
            Right now, multiplayer tables and league rankings run locally against smart AI challengers so you can play anytime without matchmaking waits, with online cross-device rooms planned for a future release.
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
      a: 'No. MINDORA creates an automatic Guest profile (e.g. Player-4821) when you visit. You can rename yourself and switch geometric SVG avatars anytime from the Profile page.'
    },
    {
      q: 'Where are my XP, streaks, and match history stored?',
      a: 'Everything is stored locally inside your browser using localStorage. Clearing browser site data or opening MINDORA on another device starts a separate local profile.'
    },
    {
      q: 'Are multiplayer rooms connected across separate devices right now?',
      a: 'Not yet. Currently all multiplayer tables (UNO 2v2, Quiz Battle, Chess, Ludo) run locally against smart AI opponents so you can practice anytime without waiting. Online cross-device play with friends is planned for a future update.'
    },
    {
      q: 'Are the IQ & Logic tests medically or clinically validated?',
      a: 'No. Brain Training and IQ/Logic modules are designed strictly for cognitive practice, pattern fluency, and entertainment.'
    }
  ];

  return {
    html: `
      <section aria-labelledby="help-heading" style="max-width:800px;">
        <span class="eyebrow">Support</span>
        <h1 id="help-heading" class="section-h2" style="margin-top:6px;">Help Center</h1>
        <p class="section-subtitle" style="margin-top:6px;margin-bottom:24px;">Answers about Guest mode, local persistence, room codes, and gameplay.</p>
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
      <section aria-labelledby="privacy-heading" style="max-width:800px;">
        <span class="eyebrow">Legal &amp; Transparency</span>
        <h1 id="privacy-heading" class="section-h2" style="margin-top:6px;">Privacy Policy</h1>
        <div class="bento-card" style="margin-top:24px;display:flex;flex-direction:column;gap:14px;">
          <p class="prose-limit">
            MINDORA collects zero passwords, zero email addresses, and zero personal identity documents.
          </p>
          <p class="prose-limit" style="color:var(--ink-secondary);">
            Your chosen Guest display name, avatar selection, gameplay settings, XP, and match history remain inside your browser's local storage. You may wipe all locally stored data at any time via Settings -> Reset Data.
          </p>
        </div>
      </section>
    `
  };
}

export function renderTermsPage() {
  return {
    html: `
      <section aria-labelledby="terms-heading" style="max-width:800px;">
        <span class="eyebrow">Legal</span>
        <h1 id="terms-heading" class="section-h2" style="margin-top:6px;">Terms of Use</h1>
        <div class="bento-card" style="margin-top:24px;display:flex;flex-direction:column;gap:14px;">
          <p class="prose-limit">
            MINDORA games and brain training drills are provided for recreation, skill practice, and friendly competition.
          </p>
          <p class="prose-limit" style="color:var(--ink-secondary);">
            Scores and cognitive indicators do not constitute medical, psychological, or educational certification.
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
        <span class="eyebrow">404 • Missing Tile</span>
        <h1 id="notfound-heading" class="section-h2">Page Not Found</h1>
        <p class="empty-state__desc">
          The route you requested is not on the board. Return to Home or browse all 21 games in the library.
        </p>
        <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;">
          <a href="#/" class="btn btn--primary">Back to Home</a>
          <a href="#/games" class="btn btn--secondary">Explore Games</a>
        </div>
      </section>
    `
  };
}
