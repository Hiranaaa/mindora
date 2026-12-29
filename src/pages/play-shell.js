import { openConfirmModal, openGameRulesModal } from '../components/modal.js';
import { mountChessGame } from '../games/chess/chess.js';
import { mountLudoGame } from '../games/ludo/ludo.js';
import { mountMathChallenge } from '../games/math/math.js';
import { mountCheckers, mountConnectFour, mountTicTacToe } from '../games/memory/board-classics.js';
import {
  mountAttentionChallenge,
  mountQuestionSeries,
  mountReactionTest,
  mountSpotDifference,
  mountVisualSearch,
  mountWordScramble
} from '../games/memory/brain-drills.js';
import { mountMemoryGame } from '../games/memory/memory.js';
import { mountTypingRace } from '../games/typing/typing.js';
import { mountQuizBattle } from '../games/quiz/quiz.js';
import { mountSudokuGame } from '../games/sudoku/sudoku.js';
import { mountUnoGame } from '../games/uno/uno.js';
import { getLanguage, t } from '../services/i18n.js';
import { getSettings } from '../services/storage.js';
import { getRoomByCode } from '../services/supabase.js';
import { getGameById } from '../utils/constants.js';
import { escapeHtml, formatTime, iconSvg } from '../utils/helpers.js';
import { navigateTo } from '../utils/router.js';
import { setSoundProfile } from '../utils/sound.js';

function resolveGameMounter(slug) {
  switch (slug) {
    case 'chess':
      return mountChessGame;
    case 'uno-2v2':
      return (el, opts) => mountUnoGame(el, { ...opts, teamMode: true });
    case 'uno':
      return (el, opts) => mountUnoGame(el, { ...opts, teamMode: false });
    case 'sudoku':
      return mountSudokuGame;
    case 'ludo':
      return mountLudoGame;
    case 'math-challenge':
      return mountMathChallenge;
    case 'quiz-battle':
      return mountQuizBattle;
    case 'memory-match':
      return (el, opts) => mountMemoryGame(el, { ...opts, isBattle: false });
    case 'memory-battle':
      return (el, opts) => mountMemoryGame(el, { ...opts, isBattle: true });
    case 'typing-race':
      return mountTypingRace;
    case 'tic-tac-toe':
      return mountTicTacToe;
    case 'connect-four':
      return mountConnectFour;
    case 'checkers':
      return mountCheckers;
    case 'reaction-test':
      return mountReactionTest;
    case 'attention-challenge':
      return mountAttentionChallenge;
    case 'visual-search':
      return mountVisualSearch;
    case 'number-sequence':
    case 'iq-logic':
    case 'shape-rotation':
      return mountQuestionSeries;
    case 'word-scramble':
      return mountWordScramble;
    case 'spot-difference':
      return mountSpotDifference;
    default:
      return null;
  }
}

