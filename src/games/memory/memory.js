import { getTrophyIllustrationSvg } from '../../components/game-art.js';
import { showToast } from '../../components/toast.js';
import { ensureGuestProfile, recordCompletedGame } from '../../services/guest.js';
import { escapeHtml, formatNumber, iconSvg } from '../../utils/helpers.js';
import { playTone } from '../../utils/sound.js';

const GLYPH_SHAPES = [
  { id: 'tri', svg: '<polygon points="20,6 34,32 6,32" fill="#7255D9"/>' },
  { id: 'hex', svg: '<polygon points="20,5 33,12 33,28 20,35 7,28 7,12" fill="#253C78"/>' },
  { id: 'ring', svg: '<circle cx="20" cy="20" r="12" stroke="#249FA0" stroke-width="5" fill="none"/>' },
  { id: 'star', svg: '<polygon points="20,4 24,15 36,15 26,22 30,34 20,27 10,34 14,22 4,15 16,15" fill="#F4C85C"/>' },
  { id: 'box', svg: '<rect x="8" y="8" width="24" height="24" rx="5" fill="#F6A9BD" stroke="#20233A" stroke-width="2"/>' },
  { id: 'dia', svg: '<polygon points="20,4 36,20 20,36 4,20" fill="#31BFC0"/>' },
  { id: 'cross', svg: '<path d="M16 6h8v10h10v8H24v10h-8V24H6v-8h10z" fill="#253C78"/>' },
  { id: 'arch', svg: '<path d="M8 32V20a12 12 0 0 1 24 0v12H8z" fill="#7255D9"/>' }
];

export function mountMemoryGame(container, { game, isBattle = false, onFinish } = {}) {
  const profile = ensureGuestProfile();
  let state = null;
  let lockTimeout = null;
  let botTimeout = null;

  const clearTimers = () => {
    if (lockTimeout) window.clearTimeout(lockTimeout);
    if (botTimeout) window.clearTimeout(botTimeout);
    lockTimeout = null;
    botTimeout = null;
  };

  const initMatch = () => {
    clearTimers();
    const deck = [...GLYPH_SHAPES, ...GLYPH_SHAPES]
      .map((item, idx) => ({ ...item, uid: idx, revealed: false, matched: false }))
      .sort(() => Math.random() - 0.5);

    state = {
      cards: deck,
      flipped: [],
      moves: 0,
      turn: 0, // 0 = guest, 1 = bot (only used in isBattle)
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
    const won = isBattle ? state.scores[0] >= state.scores[1] : true;
    playTone(won ? 'win' : 'tap');
    const durationSec = Math.max(5, Math.round((Date.now() - state.startedAt) / 1000));
    const score = isBattle ? state.scores[0] * 120 : Math.max(150, 900 - state.moves * 22);

    const summary = recordCompletedGame({
      gameId: game.id,
      gameTitle: game.title,
      category: game.category,
      mode: isBattle ? '2P Memory Duel' : 'Solo Memory',
      result: won ? 'win' : 'loss',
      score,
      xpEarned: won ? game.xpBase : 25,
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
      if (isBattle && state.turn === 1) scheduleBotMove();
    } else {
      lockTimeout = window.setTimeout(() => {
        cardA.revealed = false;
        cardB.revealed = false;
        state.flipped = [];
        state.locked = false;
        if (isBattle) state.turn = state.turn === 0 ? 1 : 0;
        render();
        if (isBattle && state.turn === 1) scheduleBotMove();
      }, 650);
    }
  };

  const scheduleBotMove = () => {
    clearTimers();
    if (!state || state.done || state.turn !== 1) return;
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
      }, 420);
    }, 520);
  };

  const render = () => {
    if (state.done) {
      const won = isBattle ? state.scores[0] >= state.scores[1] : true;
      container.innerHTML = `
        <div class="bento-card" style="max-width:520px;margin-inline:auto;text-align:center;display:flex;flex-direction:column;align-items:center;gap:16px;">
          ${getTrophyIllustrationSvg()}
          <span class="badge ${won ? 'badge--teal' : 'badge--neutral'}">${isBattle ? `${state.scores[0]} — ${state.scores[1]} PAIRS` : `${state.moves} MOVES`}</span>
          <h1 class="section-h2">${isBattle ? (won ? 'Memory Duel Won!' : 'Bot Took More Pairs') : 'All Pairs Cleared!'}</h1>
          <div style="display:flex;gap:12px;">
            <button type="button" class="btn btn--primary" id="mem-replay">${iconSvg('refresh', 16)}<span>Play Again</span></button>
            <a href="#/games" class="btn btn--secondary">Back to Games</a>
          </div>
        </div>
      `;
      container.querySelector('#mem-replay')?.addEventListener('click', initMatch);
      return;
    }

    container.innerHTML = `
      <div style="max-width:520px;margin-inline:auto;display:flex;flex-direction:column;gap:18px;">
        <div class="arena-hud-bar">
          ${isBattle ? `
            <span class="badge ${state.turn === 0 ? 'badge--navy' : 'badge--neutral'} tabular-nums">${escapeHtml(profile.username)}: ${state.scores[0]}</span>
            <span class="badge ${state.turn === 1 ? 'badge--teal' : 'badge--neutral'} tabular-nums">Bot: ${state.scores[1]}</span>
          ` : `
            <span class="badge badge--purple tabular-nums">Pairs: ${state.scores[0]} / 8</span>
            <span class="badge badge--neutral tabular-nums">Moves: ${state.moves}</span>
          `}
          <button type="button" class="btn btn--secondary btn--sm" id="mem-reset">${iconSvg('refresh', 14)}<span>Reset</span></button>
        </div>

        <div class="memory-grid-4x4">
          ${state.cards.map((c, idx) => {
            const open = c.revealed || c.matched;
            return `
              <button
                type="button"
                class="memory-tile ${c.matched ? 'is-matched' : open ? 'is-revealed' : ''}"
                data-mem-idx="${idx}"
                ${open || (isBattle && state.turn === 1) ? 'disabled' : ''}
                aria-label="${open ? c.id : `Card ${idx + 1}`}"
              >
                ${open ? `<svg width="40" height="40" viewBox="0 0 40 40">${c.svg}</svg>` : '<span>?</span>'}
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;

    container.querySelectorAll('[data-mem-idx]').forEach((btn) => {
      btn.addEventListener('click', () => flipCard(Number(btn.getAttribute('data-mem-idx'))));
    });
    container.querySelector('#mem-reset')?.addEventListener('click', initMatch);
  };

  initMatch();
  return () => clearTimers();
}
