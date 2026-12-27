import { getTrophyIllustrationSvg } from '../../components/game-art.js';
import { showToast } from '../../components/toast.js';
import { ensureGuestProfile, recordCompletedGame } from '../../services/guest.js';
import { escapeHtml, iconSvg } from '../../utils/helpers.js';
import { playTone } from '../../utils/sound.js';

const GLYPH_SHAPES = [
  { id: 'tri', svg: '<polygon points="20,6 34,32 6,32" fill="#EF4444"/>' },
  { id: 'hex', svg: '<polygon points="20,5 33,12 33,28 20,35 7,28 7,12" fill="#10B981"/>' },
  { id: 'ring', svg: '<circle cx="20" cy="20" r="12" stroke="#0EA5E9" stroke-width="5" fill="none"/>' },
  { id: 'star', svg: '<polygon points="20,4 24,15 36,15 26,22 30,34 20,27 10,34 14,22 4,15 16,15" fill="#FACC15" stroke="#0F172A" stroke-width="1.5"/>' },
  { id: 'box', svg: '<rect x="8" y="8" width="24" height="24" rx="5" fill="#7C3AED"/>' },
  { id: 'dia', svg: '<polygon points="20,4 36,20 20,36 4,20" fill="#2563EB"/>' },
  { id: 'cross', svg: '<path d="M16 6h8v10h10v8H24v10h-8V24H6v-8h10z" fill="#F97316"/>' },
  { id: 'arch', svg: '<path d="M8 32V20a12 12 0 0 1 24 0v12H8z" fill="#14B8A6"/>' }
];

const PACE_MS = { relaxed: 820, standard: 520, snappy: 300 };

