import { getTrophyIllustrationSvg } from '../../components/game-art.js';
import { showToast } from '../../components/toast.js';
import { ensureGuestProfile, recordCompletedGame } from '../../services/guest.js';
import { getLanguage, t } from '../../services/i18n.js';
import {
  advanceGameLevelOnWin,
  bindLevelBar,
  getGameLevelState,
  getLevelSpec,
  renderLevelBar,
  renderNextLevelButton,
  setGameLevel
} from '../../services/levels.js';
import { launchConfetti } from '../../utils/fx.js';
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
  { id: 'arch', svg: '<path d="M8 32V20a12 12 0 0 1 24 0v12H8z" fill="#14B8A6"/>' },
  { id: 'moon', svg: '<path d="M26 8a12 12 0 1 0 6 22 10 10 0 0 1-6-22z" fill="#EC4899"/>' },
  { id: 'bolt', svg: '<polygon points="22,4 10,22 19,22 16,36 30,17 21,17" fill="#F59E0B" stroke="#0F172A" stroke-width="1.4"/>' }
];

const CARD_BACK_CREST = '<svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true"><circle cx="14" cy="14" r="10" stroke="rgba(255,255,255,0.45)" stroke-width="2" stroke-dasharray="3 2"/><polygon points="14,7 19.5,14 14,21 8.5,14" fill="rgba(255,255,255,0.85)"/></svg>';
const PACE_MS = { relaxed: 820, standard: 520, snappy: 300 };

function pairsForLevel(level) {
  if (level <= 3) return 6;
  if (level <= 7) return 8;
  return 10;
}

