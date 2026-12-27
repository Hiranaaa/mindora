import { getAvatarSvg, getTrophyIllustrationSvg } from '../../components/game-art.js';
import { showToast } from '../../components/toast.js';
import { ensureGuestProfile, recordCompletedGame } from '../../services/guest.js';
import { saveMatchResultRecord } from '../../services/supabase.js';
import { escapeHtml, formatNumber, iconSvg } from '../../utils/helpers.js';
import { navigateTo } from '../../utils/router.js';
import { playTone } from '../../utils/sound.js';

export const QUIZ_BANK = [
  {
    cat: 'LOGIC & GEOMETRY',
    q: 'What is the exact sum of interior angles inside any quadrilateral?',
    options: ['180 degrees', '360 degrees', '270 degrees', '540 degrees'],
    answer: 1
  },
  {
    cat: 'COMPUTING',
    q: 'In binary, what decimal value does 10110 represent?',
    options: ['18', '20', '22', '26'],
    answer: 2
  },
  {
    cat: 'SCIENCE',
    q: 'Which planet in our Solar System rotates on its side at roughly a 98-degree tilt?',
    options: ['Neptune', 'Saturn', 'Uranus', 'Mars'],
    answer: 2
  },
  {
    cat: 'BOARD STRATEGY',
    q: 'How many total squares are on a standard Chess board?',
    options: ['48', '56', '64', '72'],
    answer: 2
  },
  {
    cat: 'GEOGRAPHY',
    q: 'Which strait separates Asia from North America?',
    options: ['Strait of Malacca', 'Bering Strait', 'Strait of Gibraltar', 'Bosporus Strait'],
    answer: 1
  },
  {
    cat: 'NUMBER SENSE',
    q: 'What is the only even prime number?',
    options: ['0', '2', '4', '6'],
    answer: 1
  },
  {
    cat: 'COGNITIVE SCIENCE',
    q: 'The interference between reading a color word and naming its ink color is known as what?',
    options: ['Stroop Effect', 'Flynn Effect', 'Placebo Shift', 'Zeigarnik Loop'],
    answer: 0
  },
  {
    cat: 'WORLD CULTURE',
    q: 'Which ancient board game uses black and white stones on a 19×19 grid of intersections?',
    options: ['Backgammon', 'Shogi', 'Go (Weiqi)', 'Mancala'],
    answer: 2
  },
  {
    cat: 'PHYSICS',
    q: 'What SI unit is used to measure electrical resistance?',
    options: ['Volt', 'Ampere', 'Ohm', 'Watt'],
    answer: 2
  },
  {
    cat: 'LOGIC PUZZLES',
    q: 'In a standard 9×9 Sudoku puzzle, what is the sum of digits 1 through 9 in any single row?',
    options: ['36', '42', '45', '54'],
    answer: 2
  },
  {
    cat: 'BOARD STRATEGY',
    q: 'In Chess, which piece can leap over other pieces on the board?',
    options: ['Bishop', 'Rook', 'Knight', 'Queen'],
    answer: 2
  },
  {
    cat: 'SCIENCE',
    q: 'Which chemical element has the symbol Au on the periodic table?',
    options: ['Silver', 'Gold', 'Argon', 'Aluminum'],
    answer: 1
  },
  {
    cat: 'GEOGRAPHY',
    q: 'Which archipelago nation spans more than 17,000 islands across the equator?',
    options: ['Philippines', 'Japan', 'Indonesia', 'Maldives'],
    answer: 2
  },
  {
    cat: 'NUMBER SENSE',
    q: 'What is the square root of 144?',
    options: ['11', '12', '13', '14'],
    answer: 1
  },
  {
    cat: 'COMPUTING',
    q: 'How many bits make up one standard byte?',
    options: ['4', '8', '16', '32'],
    answer: 1
  },
  {
    cat: 'HISTORY',
    q: 'The classic board game Ludo evolved from which ancient Indian cross-and-circle game?',
    options: ['Senet', 'Pachisi', 'Chaturanga', 'Nine Men’s Morris'],
    answer: 1
  },
  {
    cat: 'ASTRONOMY',
    q: 'Approximately how long does sunlight take to travel from the Sun to Earth?',
    options: ['8 seconds', '8 minutes', '80 minutes', '8 hours'],
    answer: 1
  },
  {
    cat: 'LANGUAGE',
    q: 'What do you call a word or phrase that reads the same forwards and backwards, like "LEVEL"?',
    options: ['Anagram', 'Palindrome', 'Homonym', 'Acronym'],
    answer: 1
  },
  {
    cat: 'CARD GAMES',
    q: 'In a standard deck of 52 playing cards, how many cards belong to each suit?',
    options: ['10', '12', '13', '14'],
    answer: 2
  },
  {
    cat: 'LOGIC & GEOMETRY',
    q: 'How many edges does a cube have?',
    options: ['6', '8', '12', '16'],
    answer: 2
  }
];

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const DEFAULT_BOTS = [
  { id: 'npc-n', name: 'Nadia-902', avatarId: 'avatar-02' },
  { id: 'npc-k', name: 'Kian-112', avatarId: 'avatar-07' },
  { id: 'npc-m', name: 'Mira-204', avatarId: 'avatar-08' }
];

