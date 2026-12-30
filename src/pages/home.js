import { getAvatarSvg, getHeroDioramaSvg } from '../components/game-art.js';
import { renderGameCard, renderGameCardSkeleton } from '../components/game-card.js';
import { openGameQuickView } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { getFavorites } from '../services/favorites.js';
import { ensureGuestProfile, getLevelProgress } from '../services/guest.js';
import { getLanguage, t } from '../services/i18n.js';
import { DAILY_CHALLENGE_DATA, getDailyMiniPuzzle } from '../services/mock-data.js';
import { getAchievements, getDailyState, getHistory, getStats } from '../services/storage.js';
import { ACHIEVEMENTS_LIST, GAMES_CATALOG, getGameById } from '../utils/constants.js';
import { getActiveStreak, getCurrentWeekStreakDays } from '../utils/date-streak.js';
import { attachPullToRefresh } from '../utils/gestures.js';
import { escapeHtml, formatNumber, iconSvg } from '../utils/helpers.js';
import { animateCounters } from '../utils/motion.js';
import { navigateTo } from '../utils/router.js';

const HOME_CATEGORIES = [
  { id: 'all', key: 'home.catAll' },
  { id: 'board', key: 'home.catBoard' },
  { id: 'card', key: 'home.catCard' },
  { id: 'logic', key: 'home.catLogic' },
  { id: 'brain', key: 'home.catBrain' },
  { id: 'multi', key: 'home.catMulti' }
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

function highlightHeroHeadline(rawHtml) {
  const str = String(rawHtml || '');
  if (str.includes('one tap.')) {
    return str.replace('one tap.', '<span class="text-highlight">one tap.</span>');
  }
  if (str.includes('sekali tap.')) {
    return str.replace('sekali tap.', '<span class="text-highlight">sekali tap.</span>');
  }
  return str;
}

export function renderHomePage() {
  const isId = getLanguage() === 'id';
  const profile = ensureGuestProfile();
  const levelInfo = getLevelProgress(profile);
  const stats = getStats();
  const daily = getDailyState();
  const history = getHistory();
  const achievements = getAchievements();
  const favCount = getFavorites().length;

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
      <span>${escapeHtml(t(cat.key))}</span>
    </button>
  `).join('');

  const marqueeItems = GAMES_CATALOG.slice(0, 10).map((g) => `
    <button type="button" class="marquee-chip" data-marquee-qv="${escapeHtml(g.id)}">
      <span class="category-dot category-dot--${escapeHtml(g.category)}" aria-hidden="true"></span>
      <span>${escapeHtml(g.title)}</span>
      <span style="color:var(--brand-primary);font-variant-numeric:tabular-nums;">+${g.xpBase}</span>
    </button>
  `).join('');

  const jumpBackSection = recentGames.length > 0 ? `
    <section class="section-block--compact reveal-fade-up" aria-labelledby="recent-heading">
      <div class="section-header">
        <div class="section-header__copy">
          <h2 id="recent-heading">${escapeHtml(t('home.jumpBack'))}</h2>
          <p class="section-subtitle">${escapeHtml(t('home.jumpBackSub'))}</p>
        </div>
        <a href="#/profile" class="btn btn--ghost btn--sm">
          <span>${escapeHtml(t('nav.profile'))}</span>
          ${iconSvg('arrowRight', 15)}
        </a>
      </div>
      <div class="grid-games">
        ${recentGames.map((g, idx) => renderGameCard(g, { eager: idx < 4 })).join('')}
      </div>
    </section>
  ` : '';

  const html = `
    <div id="home-pull-indicator" class="pull-refresh-banner" aria-live="polite" data-pull-state="idle">
      ${iconSvg('refresh', 16)}
      <span data-pull-label>${escapeHtml(t('ui.pullToRefresh'))}</span>
    </div>

    <section class="home-top-strip" aria-labelledby="hero-heading">
      <div class="home-hero-banner">
        <div class="home-hero-banner__copy">
          <span class="hero-kicker">${escapeHtml(t('home.badge'))}</span>
          <h1 id="hero-heading" class="reveal-blur-focus">${highlightHeroHeadline(t('home.heroTitle'))}</h1>
          <p class="hero-copy__lead">
            ${escapeHtml(t('home.heroDesc'))}
          </p>
          <div class="hero-copy__actions">
            <a href="#/play/chess" class="btn btn--sun btn--shimmer">
              ${iconSvg('play', 16)}
              <span>${escapeHtml(t('home.quickChess'))}</span>
            </a>
            <button type="button" id="home-surprise-btn" class="btn btn--glass">
              ${iconSvg('shuffle', 16)}
              <span>${escapeHtml(t('home.surpriseMe'))}</span>
            </button>
          </div>
        </div>
        <div class="home-hero-diorama reveal-clip hero-parallax-layer" data-parallax-speed="0.06">
          ${getHeroDioramaSvg()}
        </div>
      </div>

      <aside class="hero-showcase reveal-zoom-in" aria-label="${escapeHtml(t('home.warmupTitle'))}">
        <div class="hero-showcase__top">
          <strong style="font-family:var(--font-display);font-size:0.96rem;">${escapeHtml(t('home.warmupTitle'))}</strong>
          <span class="badge ${daily.completedToday ? 'badge--success' : 'badge--yellow'} tabular-nums" id="hero-mini-xp">
            ${daily.completedToday ? `✓ ${escapeHtml(t('home.warmupSolved'))}` : `+${DAILY_CHALLENGE_DATA.bonusXp} XP`}
          </span>
        </div>

        <div class="mini-sudoku-preview" aria-label="Interactive 3 by 3 Sudoku block">
          ${miniCellsHtml}
        </div>

        <div class="mini-options-row" id="hero-mini-options">
          ${miniOptionsHtml}
        </div>

        <div class="hero-showcase__foot" style="display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:22px;">
          <p id="hero-mini-feedback" style="font-size:0.79rem;font-weight:700;color:var(--ink-secondary);line-height:1.3;" aria-live="polite">
            ${escapeHtml(t('home.warmupPrompt'))}
          </p>
          <a href="#/daily-challenge" style="font-family:var(--font-display);font-size:0.8rem;font-weight:800;color:var(--brand-primary);white-space:nowrap;">
            ${escapeHtml(t('home.warmupFullDaily'))}
          </a>
        </div>
      </aside>
    </section>

    <div class="game-marquee" id="home-marquee" aria-label="Featured game highlights ticker">
      <button
        type="button"
        id="home-marquee-toggle"
        class="btn btn--ghost btn--icon btn--sm"
        aria-label="${escapeHtml(t('ui.pauseMarquee'))}"
        title="${escapeHtml(t('ui.pauseMarquee'))}"
      >
        ${iconSvg('pause', 15)}
      </button>
      <div class="game-marquee__viewport">
        <div class="game-marquee__track">
          ${marqueeItems}
          <div style="display:contents;" aria-hidden="true">${marqueeItems}</div>
        </div>
      </div>
      <button
        type="button"
        id="home-refresh-btn"
        class="btn btn--ghost btn--icon btn--sm"
        aria-label="${escapeHtml(t('ui.refreshBtn'))}"
        title="${escapeHtml(t('ui.refreshBtn'))}"
      >
        ${iconSvg('refresh', 15)}
      </button>
    </div>

    <div class="home-cat-strip snap-rail" role="group" aria-label="Filter featured games by category">
      ${catStripHtml}
    </div>

    ${jumpBackSection}

    <section class="section-block--compact reveal-fade-up" aria-labelledby="featured-heading">
      <div class="section-header">
        <div class="section-header__copy">
          <h2 id="featured-heading">${escapeHtml(t('home.featured'))}</h2>
          <p class="section-subtitle" id="home-featured-subtitle">${escapeHtml(t('home.featuredSub'))}</p>
        </div>
        <a href="#/games" id="home-featured-all-link" class="btn btn--ghost btn--sm">
          <span>${escapeHtml(t('home.allGamesLink'))}</span>
        </a>
      </div>
      <div class="grid-games animate-fade-up" id="home-featured-grid">
        ${featuredGames.map((g, idx) => renderGameCard(g, { eager: idx < 4 })).join('')}
      </div>
    </section>

    <section class="section-block--compact reveal-fade-up" aria-labelledby="brain-picks-heading">
      <div class="section-header">
        <div class="section-header__copy">
          <h2 id="brain-picks-heading">${escapeHtml(t('home.brainPicks'))}</h2>
          <p class="section-subtitle">${escapeHtml(t('home.brainPicksSub'))}</p>
        </div>
        <a href="#/brain-training" class="btn btn--ghost btn--sm">
          <span>${escapeHtml(t('nav.brain'))}</span>
          ${iconSvg('arrowRight', 15)}
        </a>
      </div>
      <div class="grid-games">
        ${brainDrills.map((g) => renderGameCard(g)).join('')}
      </div>
    </section>

    <section class="section-block--compact reveal-fade-up" aria-labelledby="multi-picks-heading">
      <div class="section-header">
        <div class="section-header__copy">
          <h2 id="multi-picks-heading">${escapeHtml(t('home.multiPicks'))}</h2>
          <p class="section-subtitle">${escapeHtml(t('home.multiPicksSub'))}</p>
        </div>
        <a href="#/multiplayer" class="btn btn--ghost btn--sm">
          <span>${escapeHtml(t('nav.arena'))}</span>
          ${iconSvg('arrowRight', 15)}
        </a>
      </div>
      <div class="grid-games">
        ${tabletopVersus.map((g) => renderGameCard(g)).join('')}
      </div>
    </section>

    <section class="section-block--compact reveal-zoom-in" aria-label="${escapeHtml(t('home.playPass'))}">
      <div class="flip-card-3d" id="home-playpass-flip" data-flip-card="true">
        <div class="flip-card-3d__inner">
          <div class="club-card flip-card-3d__face flip-card-3d__face--front">
            <div class="club-card__left">
              <div class="club-card__identity">
                ${getAvatarSvg(profile.avatarId, 'avatar--lg')}
                <div style="min-width:0;">
                  <span class="eyebrow">${escapeHtml(t('home.playPass'))}</span>
                  <h2 class="card-h3" style="margin-top:2px;">${escapeHtml(profile.username)} &middot; Level ${levelInfo.level}</h2>
                  <p style="font-size:0.84rem;color:var(--ink-secondary);margin-top:3px;">
                    ${isId ? 'Lencana terbaru:' : 'Latest badge:'} <strong>${escapeHtml(latestAchObj ? latestAchObj.title : (isId ? 'Selesaikan 1 game untuk membuka' : 'Complete any game to unlock'))}</strong>
                  </p>
                </div>
              </div>

              <div class="xp-bar">
                <div class="xp-bar__meta">
                  <span>Level ${levelInfo.level} ${isId ? 'Progres' : 'Progress'}</span>
                  <span>${levelInfo.current} / ${levelInfo.needed} XP</span>
                </div>
                <div class="xp-bar__track"><div class="xp-bar__fill" style="width:${levelInfo.pct}%;"></div></div>
              </div>

              <div class="club-card__metrics">
                <div class="snapshot-stat">
                  <span class="snapshot-stat__label">${isId ? 'Total Main' : 'Games Played'}</span>
                  <span class="snapshot-stat__value" data-counter="${stats.totalGames}">${formatNumber(stats.totalGames)}</span>
                </div>
                <div class="snapshot-stat">
                  <span class="snapshot-stat__label">${isId ? 'Rasio Menang' : 'Win Rate'}</span>
                  <span class="snapshot-stat__value" data-counter="${winRate}" data-counter-decimals="1" data-counter-suffix="%">${winRate}%</span>
                </div>
                <div class="snapshot-stat">
                  <span class="snapshot-stat__label">${isId ? 'Rekor Streak' : 'Best Streak'}</span>
                  <span class="snapshot-stat__value" data-counter="${stats.bestStreak || 0}" data-counter-suffix="d">${stats.bestStreak || 0}d</span>
                </div>
              </div>
            </div>

            <div class="club-card__right">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
                <div>
                  <span class="eyebrow">${isId ? 'Streak Main' : 'Play Streak'}</span>
                  <h3 class="card-h3 tabular-nums" style="margin-top:2px;">${activeStreak} ${isId ? 'Hari Aktif' : `Day${activeStreak === 1 ? '' : 's'} Active`}</h3>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="btn btn--secondary btn--sm" data-flip-trigger aria-pressed="false">
                    ${iconSvg('refresh', 14)}
                    <span>${escapeHtml(t('ui.flipCard'))}</span>
                  </button>
                  <a href="#/profile" class="btn btn--ghost btn--sm">${escapeHtml(t('home.manageProfile'))}</a>
                </div>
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
                  ? (isId ? 'Selesaikan minimal 1 game per hari untuk menjaga streak.' : 'Finish any game each day to keep your play streak alive.')
                  : (isId ? 'Selesaikan 1 game hari ini untuk memulai streak kalender.' : 'Finish any game today to start your calendar streak.')}
              </p>
            </div>
          </div>

          <div class="club-card flip-card-3d__face flip-card-3d__face--back">
            <div class="club-card__left">
              <span class="eyebrow">${isId ? 'RINGKASAN KOLEKSI & PENCAPAIAN' : 'COLLECTION & MILESTONES'}</span>
              <h3 class="card-h3">${achievements.length} / ${ACHIEVEMENTS_LIST.length} ${isId ? 'Pencapaian Terbuka' : 'Achievements Unlocked'}</h3>
              <p style="color:var(--ink-secondary);font-size:0.88rem;">
                ${isId
                  ? `Kamu menyimpan ${favCount} game di Dek Favorit dan mengumpulkan ${formatNumber(profile.totalXp || 0)} total XP.`
                  : `You have ${favCount} game${favCount === 1 ? '' : 's'} pinned in your Saved Deck and ${formatNumber(profile.totalXp || 0)} lifetime XP.`}
              </p>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="button" class="btn btn--primary btn--sm" data-open-favorites="true">
                  ${iconSvg('bookmarkFilled', 14)}
                  <span>${escapeHtml(t('ui.favoritesTitle'))} (${favCount})</span>
                </button>
                <a href="#/leaderboard" class="btn btn--secondary btn--sm">${escapeHtml(t('nav.leaderboard'))}</a>
              </div>
            </div>
            <div class="club-card__right" style="align-items:flex-end;justify-content:center;">
              <button type="button" class="btn btn--secondary" data-flip-trigger aria-pressed="false">
                ${iconSvg('arrowLeft', 15)}
                <span>${escapeHtml(t('play.back'))}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;

  return {
    html,
    onMount(container) {
      let activeCategory = 'all';

      container.querySelector('#home-surprise-btn')?.addEventListener('click', () => {
        const pick = GAMES_CATALOG[Math.floor(Math.random() * GAMES_CATALOG.length)];
        if (pick) navigateTo(pick.route.replace(/^#/, ''));
      });

      const marqueeEl = container.querySelector('#home-marquee');
      const marqueeBtn = container.querySelector('#home-marquee-toggle');
      marqueeBtn?.addEventListener('click', () => {
        const paused = marqueeEl?.classList.toggle('is-paused');
        const nextLabel = paused ? t('ui.resumeMarquee') : t('ui.pauseMarquee');
        marqueeBtn.setAttribute('aria-label', nextLabel);
        marqueeBtn.setAttribute('title', nextLabel);
        marqueeBtn.innerHTML = iconSvg(paused ? 'play' : 'pause', 15);
      });

      container.querySelectorAll('[data-marquee-qv]').forEach((chip) => {
        chip.addEventListener('click', () => {
          const g = getGameById(chip.getAttribute('data-marquee-qv'));
          if (g) openGameQuickView(g);
        });
      });

      const featuredGrid = container.querySelector('#home-featured-grid');
      const featuredHeading = container.querySelector('#featured-heading');
      const featuredSub = container.querySelector('#home-featured-subtitle');
      const allLink = container.querySelector('#home-featured-all-link');
      const catButtons = container.querySelectorAll('[data-home-cat]');

      const renderFeaturedList = (catId) => {
        if (!featuredGrid) return;
        const list = catId === 'all'
          ? featuredGames
          : GAMES_CATALOG.filter((g) => g.category === catId);
        featuredGrid.innerHTML = list.map((g, idx) => renderGameCard(g, { eager: idx < 4 })).join('');
      };

      catButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
          const catId = btn.getAttribute('data-home-cat') || 'all';
          activeCategory = catId;
          catButtons.forEach((b) => {
            const on = b === btn;
            b.classList.toggle('is-active', on);
            b.setAttribute('aria-pressed', on ? 'true' : 'false');
          });
          renderFeaturedList(catId);
          if (featuredHeading) {
            const catMeta = HOME_CATEGORIES.find((c) => c.id === catId);
            featuredHeading.textContent = catId === 'all' ? t('home.featured') : t(catMeta.key);
          }
          if (featuredSub) {
            const count = catId === 'all' ? featuredGames.length : GAMES_CATALOG.filter((g) => g.category === catId).length;
            featuredSub.textContent = catId === 'all'
              ? t('home.featuredSub')
              : (isId ? `Menampilkan ${count} game di kategori ini.` : `Showing ${count} games in this category — tap any tile to play.`);
          }
          if (allLink) {
            allLink.setAttribute('href', catId === 'all' ? '#/games' : `#/games?category=${encodeURIComponent(catId)}`);
          }
        });
      });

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
              feedback.textContent = t('home.warmupSuccess');
            }
          } else if (feedback) {
            feedback.style.color = 'var(--status-danger)';
            feedback.textContent = t('home.warmupTryAgain');
          }
        });
      });

      const pullCleanup = attachPullToRefresh(container, {
        indicatorEl: container.querySelector('#home-pull-indicator'),
        triggerBtn: container.querySelector('#home-refresh-btn'),
        onRefresh: () => new Promise((resolve) => {
          if (featuredGrid) {
            featuredGrid.innerHTML = Array.from({ length: 4 }, renderGameCardSkeleton).join('');
          }
          window.setTimeout(() => {
            renderFeaturedList(activeCategory);
            animateCounters(container);
            showToast({ message: isId ? 'Daftar game diperbarui.' : 'Feed refreshed.', type: 'info', duration: 1600 });
            resolve();
          }, 260);
        })
      });

      return () => pullCleanup?.();
    }
  };
}