export function renderPlayShellPage({ routeParams, queryParams, onProgressUpdate } = {}) {
  const slug = routeParams?.slug || 'sudoku';
  const game = getGameById(slug);
  const roomCode = queryParams?.get('room');
  const isDaily = queryParams?.get('daily') === '1';

  if (!game) {
    return {
      isPlayShell: false,
      html: `
        <div class="error-state">
          <h1 class="section-h2">Game "${escapeHtml(slug)}" Not Found</h1>
          <p class="error-state__desc">This game identifier is not in the MINDORA catalog.</p>
          <a href="#/games" class="btn btn--primary">Browse Games Library</a>
        </div>
      `
    };
  }

  const roomConfig = roomCode ? getRoomByCode(roomCode) : null;
  const modeLabel = roomCode ? `Table ${roomCode}` : isDaily ? 'Daily Challenge' : game.modeBadge;
  const settings = getSettings();
  const isDark = settings.theme === 'dark';
  const soundOn = settings.soundEnabled !== false;
  const lang = getLanguage();

  const html = `
    <header class="play-topbar">
      <div class="container play-topbar__inner">
        <div class="play-topbar__left">
          <button type="button" class="btn btn--ghost btn--sm play-topbar__back" id="play-back-btn" aria-label="${escapeHtml(t('play.back'))}">
            ${iconSvg('arrowLeft', 18)}
            <span class="play-topbar__back-text">${escapeHtml(t('play.back'))}</span>
          </button>
          <span class="play-topbar__title">${escapeHtml(game.title)}</span>
          <span class="badge badge--navy badge--tech play-topbar__badge">${escapeHtml(modeLabel)}</span>
        </div>

        <div class="play-topbar__right">
          <span class="timer-badge" id="play-shell-timer">${iconSvg('clock', 15)} <span id="play-timer-text">00:00</span></span>
          <button
            type="button"
            class="btn btn--ghost btn--icon"
            id="play-sound-toggle"
            data-toggle-sound="true"
            aria-pressed="${soundOn ? 'true' : 'false'}"
            aria-label="${soundOn ? (lang === 'id' ? 'Matikan Efek Suara' : 'Mute Sound Effects') : (lang === 'id' ? 'Aktifkan Efek Suara' : 'Enable Sound Effects')}"
            title="${soundOn ? (lang === 'id' ? 'Efek Suara: Aktif' : 'Sound Effects: ON') : (lang === 'id' ? 'Efek Suara: Mati' : 'Sound Effects: OFF')}"
          >
            ${iconSvg(soundOn ? 'volumeOn' : 'volumeOff', 18)}
          </button>
          <button
            type="button"
            class="lang-toggle-btn lang-toggle-btn--sm"
            id="play-lang-toggle"
            data-toggle-lang="true"
            aria-label="${lang === 'id' ? 'Switch language to English' : 'Ganti bahasa ke Bahasa Indonesia'}"
            title="${lang === 'id' ? 'Bahasa Indonesia (klik untuk English)' : 'English (click for Bahasa Indonesia)'}"
          >
            ${lang === 'id' ? 'ID' : 'EN'}
          </button>
          <button
            type="button"
            class="btn btn--ghost btn--icon"
            data-toggle-theme="true"
            aria-pressed="${isDark ? 'true' : 'false'}"
            aria-label="${isDark ? 'Switch to Playground Pop Light Mode' : 'Switch to Midnight Console Dark Mode'}"
            title="${isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}"
          >
            ${iconSvg(isDark ? 'sun' : 'moon', 18)}
          </button>
          <button type="button" class="btn btn--ghost btn--icon" id="play-rules-btn" aria-label="${escapeHtml(t('play.howToPlay'))}: ${escapeHtml(game.title)}">
            ${iconSvg('help', 18)}
          </button>
          <a href="#/settings" class="btn btn--ghost btn--icon" aria-label="${escapeHtml(t('nav.settings'))}">
            ${iconSvg('settings', 18)}
          </a>
        </div>
      </div>
    </header>

    <main id="main-content" class="play-stage">
      <div class="container" id="game-mount-root"></div>
    </main>
  `;

  return {
    isPlayShell: true,
    html,
    onMount(container) {
      let seconds = 0;
      let timerPaused = false;
      let timerStopped = false;
      let timerHidden = false;
      let matchFinished = false;

      const timerBadge = container.querySelector('#play-shell-timer');
      const timerEl = container.querySelector('#play-timer-text');

      const shellControl = {
        hideTimer() {
          timerHidden = true;
          if (timerBadge) timerBadge.hidden = true;
        },
        pauseTimer() {
          timerPaused = true;
        },
        resumeTimer() {
          timerPaused = false;
        },
        stopTimer() {
          timerStopped = true;
        },
        markFinished(done = true) {
          matchFinished = Boolean(done);
          if (matchFinished) {
            timerStopped = true;
          } else {
            timerStopped = false;
            timerPaused = false;
            seconds = 0;
            if (!timerHidden && timerEl) timerEl.textContent = formatTime(0);
          }
        }
      };

      const interval = window.setInterval(() => {
        if (timerPaused || timerStopped || matchFinished) return;
        seconds += 1;
        if (!timerHidden && timerEl) timerEl.textContent = formatTime(seconds);
      }, 1000);

      const exitTarget = roomCode
        ? `/multiplayer/lobby/${roomCode}`
        : game.category === 'brain'
          ? '/brain-training'
          : '/games';

      container.querySelector('#play-back-btn')?.addEventListener('click', () => {
        const settings = getSettings();
        if (settings.confirmExit && !matchFinished && seconds > 4) {
          openConfirmModal({
            title: t('play.leaveTitle', { title: game.title }),
            message: t('play.leaveMessage'),
            confirmLabel: t('play.leaveConfirm'),
            cancelLabel: t('play.close'),
            danger: true,
            onConfirm: () => navigateTo(exitTarget)
          });
        } else {
          navigateTo(exitTarget);
        }
      });

      container.querySelector('#play-rules-btn')?.addEventListener('click', () => openGameRulesModal(game));

      const mountRoot = container.querySelector('#game-mount-root');
      const mounter = resolveGameMounter(slug);
      setSoundProfile(game.id);
      let cleanupGame = null;
      if (mountRoot && mounter) {
        cleanupGame = mounter(mountRoot, {
          game,
          isDaily,
          roomCode,
          roomConfig,
          shellControl,
          onFinish: () => {
            if (typeof onProgressUpdate === 'function') onProgressUpdate();
          }
        });
      }

      return () => {
        window.clearInterval(interval);
        setSoundProfile('global');
        if (typeof cleanupGame === 'function') cleanupGame();
      };
    }
  };
}