export function mountQuizBattle(container, { game, roomConfig = null, shellControl = null, onFinish } = {}) {
  const profile = ensureGuestProfile();
  const roundDuration = Math.max(8, Number(roomConfig?.turnTimer) || 12);
  const lobbyBots = (roomConfig?.players || []).filter((p) => p.isBot);
  const resolvedBots = [0, 1, 2].map((i) => ({
    id: lobbyBots[i]?.id || DEFAULT_BOTS[i].id,
    name: lobbyBots[i]?.username || DEFAULT_BOTS[i].name,
    avatarId: lobbyBots[i]?.avatarId || DEFAULT_BOTS[i].avatarId,
    score: 0,
    isHuman: false
  }));

  let state = null;
  let timer = null;
  let nextTimeout = null;

  shellControl?.hideTimer?.();

  const clearTimers = () => {
    if (timer) window.clearInterval(timer);
    if (nextTimeout) window.clearTimeout(nextTimeout);
    timer = null;
    nextTimeout = null;
  };

  const initMatch = () => {
    clearTimers();
    shellControl?.markFinished?.(false);
    const questions = [...QUIZ_BANK].sort(() => Math.random() - 0.5).slice(0, 10);
    state = {
      questions,
      roundIdx: 0,
      timeLeft: roundDuration,
      selectedIdx: null,
      revealed: false,
      botPicks: [],
      players: [
        { id: profile.id, name: profile.username, avatarId: profile.avatarId, score: 0, isHuman: true },
        ...resolvedBots.map((b) => ({ ...b, score: 0 }))
      ],
      startedAt: Date.now(),
      done: false,
      lastMatchId: null
    };
    startRoundTimer();
    render();
  };

  const startRoundTimer = () => {
    clearTimers();
    state.timeLeft = roundDuration;
    state.selectedIdx = null;
    state.revealed = false;
    state.botPicks = [];

    timer = window.setInterval(() => {
      if (!state || state.done || state.revealed) return;
      state.timeLeft -= 1;
      const tEl = container.querySelector('#quiz-timer-val');
      const barEl = container.querySelector('#quiz-bar-fill');
      if (tEl) tEl.textContent = `${String(state.timeLeft).padStart(2, '0')}s`;
      if (barEl) barEl.style.width = `${Math.round((state.timeLeft / roundDuration) * 100)}%`;

      if (state.timeLeft <= 0) {
        lockRound(-1);
      }
    }, 1000);
  };

  const lockRound = (playerChoice) => {
    if (state.revealed) return;
    clearTimers();
    state.selectedIdx = playerChoice;
    state.revealed = true;

    const q = state.questions[state.roundIdx];
    const speedBonus = Math.max(0, Math.round((state.timeLeft / roundDuration) * 140));

    if (playerChoice === q.answer) {
      state.players[0].score += 100 + speedBonus;
      playTone('success');
    } else {
      playTone(playerChoice === -1 ? 'tap' : 'error');
    }

    state.botPicks = state.players.slice(1).map((bot, idx) => {
      const smartChance = idx === 0 ? 0.72 : idx === 1 ? 0.62 : 0.54;
      const correct = Math.random() < smartChance;
      const choice = correct ? q.answer : (q.answer + 1 + Math.floor(Math.random() * 3)) % 4;
      if (choice === q.answer) {
        bot.score += 100 + Math.floor(Math.random() * 115);
      }
      return { id: bot.id, avatarId: bot.avatarId, choice };
    });

    render();

    nextTimeout = window.setTimeout(() => {
      if (state.roundIdx + 1 >= state.questions.length) {
        finishMatch();
      } else {
        state.roundIdx += 1;
        startRoundTimer();
        render();
      }
    }, 1450);
  };

  const finishMatch = () => {
    clearTimers();
    state.done = true;
    shellControl?.markFinished?.(true);
    const sorted = [...state.players].sort((a, b) => b.score - a.score);
    const rank = sorted.findIndex((p) => p.isHuman) + 1;
    const won = rank === 1;
    playTone(won ? 'win' : 'tap');

    const durationSec = Math.max(15, Math.round((Date.now() - state.startedAt) / 1000));
    const xpEarned = won ? game.xpBase : rank === 2 ? 50 : 30;

    const summary = recordCompletedGame({
      gameId: 'quiz-battle',
      gameTitle: game.title,
      category: game.category,
      mode: '4P Trivia Arena',
      result: won ? 'win' : 'loss',
      score: state.players[0].score,
      xpEarned,
      durationSec
    });

    const matchRecord = saveMatchResultRecord({
      gameId: 'quiz-battle',
      gameTitle: game.title,
      mode: '4P Trivia Arena',
      outcome: won ? '1st Place — Quiz Champion!' : `Finished #${rank} of 4`,
      scoreLabel: `${formatNumber(state.players[0].score)} pts`,
      durationSec,
      xpEarned,
      standings: sorted.map((p, idx) => ({
        rank: idx + 1,
        name: p.name,
        score: `${formatNumber(p.score)} pts`,
        isUser: p.isHuman
      }))
    });

    state.lastMatchId = matchRecord.matchId;
    summary.newlyUnlocked.forEach((ach) => {
      showToast({ message: `Achievement Unlocked: ${ach.title}`, type: 'info' });
    });
    if (typeof onFinish === 'function') onFinish();
    render();
  };

  const handleKeydown = (e) => {
    if (!state || state.done || state.revealed) return;
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target?.tagName)) return;
    if (['1', '2', '3', '4'].includes(e.key)) {
      e.preventDefault();
      lockRound(Number(e.key) - 1);
    }
  };

  const render = () => {
    const sorted = [...state.players].sort((a, b) => b.score - a.score);

    if (state.done) {
      const winner = sorted[0];
      container.innerHTML = `
        <div class="bento-card" style="max-width:580px;margin-inline:auto;text-align:center;display:flex;flex-direction:column;align-items:center;gap:18px;">
          ${getTrophyIllustrationSvg()}
          <span class="badge ${winner.isHuman ? 'badge--teal' : 'badge--neutral'}">ARENA COMPLETE</span>
          <h1 class="section-h2">${winner.isHuman ? '1st Place Victory!' : `${escapeHtml(winner.name)} Leads the Table`}</h1>
          <div style="width:100%;display:flex;flex-direction:column;gap:8px;text-align:left;">
            ${sorted.map((p, idx) => `
              <div class="lobby-seat" style="${p.isHuman ? 'border-color:var(--brand-primary);background:var(--brand-primary-soft);' : ''}">
                <div class="lobby-seat__info">
                  <strong class="tabular-nums">#${idx + 1}</strong>
                  ${getAvatarSvg(p.avatarId, 'avatar--sm')}
                  <strong>${escapeHtml(p.name)}</strong>
                </div>
                <strong class="tabular-nums">${formatNumber(p.score)} pts</strong>
              </div>
            `).join('')}
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;">
            <button type="button" class="btn btn--primary" id="quiz-replay">${iconSvg('refresh', 16)}<span>Play Again</span></button>
            ${state.lastMatchId ? `<button type="button" class="btn btn--secondary" id="quiz-full-res">Match Summary</button>` : ''}
          </div>
        </div>
      `;
      container.querySelector('#quiz-replay')?.addEventListener('click', initMatch);
      container.querySelector('#quiz-full-res')?.addEventListener('click', () => navigateTo(`/multiplayer/results/${state.lastMatchId}`));
      return;
    }

    const q = state.questions[state.roundIdx];
    const barPct = Math.round((state.timeLeft / roundDuration) * 100);

    container.innerHTML = `
      <div class="arena-split">
        <div style="display:flex;flex-direction:column;gap:16px;">
          <div class="arena-hud-bar">
            <span class="badge badge--teal tabular-nums">Round ${state.roundIdx + 1} / ${state.questions.length}</span>
            <span class="eyebrow" style="color:var(--accent-multi-text);">${escapeHtml(q.cat)}</span>
            <span class="timer-badge" id="quiz-timer-val">${String(state.timeLeft).padStart(2, '0')}s</span>
          </div>

          <div class="xp-bar__track" style="height:10px;">
            <div id="quiz-bar-fill" style="height:100%;width:${barPct}%;background-color:var(--accent-multi);border-radius:999px;transition:width 300ms linear;"></div>
          </div>

          <div class="bento-card" style="padding:28px;">
            <h1 class="section-h2" style="font-size:clamp(1.25rem,2.5vw,1.65rem);">${escapeHtml(q.q)}</h1>
          </div>

          <div style="display:flex;flex-direction:column;gap:10px;">
            ${q.options.map((opt, idx) => {
              let cls = '';
              if (state.revealed) {
                if (idx === q.answer) cls = 'is-correct';
                else if (idx === state.selectedIdx) cls = 'is-wrong';
              }
              const botsHere = state.revealed
                ? state.botPicks.filter((b) => b.choice === idx).map((b) => getAvatarSvg(b.avatarId, 'avatar--sm')).join('')
                : '';

              return `
                <button type="button" class="answer-tile ${cls}" data-quiz-opt="${idx}" ${state.revealed ? 'disabled' : ''}>
                  <div style="display:flex;align-items:center;gap:12px;">
                    <span class="keycap-hint">${OPTION_LETTERS[idx]}</span>
                    <span>${escapeHtml(opt)}</span>
                  </div>
                  <div style="display:flex;gap:4px;">${botsHere}</div>
                </button>
              `;
            }).join('')}
          </div>
        </div>

        <aside class="arena-panel">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <p class="eyebrow">Live Scoreboard</p>
            <span class="badge badge--neutral">AI Table</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${sorted.map((p, idx) => `
              <div class="lobby-seat" style="${p.isHuman ? 'border-color:var(--brand-primary);background:var(--brand-primary-soft);' : ''}">
                <div class="lobby-seat__info">
                  <strong class="tabular-nums">#${idx + 1}</strong>
                  ${getAvatarSvg(p.avatarId, 'avatar--sm')}
                  <strong style="font-size:0.875rem;">${escapeHtml(p.name)}</strong>
                </div>
                <strong class="tabular-nums" style="font-size:0.9rem;">${formatNumber(p.score)}</strong>
              </div>
            `).join('')}
          </div>
          <button type="button" class="btn btn--secondary btn--sm btn--full" id="quiz-restart-btn">
            ${iconSvg('refresh', 14)}<span>Restart Quiz</span>
          </button>
        </aside>
      </div>
    `;

    container.querySelectorAll('[data-quiz-opt]').forEach((btn) => {
      btn.addEventListener('click', () => lockRound(Number(btn.getAttribute('data-quiz-opt'))));
    });
    container.querySelector('#quiz-restart-btn')?.addEventListener('click', initMatch);
  };

  initMatch();
  document.addEventListener('keydown', handleKeydown);

  return () => {
    clearTimers();
    document.removeEventListener('keydown', handleKeydown);
  };
}