export function mountMemoryGame(container, { game, isBattle = false, roomConfig = null, shellControl = null, onFinish } = {}) {
  const profile = ensureGuestProfile();
  const botPeer = roomConfig?.players?.find((p) => p.isBot) || null;
  const botName = botPeer?.username || 'AI Rival';
  const botDelay = PACE_MS[roomConfig?.aiPace] || PACE_MS.standard;

  let opponentMode = roomConfig?.opponentMode === 'local' ? 'local' : 'bot';
  let state = null;
  let lockTimeout = null;
  let botTimeout = null;

  const clearTimers = () => {
    if (lockTimeout) window.clearTimeout(lockTimeout);
    if (botTimeout) window.clearTimeout(botTimeout);
    lockTimeout = null;
    botTimeout = null;
  };

  const initMatch = (nextMode = opponentMode) => {
    clearTimers();
    opponentMode = nextMode;
    shellControl?.markFinished?.(false);
    const deck = [...GLYPH_SHAPES, ...GLYPH_SHAPES]
      .map((item, idx) => ({ ...item, uid: idx, revealed: false, matched: false }))
      .sort(() => Math.random() - 0.5);

    state = {
      cards: deck,
      flipped: [],
      moves: 0,
      turn: 0, // 0 = Player 1, 1 = AI or Player 2
      scores: [0, 0],
      locked: false,
      done: false,
      startedAt: Date.now()
    };
    render();
  };

  const finishGame = () => {
    clearTimers();
    state.done = true;
    shellControl?.markFinished?.(true);
    const isTie = isBattle && state.scores[0] === state.scores[1];
    const won = isBattle ? state.scores[0] > state.scores[1] : true;
    playTone(won ? 'win' : 'tap');
    const durationSec = Math.max(5, Math.round((Date.now() - state.startedAt) / 1000));
    const score = isBattle ? state.scores[0] * 120 : Math.max(150, 900 - state.moves * 22);

    const summary = recordCompletedGame({
      gameId: game.id,
      gameTitle: game.title,
      category: game.category,
      mode: isBattle ? (opponentMode === 'local' ? 'Local 2P Duel' : '2P vs AI') : 'Solo Memory',
      result: isTie ? 'draw' : won ? 'win' : 'loss',
      score,
      xpEarned: won ? game.xpBase : isTie ? 40 : 25,
      durationSec
    });
    summary.newlyUnlocked.forEach((ach) => showToast({ message: `Achievement Unlocked: ${ach.title}`, type: 'info' }));
    if (typeof onFinish === 'function') onFinish();
    render();
  };

  const flipCard = (idx) => {
    if (state.locked || state.done) return;
    const card = state.cards[idx];
    if (!card || card.revealed || card.matched) return;

    card.revealed = true;
    state.flipped.push(idx);
    playTone('tap');
    render();

    if (state.flipped.length < 2) return;

    state.moves += 1;
    state.locked = true;
    const [aIdx, bIdx] = state.flipped;
    const cardA = state.cards[aIdx];
    const cardB = state.cards[bIdx];

    if (cardA.id === cardB.id) {
      cardA.matched = true;
      cardB.matched = true;
      state.scores[state.turn] += 1;
      state.flipped = [];
      state.locked = false;
      playTone('success');

      if (state.cards.every((c) => c.matched)) {
        finishGame();
        return;
      }
      render();
      if (isBattle && opponentMode === 'bot' && state.turn === 1) scheduleBotMove();
    } else {
      lockTimeout = window.setTimeout(() => {
        cardA.revealed = false;
        cardB.revealed = false;
        state.flipped = [];
        state.locked = false;
        if (isBattle) state.turn = state.turn === 0 ? 1 : 0;
        render();
        if (isBattle && opponentMode === 'bot' && state.turn === 1) scheduleBotMove();
      }, 650);
    }
  };

  const scheduleBotMove = () => {
    clearTimers();
    if (!state || state.done || state.turn !== 1 || opponentMode !== 'bot') return;
    botTimeout = window.setTimeout(() => {
      const hidden = state.cards.map((c, i) => (!c.matched && !c.revealed ? i : -1)).filter((i) => i !== -1);
      if (hidden.length < 2) return;
      const first = hidden[Math.floor(Math.random() * hidden.length)];
      flipCard(first);
      botTimeout = window.setTimeout(() => {
        const rest = state.cards.map((c, i) => (!c.matched && !c.revealed ? i : -1)).filter((i) => i !== -1);
        if (rest.length) {
          flipCard(rest[Math.floor(Math.random() * rest.length)]);
        }
      }, Math.max(260, Math.round(botDelay * 0.75)));
    }, botDelay);
  };

  const render = () => {
    if (state.done) {
      const isTie = isBattle && state.scores[0] === state.scores[1];
      const won = isBattle ? state.scores[0] >= state.scores[1] : true;
      const heading = !isBattle
        ? 'All Pairs Cleared!'
        : isTie
          ? 'It’s a Tie!'
          : opponentMode === 'local'
            ? (state.scores[0] > state.scores[1] ? `${escapeHtml(profile.username)} Wins!` : 'Player 2 Wins!')
            : (won ? 'Memory Duel Won!' : `${escapeHtml(botName)} Took More Pairs`);

      container.innerHTML = `
        <div class="bento-card" style="max-width:520px;margin-inline:auto;text-align:center;display:flex;flex-direction:column;align-items:center;gap:16px;">
          ${getTrophyIllustrationSvg()}
          <span class="badge ${won ? 'badge--teal' : 'badge--neutral'}">${isBattle ? `${state.scores[0]} — ${state.scores[1]} PAIRS` : `${state.moves} MOVES`}</span>
          <h1 class="section-h2">${heading}</h1>
          <div style="display:flex;gap:12px;">
            <button type="button" class="btn btn--primary" id="mem-replay">${iconSvg('refresh', 16)}<span>Play Again</span></button>
            <a href="#/games" class="btn btn--secondary">Back to Games</a>
          </div>
        </div>
      `;
      container.querySelector('#mem-replay')?.addEventListener('click', () => initMatch(opponentMode));
      return;
    }

    const p2Label = opponentMode === 'local' ? 'Player 2' : botName;

    container.innerHTML = `
      <div style="max-width:520px;margin-inline:auto;display:flex;flex-direction:column;gap:16px;">
        ${isBattle ? `
          <div style="display:flex;gap:8px;width:100%;">
            <button type="button" class="btn btn--sm ${opponentMode === 'bot' ? 'btn--primary' : 'btn--secondary'}" data-mem-mode="bot" style="flex:1;">vs AI</button>
            <button type="button" class="btn btn--sm ${opponentMode === 'local' ? 'btn--primary' : 'btn--secondary'}" data-mem-mode="local" style="flex:1;">Local 2P</button>
          </div>
        ` : ''}

        <div class="arena-hud-bar">
          ${isBattle ? `
            <span class="badge ${state.turn === 0 ? 'badge--navy' : 'badge--neutral'} tabular-nums">${escapeHtml(profile.username)}: ${state.scores[0]}</span>
            <span class="badge ${state.turn === 1 ? 'badge--teal' : 'badge--neutral'} tabular-nums">${escapeHtml(p2Label)}: ${state.scores[1]}</span>
          ` : `
            <span class="badge badge--purple tabular-nums">Pairs: ${state.scores[0]} / 8</span>
            <span class="badge badge--neutral tabular-nums">Moves: ${state.moves}</span>
          `}
          <button type="button" class="btn btn--secondary btn--sm" id="mem-reset">${iconSvg('refresh', 14)}<span>Reset</span></button>
        </div>

        <div class="memory-grid-4x4">
          ${state.cards.map((c, idx) => {
            const open = c.revealed || c.matched;
            const locked = open || (isBattle && opponentMode === 'bot' && state.turn === 1);
            return `
              <button
                type="button"
                class="memory-tile ${c.matched ? 'is-matched' : open ? 'is-revealed' : ''}"
                data-mem-idx="${idx}"
                ${locked ? 'disabled' : ''}
                aria-label="${open ? c.id : `Card ${idx + 1}`}"
              >
                ${open ? `<svg width="40" height="40" viewBox="0 0 40 40">${c.svg}</svg>` : '<span>?</span>'}
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;

    container.querySelectorAll('[data-mem-mode]').forEach((btn) => {
      btn.addEventListener('click', () => initMatch(btn.getAttribute('data-mem-mode')));
    });

    container.querySelectorAll('[data-mem-idx]').forEach((btn) => {
      btn.addEventListener('click', () => flipCard(Number(btn.getAttribute('data-mem-idx'))));
    });
    container.querySelector('#mem-reset')?.addEventListener('click', () => initMatch(opponentMode));
  };

  initMatch(opponentMode);
  return () => clearTimers();
}