export function mountMemoryGame(container, { game, isBattle = false, roomConfig = null, shellControl = null, onFinish } = {}) {
  const profile = ensureGuestProfile();
  const botPeer = roomConfig?.players?.find((p) => p.isBot) || null;
  const botName = botPeer?.username || 'AI Rival';
  const baseBotDelay = PACE_MS[roomConfig?.aiPace] || PACE_MS.standard;

  let activeLevel = getGameLevelState(game.id).currentLevel;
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
    const pairCount = pairsForLevel(activeLevel);
    const chosenGlyphs = GLYPH_SHAPES.slice(0, pairCount);
    const deck = [...chosenGlyphs, ...chosenGlyphs]
      .map((item, idx) => ({ ...item, uid: idx, revealed: false, matched: false }))
      .sort(() => Math.random() - 0.5);

    state = {
      pairCount,
      cards: deck,
      seenMemory: new Map(),
      flipped: [],
      moves: 0,
      turn: 0,
      scores: [0, 0],
      locked: false,
      done: false,
      isFreshDeal: true,
      lastAdvance: null,
      startedAt: Date.now()
    };
    playTone('cardDeal');
    render();
  };

  const rememberCard = (idx) => {
    const card = state.cards[idx];
    if (!card) return;
    if (!state.seenMemory.has(card.id)) state.seenMemory.set(card.id, new Set());
    state.seenMemory.get(card.id).add(idx);
  };

  const finishGame = () => {
    clearTimers();
    state.done = true;
    shellControl?.markFinished?.(true);
    const spec = getLevelSpec(activeLevel);
    const isTie = isBattle && state.scores[0] === state.scores[1];
    const won = isBattle ? state.scores[0] > state.scores[1] : true;
    playTone(won ? 'win' : isTie ? 'success' : 'lose');

    if (won && (!isBattle || opponentMode === 'bot')) {
      state.lastAdvance = advanceGameLevelOnWin(game.id, activeLevel);
      if (state.lastAdvance.newlyUnlocked) {
        showToast({ message: t('level.unlockedToast', { level: state.lastAdvance.unlockedLevel }), type: 'success' });
      }
    }

    const durationSec = Math.max(5, Math.round((Date.now() - state.startedAt) / 1000));
    const score = isBattle
      ? Math.round(state.scores[0] * 120 * spec.xpMult)
      : Math.max(150, Math.round((950 - state.moves * 20) * spec.xpMult));

    const summary = recordCompletedGame({
      gameId: game.id,
      gameTitle: game.title,
      category: game.category,
      mode: isBattle ? (opponentMode === 'local' ? 'Local 2P Duel' : `2P vs AI · Lv.${activeLevel}`) : `Solo Memory · Lv.${activeLevel}`,
      result: isTie ? 'draw' : won ? 'win' : 'loss',
      score,
      xpEarned: won ? Math.round(game.xpBase * spec.xpMult) : isTie ? 40 : 25,
      durationSec
    });
    summary.newlyUnlocked.forEach((ach) => showToast({ message: `Achievement Unlocked: ${ach.title}`, type: 'info' }));
    if (typeof onFinish === 'function') onFinish();
    render();
    if (won) launchConfetti(container.querySelector('.memory-result-card'));
  };

  const flipCard = (idx) => {
    if (state.locked || state.done) return;
    const card = state.cards[idx];
    if (!card || card.revealed || card.matched) return;

    state.isFreshDeal = false;
    card.revealed = true;
    rememberCard(idx);
    state.flipped.push(idx);
    playTone('cardFlip');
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
        playTone('tap');
        if (isBattle) state.turn = state.turn === 0 ? 1 : 0;
        render();
        if (isBattle && opponentMode === 'bot' && state.turn === 1) scheduleBotMove();
      }, 650);
    }
  };

  const scheduleBotMove = () => {
    clearTimers();
    if (!state || state.done || state.turn !== 1 || opponentMode !== 'bot') return;
    const spec = getLevelSpec(activeLevel);
    const delay = Math.max(260, Math.round(baseBotDelay * spec.aiDelayMult));

    botTimeout = window.setTimeout(() => {
      const hidden = state.cards.map((c, i) => (!c.matched && !c.revealed ? i : -1)).filter((i) => i !== -1);
      if (hidden.length < 2) return;

      let knownPair = null;
      if (Math.random() < spec.aiSkill * 0.92) {
        for (const [, indices] of state.seenMemory.entries()) {
          const avail = [...indices].filter((i) => !state.cards[i].matched && !state.cards[i].revealed);
          if (avail.length >= 2) {
            knownPair = [avail[0], avail[1]];
            break;
          }
        }
      }

      const first = knownPair ? knownPair[0] : hidden[Math.floor(Math.random() * hidden.length)];
      flipCard(first);

      botTimeout = window.setTimeout(() => {
        if (!state || state.done) return;
        const rest = state.cards.map((c, i) => (!c.matched && !c.revealed ? i : -1)).filter((i) => i !== -1);
        if (!rest.length) return;

        let second = null;
        if (knownPair && rest.includes(knownPair[1])) {
          second = knownPair[1];
        } else if (Math.random() < spec.aiSkill * 0.85) {
          const firstId = state.cards[first]?.id;
          const seenSame = [...(state.seenMemory.get(firstId) || [])].find((i) => i !== first && rest.includes(i));
          if (seenSame !== undefined) second = seenSame;
        }
        flipCard(second !== null ? second : rest[Math.floor(Math.random() * rest.length)]);
      }, Math.max(240, Math.round(delay * 0.72)));
    }, delay);
  };

  const render = () => {
    const isId = getLanguage() === 'id';
    if (state.done) {
      const isTie = isBattle && state.scores[0] === state.scores[1];
      const won = isBattle ? state.scores[0] >= state.scores[1] : true;
      const nextLv = won ? state.lastAdvance?.nextLevel : null;
      const heading = !isBattle
        ? (isId ? `Level ${activeLevel} Selesai!` : `Level ${activeLevel} Cleared!`)
        : isTie
          ? (isId ? 'Hasil Seri!' : 'It’s a Tie!')
          : opponentMode === 'local'
            ? (state.scores[0] > state.scores[1] ? `${escapeHtml(profile.username)} ${isId ? 'Menang!' : 'Wins!'}` : (isId ? 'Pemain 2 Menang!' : 'Player 2 Wins!'))
            : (won ? (isId ? 'Duel Memori Dimenangkan!' : 'Memory Duel Won!') : `${escapeHtml(botName)} ${isId ? 'Menang Lebih Banyak Pasang' : 'Took More Pairs'}`);

      container.innerHTML = `
        <div class="bento-card memory-result-card animate-pop" style="max-width:520px;margin-inline:auto;text-align:center;display:flex;flex-direction:column;align-items:center;gap:16px;">
          ${getTrophyIllustrationSvg()}
          <span class="badge ${won ? 'badge--teal' : 'badge--neutral'}">${isBattle ? `${state.scores[0]} — ${state.scores[1]} ${isId ? 'PASANG' : 'PAIRS'}` : `${state.moves} ${isId ? 'LANGKAH' : 'MOVES'}`}</span>
          <h1 class="section-h2">${heading}</h1>
          <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;">
            ${nextLv ? renderNextLevelButton(nextLv, 'mem-next-level') : ''}
            <button type="button" class="btn btn--primary" id="mem-replay">${iconSvg('refresh', 16)}<span>${escapeHtml(t('play.playAgain'))}</span></button>
            <a href="#/games" class="btn btn--secondary">${escapeHtml(t('play.backToGames'))}</a>
          </div>
        </div>
      `;
      container.querySelector('#mem-next-level')?.addEventListener('click', () => {
        if (nextLv) {
          setGameLevel(game.id, nextLv);
          activeLevel = nextLv;
          initMatch(opponentMode);
        }
      });
      container.querySelector('#mem-replay')?.addEventListener('click', () => initMatch(opponentMode));
      return;
    }

    const p2Label = opponentMode === 'local' ? (isId ? 'Pemain 2' : 'Player 2') : botName;
    const isFiveCol = state.pairCount >= 10;
    const freshDeal = state.isFreshDeal;
    state.isFreshDeal = false;

    container.innerHTML = `
      <div class="animate-fade-up" style="max-width:540px;margin-inline:auto;display:flex;flex-direction:column;gap:14px;">
        ${isBattle ? `
          <div style="display:flex;gap:8px;width:100%;">
            <button type="button" class="btn btn--sm ${opponentMode === 'bot' ? 'btn--primary' : 'btn--secondary'}" data-mem-mode="bot" style="flex:1;">${escapeHtml(t('play.vsAi'))}</button>
            <button type="button" class="btn btn--sm ${opponentMode === 'local' ? 'btn--primary' : 'btn--secondary'}" data-mem-mode="local" style="flex:1;">${escapeHtml(t('play.local2p'))}</button>
          </div>
        ` : ''}

        ${renderLevelBar(game.id, { activeLevel, compact: true })}

        <div class="arena-hud-bar">
          ${isBattle ? `
            <span class="badge ${state.turn === 0 ? 'badge--navy' : 'badge--neutral'} tabular-nums">${escapeHtml(profile.username)}: ${state.scores[0]}</span>
            <span class="badge ${state.turn === 1 ? 'badge--teal' : 'badge--neutral'} tabular-nums">${escapeHtml(p2Label)}: ${state.scores[1]}</span>
          ` : `
            <span class="badge badge--purple tabular-nums">${isId ? 'Pasang' : 'Pairs'}: ${state.scores[0]} / ${state.pairCount}</span>
            <span class="badge badge--neutral tabular-nums">${isId ? 'Langkah' : 'Moves'}: ${state.moves}</span>
          `}
          <button type="button" class="btn btn--secondary btn--sm" id="mem-reset">${iconSvg('refresh', 14)}<span>${isId ? 'Ulangi' : 'Reset'}</span></button>
        </div>

        <div class="memory-grid-4x4 ${isFiveCol ? 'memory-grid--5col' : ''}">
          ${state.cards.map((c, idx) => {
            const open = c.revealed || c.matched;
            const locked = open || (isBattle && opponentMode === 'bot' && state.turn === 1);
            return `
              <button
                type="button"
                class="memory-tile ${c.matched ? 'is-matched' : open ? 'is-revealed' : ''} ${freshDeal ? 'is-deal-in' : ''}"
                style="--di:${idx};"
                data-mem-idx="${idx}"
                ${locked ? 'disabled' : ''}
                aria-label="${open ? c.id : `Card ${idx + 1}`}"
              >
                <span class="memory-tile__inner">
                  <span class="memory-tile__face memory-tile__face--back" aria-hidden="true">${CARD_BACK_CREST}</span>
                  <span class="memory-tile__face memory-tile__face--front"><svg width="40" height="40" viewBox="0 0 40 40">${c.svg}</svg></span>
                </span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;

    bindLevelBar(container, game.id, (picked) => {
      activeLevel = picked;
      initMatch(opponentMode);
    });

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
