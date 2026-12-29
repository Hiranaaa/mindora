import { getAvatarSvg, getTrophyIllustrationSvg } from '../../components/game-art.js';
import { showToast } from '../../components/toast.js';
import { ensureGuestProfile, recordCompletedGame } from '../../services/guest.js';
import { getLanguage, t } from '../../services/i18n.js';
import { launchConfetti } from '../../utils/fx.js';
import { escapeHtml, iconSvg } from '../../utils/helpers.js';
import { playTone } from '../../utils/sound.js';

const MAIN_TRACK = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  [0, 7],
  [0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  [7, 14],
  [8, 14], [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  [14, 7],
  [14, 6], [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  [7, 0], [6, 0]
];

const SAFE_INDICES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

const LUDO_PACE_MS = { relaxed: 720, standard: 450, snappy: 260 };

const PLAYER_CONFIGS = [
  {
    key: 'navy',
    label: 'Emerald',
    labelId: 'Hijau',
    colorHex: '#10B981',
    startIndex: 0,
    yardGridArea: '1 / 1 / 7 / 7',
    homeLane: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
    avatarId: 'avatar-01'
  },
  {
    key: 'teal',
    label: 'Red',
    labelId: 'Merah',
    colorHex: '#EF4444',
    startIndex: 13,
    yardGridArea: '1 / 10 / 7 / 16',
    homeLane: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
    avatarId: 'avatar-04'
  },
  {
    key: 'yellow',
    label: 'Gold',
    labelId: 'Kuning',
    colorHex: '#FACC15',
    startIndex: 26,
    yardGridArea: '10 / 10 / 16 / 16',
    homeLane: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
    avatarId: 'avatar-07'
  },
  {
    key: 'pink',
    label: 'Blue',
    labelId: 'Biru',
    colorHex: '#2563EB',
    startIndex: 39,
    yardGridArea: '10 / 1 / 16 / 7',
    homeLane: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
    avatarId: 'avatar-12'
  }
];

const DICE_PIPS = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8]
};

const STAR_ICON_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><polygon points="12 3 14.9 8.9 21.4 9.8 16.7 14.4 17.8 20.9 12 17.8 6.2 20.9 7.3 14.4 2.6 9.8 9.1 8.9 12 3"/></svg>';

function getTrackCoord(playerIdx, progress) {
  const cfg = PLAYER_CONFIGS[playerIdx];
  if (progress >= 51 && progress <= 55) return cfg.homeLane[progress - 51];
  if (progress >= 0 && progress <= 50) {
    const trackIdx = (cfg.startIndex + progress) % 52;
    return MAIN_TRACK[trackIdx];
  }
  return null;
}

function getMainTrackIndex(playerIdx, progress) {
  if (progress < 0 || progress > 50) return null;
  return (PLAYER_CONFIGS[playerIdx].startIndex + progress) % 52;
}

export function mountLudoGame(container, { game, roomConfig = null, shellControl = null, onFinish } = {}) {
  const profile = ensureGuestProfile();
  const baseBotDelay = LUDO_PACE_MS[roomConfig?.aiPace] || LUDO_PACE_MS.standard;
  const lobbyBots = (roomConfig?.players || []).filter((p) => p.isBot);
  let aiStyle = 'aggressive'; // 'normal' | 'aggressive'
  let state = null;
  let botTimeout = null;
  let stepTimeout = null;
  let boardMounted = false;
  let prevCellHtml = new Map();
  let prevYardHtml = new Map();
  let lastGoalSig = '';
  let lastHopToken = null;

  const getBotDelay = () => baseBotDelay;

  const clearTimers = () => {
    if (botTimeout) window.clearTimeout(botTimeout);
    if (stepTimeout) window.clearTimeout(stepTimeout);
    botTimeout = null;
    stepTimeout = null;
  };

  const initMatch = (nextStyle = aiStyle) => {
    clearTimers();
    aiStyle = nextStyle;
    boardMounted = false;
    prevCellHtml.clear();
    prevYardHtml.clear();
    lastGoalSig = '';
    lastHopToken = null;
    shellControl?.markFinished?.(false);
    const isId = getLanguage() === 'id';
    const b1 = lobbyBots[0] || { username: 'Sora-309', avatarId: 'avatar-04' };
    const b2 = lobbyBots[1] || { username: 'Kai-714', avatarId: 'avatar-07' };
    const b3 = lobbyBots[2] || { username: 'Leo-220', avatarId: 'avatar-12' };
    state = {
      players: [
        { name: profile.username, avatarId: profile.avatarId, isHuman: true, tokens: [0, -1, -1, -1] },
        { name: b1.username, avatarId: b1.avatarId, isHuman: false, tokens: [0, -1, -1, -1] },
        { name: b2.username, avatarId: b2.avatarId, isHuman: false, tokens: [0, -1, -1, -1] },
        { name: b3.username, avatarId: b3.avatarId, isHuman: false, tokens: [0, -1, -1, -1] }
      ],
      turnIndex: 0,
      phase: 'roll', // 'roll' | 'move' | 'animating' | 'wait' | 'done'
      diceValue: 6,
      rolledThisTurn: false,
      diceRollingAnim: false,
      consecutiveSixes: 0,
      eligibleTokens: [],
      logText: isId ? 'Giliranmu — tekan Kocok Dadu atau Spasi.' : 'Your turn — press Roll Dice or Spacebar.',
      winnerIndex: null,
      startedAt: Date.now()
    };
    render();
  };

  const getMovableTokens = (playerIdx, roll) => {
    const tokens = state.players[playerIdx].tokens;
    const movable = [];
    tokens.forEach((prog, idx) => {
      if (prog === -1 && roll === 6) movable.push(idx);
      else if (prog >= 0 && prog + roll <= 56) movable.push(idx);
    });
    return movable;
  };

  const nextTurn = () => {
    const isId = getLanguage() === 'id';
    state.turnIndex = (state.turnIndex + 1) % 4;
    state.phase = 'roll';
    state.rolledThisTurn = false;
    state.diceRollingAnim = false;
    state.consecutiveSixes = 0;
    state.eligibleTokens = [];
    const active = state.players[state.turnIndex];
    state.logText = active.isHuman
      ? (isId ? 'Giliranmu — klik Kocok Dadu.' : 'Your turn — click Roll Dice.')
      : (isId ? `${active.name} mengocok dadu...` : `${active.name} is rolling...`);
    render();
    scheduleBotIfNeeded();
  };

  const finishMatch = (winnerIdx) => {
    clearTimers();
    state.winnerIndex = winnerIdx;
    state.phase = 'done';
    shellControl?.markFinished?.(true);
    const won = winnerIdx === 0;
    playTone(won ? 'win' : 'lose');

    const durationSec = Math.max(10, Math.round((Date.now() - state.startedAt) / 1000));
    const summary = recordCompletedGame({
      gameId: 'ludo',
      gameTitle: game.title,
      category: game.category,
      mode: `4 Players (${aiStyle})`,
      result: won ? 'win' : 'loss',
      score: won ? 450 : 120,
      xpEarned: won ? game.xpBase : 20,
      durationSec
    });
    summary.newlyUnlocked.forEach((ach) => {
      showToast({ message: `Achievement Unlocked: ${ach.title}`, type: 'info' });
    });
    if (typeof onFinish === 'function') onFinish();
    render();
    if (won) launchConfetti(container.querySelector('.ludo-result-card'));
  };

  const completeMoveLanding = (pIdx, tokenIdx, finalProg) => {
    lastHopToken = null;
    const player = state.players[pIdx];
    let capturedOpp = false;
    const landedTrackIdx = getMainTrackIndex(pIdx, finalProg);

    if (landedTrackIdx !== null && !SAFE_INDICES.has(landedTrackIdx)) {
      state.players.forEach((other, oIdx) => {
        if (oIdx === pIdx) return;
        other.tokens.forEach((oProg, otIdx) => {
          if (getMainTrackIndex(oIdx, oProg) === landedTrackIdx) {
            other.tokens[otIdx] = -1;
            capturedOpp = true;
          }
        });
      });
    }

    if (capturedOpp) playTone('capture');
    else if (finalProg === 56) playTone('king');

    if (player.tokens.every((t) => t === 56)) {
      finishMatch(pIdx);
      return;
    }

    const bonusTurn = state.diceValue === 6 || capturedOpp || finalProg === 56;
    if (bonusTurn) {
      state.phase = 'roll';
      state.rolledThisTurn = false;
      state.diceRollingAnim = false;
      state.eligibleTokens = [];
      state.logText = capturedOpp
        ? `${player.name} captured a rival token! Bonus roll!`
        : finalProg === 56
          ? `${player.name} reached Home Goal! Bonus roll!`
          : `${player.name} rolled 6 — bonus roll!`;
      render();
      scheduleBotIfNeeded();
    } else {
      nextTurn();
    }
  };

  const moveToken = (tokenIdx) => {
    if (state.phase !== 'move' || !state.eligibleTokens.includes(tokenIdx)) return;
    clearTimers();

    const pIdx = state.turnIndex;
    const player = state.players[pIdx];
    const startProg = player.tokens[tokenIdx];

    if (startProg === -1) {
      player.tokens[tokenIdx] = 0;
      lastHopToken = { pIdx, tIdx: tokenIdx };
      playTone('success');
      render();
      stepTimeout = window.setTimeout(() => completeMoveLanding(pIdx, tokenIdx, 0), 220);
      return;
    }

    state.phase = 'animating';
    state.eligibleTokens = [];
    let stepsLeft = state.diceValue;

    const stepForward = () => {
      if (!state || state.phase !== 'animating') return;
      player.tokens[tokenIdx] += 1;
      stepsLeft -= 1;
      lastHopToken = { pIdx, tIdx: tokenIdx };
      playTone('tokenHop');
      render();

      if (stepsLeft > 0) {
        stepTimeout = window.setTimeout(stepForward, 105);
      } else {
        completeMoveLanding(pIdx, tokenIdx, player.tokens[tokenIdx]);
      }
    };

    stepForward();
  };

  const isTrackSquareThreatened = (trackIdx, ownerIdx) => {
    if (trackIdx === null || SAFE_INDICES.has(trackIdx)) return false;
    return state.players.some((o, oi) =>
      oi !== ownerIdx && o.tokens.some((op) => {
        const oppTrack = getMainTrackIndex(oi, op);
        if (oppTrack === null) return false;
        const dist = (trackIdx - oppTrack + 52) % 52;
        return dist >= 1 && dist <= 6;
      })
    );
  };

  const pickBestBotToken = (player, movable, roll) => {
    if (aiStyle === 'normal' && Math.random() > 0.78) {
      return movable[Math.floor(Math.random() * movable.length)];
    }

    let chosen = movable[0];
    let bestScore = -999;
    movable.forEach((tIdx) => {
      const prog = player.tokens[tIdx];
      const nextP = prog === -1 ? 0 : prog + roll;
      let sc = nextP;
      if (prog === -1) sc += 40;
      if (nextP === 56) sc += 150;
      if (nextP >= 51) sc += 55; // Safe home stretch

      const curTrack = getMainTrackIndex(state.turnIndex, prog);
      if (curTrack !== null && isTrackSquareThreatened(curTrack, state.turnIndex)) {
        sc += 34; // Escape immediate danger
      }

      const landed = getMainTrackIndex(state.turnIndex, nextP);
      if (landed !== null && SAFE_INDICES.has(landed)) {
        sc += 32;
      } else if (landed !== null) {
        const hitsOpp = state.players.some((o, oi) =>
          oi !== state.turnIndex && o.tokens.some((op) => getMainTrackIndex(oi, op) === landed)
        );
        if (hitsOpp) sc += aiStyle === 'aggressive' ? 130 : 90;
        if (isTrackSquareThreatened(landed, state.turnIndex)) {
          sc -= 26; // Avoid stopping right ahead of a pursuer
        }
      }

      if (sc > bestScore) {
        bestScore = sc;
        chosen = tIdx;
      }
    });
    return chosen;
  };

  const rollDice = () => {
    if (state.phase !== 'roll') return;
    clearTimers();
    const isId = getLanguage() === 'id';

    const roll = 1 + Math.floor(Math.random() * 6);
    state.diceValue = roll;
    state.rolledThisTurn = true;
    state.diceRollingAnim = true;
    playTone('diceRoll');

    if (roll === 6) {
      state.consecutiveSixes += 1;
      if (state.consecutiveSixes >= 3) {
        const active = state.players[state.turnIndex];
        state.logText = isId ? `${active.name} dapat tiga kali 6 — giliran hangus!` : `${active.name} rolled three 6s — turn forfeited!`;
        state.phase = 'wait';
        render();
        botTimeout = window.setTimeout(nextTurn, 750);
        return;
      }
    } else {
      state.consecutiveSixes = 0;
    }

    const active = state.players[state.turnIndex];
    const movable = getMovableTokens(state.turnIndex, roll);

    if (movable.length === 0) {
      state.logText = isId ? `${active.name} dapat ${roll} — tidak ada bidak yang bisa jalan.` : `${active.name} rolled ${roll} — no legal move.`;
      state.phase = 'wait';
      render();
      botTimeout = window.setTimeout(nextTurn, 650);
      return;
    }

    state.eligibleTokens = movable;
    state.phase = 'move';

    const allInYard = movable.every((idx) => active.tokens[idx] === -1);
    if (active.isHuman && (movable.length === 1 || allInYard)) {
      state.logText = isId ? `Kamu dapat ${roll}! Memindahkan Bidak #${movable[0] + 1}...` : `You rolled ${roll}! Moving Token #${movable[0] + 1}...`;
      render();
      stepTimeout = window.setTimeout(() => moveToken(movable[0]), 260);
      return;
    }

    state.logText = active.isHuman
      ? (isId ? `Kamu dapat ${roll}! Pilih bidak yang menyala atau tombol di bawah.` : `You rolled ${roll}! Choose a glowing token or button below.`)
      : (isId ? `${active.name} dapat angka ${roll}.` : `${active.name} rolled ${roll}.`);

    render();

    if (!active.isHuman) {
      botTimeout = window.setTimeout(() => {
        moveToken(pickBestBotToken(active, movable, roll));
      }, getBotDelay());
    }
  };

  const scheduleBotIfNeeded = () => {
    clearTimers();
    if (!state || state.phase === 'done') return;
    const active = state.players[state.turnIndex];
    if (!active.isHuman && state.phase === 'roll') {
      botTimeout = window.setTimeout(rollDice, getBotDelay());
    }
  };

  const handleKeydown = (e) => {
    if (!state || state.phase !== 'roll' || !state.players[state.turnIndex].isHuman) return;
    if (['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'].includes(e.target?.tagName)) return;
    if (e.code === 'Space') {
      e.preventDefault();
      rollDice();
    }
  };

  const renderTrackCellStyle = (r, c) => {
    if (r === 7 && c >= 1 && c <= 5) return 'background:#10B981;color:#FFFFFF;';
    if (c === 7 && r >= 1 && r <= 5) return 'background:#EF4444;color:#FFFFFF;';
    if (r === 7 && c >= 9 && c <= 13) return 'background:#FACC15;color:#0F172A;';
    if (c === 7 && r >= 9 && r <= 13) return 'background:#2563EB;color:#FFFFFF;';
    if (r === 6 && c === 1) return 'background:#10B981;color:#FFFFFF;';
    if (r === 1 && c === 8) return 'background:#EF4444;color:#FFFFFF;';
    if (r === 8 && c === 13) return 'background:#FACC15;color:#0F172A;';
    if (r === 13 && c === 6) return 'background:#2563EB;color:#FFFFFF;';
    return 'background:var(--bg-surface);color:var(--ink-secondary);';
  };

  const render = () => {
    const isId = getLanguage() === 'id';
    if (state.phase === 'done') {
      boardMounted = false;
      const won = state.winnerIndex === 0;
      const winner = state.players[state.winnerIndex];
      container.innerHTML = `
        <div class="bento-card ludo-result-card animate-pop" style="max-width:560px;margin-inline:auto;text-align:center;display:flex;flex-direction:column;align-items:center;gap:18px;">
          ${getTrophyIllustrationSvg()}
          <span class="badge ${won ? 'badge--teal' : 'badge--neutral'}">${won ? escapeHtml(t('play.victory')) : escapeHtml(t('play.matchFinished'))}</span>
          <h1 class="section-h2">${escapeHtml(winner.name)} ${isId ? 'Menang Ludo!' : 'Wins Ludo!'}</h1>
          <p style="color:var(--ink-secondary);">${isId ? 'Keempat bidak berhasil masuk ke rumah tengah.' : 'All four tokens safely reached the center home goal.'}</p>
          <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;">
            <button type="button" class="btn btn--primary" id="ludo-replay">${iconSvg('refresh', 16)}<span>${escapeHtml(t('play.playAgain'))}</span></button>
            <a href="#/games" class="btn btn--secondary">${escapeHtml(t('play.backToGames'))}</a>
          </div>
        </div>
      `;
      container.querySelector('#ludo-replay')?.addEventListener('click', () => initMatch(aiStyle));
      return;
    }

    if (!boardMounted || !container.querySelector('#ludo-board-root')) {
      prevCellHtml.clear();
      prevYardHtml.clear();
      lastGoalSig = '';

      const yardsSkeleton = PLAYER_CONFIGS.map((cfg, pIdx) => `
        <div class="ludo-yard ludo-yard--${cfg.key}" style="grid-area:${cfg.yardGridArea};">
          <div class="ludo-yard__inner">
            ${[0, 1, 2, 3].map((tIdx) => `<div class="ludo-yard__pad ludo-yard__pad--${cfg.key}" data-ludo-yard="${pIdx}-${tIdx}"></div>`).join('')}
          </div>
        </div>
      `).join('');

      const trackSkeleton = [];
      for (let r = 0; r < 15; r += 1) {
        for (let c = 0; c < 15; c += 1) {
          const inTopLeft = r < 6 && c < 6;
          const inTopRight = r < 6 && c > 8;
          const inBotRight = r > 8 && c > 8;
          const inBotLeft = r > 8 && c < 6;
          const inCenter = r >= 6 && r <= 8 && c >= 6 && c <= 8;
          if (inTopLeft || inTopRight || inBotRight || inBotLeft || inCenter) continue;
          trackSkeleton.push(`
            <div
              class="ludo-cell"
              data-ludo-cell="${r}-${c}"
              style="grid-column:${c + 1};grid-row:${r + 1};${renderTrackCellStyle(r, c)}"
            ></div>
          `);
        }
      }

      container.innerHTML = `
        <div class="arena-split arena-split--ludo animate-fade-up" id="ludo-board-root">
          <div>
            <div class="ludo-board-grid" role="grid" aria-label="15 by 15 Ludo board">
              ${yardsSkeleton}
              <div class="ludo-goal" style="grid-area:7 / 7 / 10 / 10;" aria-label="Center Home Goal">
                <svg class="ludo-goal__svg" viewBox="0 0 90 90" aria-hidden="true">
                  <polygon points="0,0 45,45 0,90" fill="#10B981" stroke="#0F172A" stroke-width="2"/>
                  <polygon points="0,0 90,0 45,45" fill="#EF4444" stroke="#0F172A" stroke-width="2"/>
                  <polygon points="90,0 90,90 45,45" fill="#FACC15" stroke="#0F172A" stroke-width="2"/>
                  <polygon points="0,90 90,90 45,45" fill="#2563EB" stroke="#0F172A" stroke-width="2"/>
                  <circle cx="45" cy="45" r="10" fill="#FFFFFF" stroke="#0F172A" stroke-width="2"/>
                </svg>
                <div class="ludo-goal__counts" id="ludo-goal-counts"></div>
              </div>
              ${trackSkeleton.join('')}
            </div>
          </div>

          <aside class="arena-panel">
            <div class="difficulty-bar">
              <span class="difficulty-bar__label" id="ludo-tactic-label"></span>
              <div class="difficulty-pills">
                <button type="button" class="difficulty-pill" data-ludo-style="normal" id="ludo-style-normal"></button>
                <button type="button" class="difficulty-pill" data-ludo-style="aggressive" id="ludo-style-aggressive"></button>
              </div>
            </div>

            <div style="display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center;">
              <div style="display:flex;align-items:center;justify-content:space-between;width:100%;">
                <span class="eyebrow" id="ludo-turn-eyebrow"></span>
                <span class="badge" id="ludo-turn-badge"></span>
              </div>

              <div style="display:flex;align-items:center;gap:14px;width:100%;">
                <button type="button" id="ludo-dice-face-btn" class="dice-face" data-rendered-die="0"></button>

                <div style="flex:1;text-align:left;display:flex;flex-direction:column;gap:8px;">
                  <p id="ludo-log-text" style="font-size:0.875rem;font-weight:700;color:var(--ink-primary);line-height:1.35;"></p>
                  <button type="button" class="btn btn--primary btn--full" id="ludo-roll-btn">
                    <span id="ludo-roll-btn-label"></span>
                  </button>
                </div>
              </div>

              <div id="ludo-quick-choices" style="width:100%;"></div>
            </div>

            <div style="padding-top:12px;border-top:1.5px solid var(--border-crisp);">
              <p class="eyebrow" id="ludo-players-eyebrow" style="margin-bottom:8px;"></p>
              <div class="ludo-players-grid" id="ludo-players-grid"></div>
            </div>

            <button type="button" class="btn btn--secondary btn--sm btn--full" id="ludo-restart-btn">
              ${iconSvg('refresh', 14)}<span id="ludo-restart-label"></span>
            </button>
          </aside>
        </div>
      `;

      const rootEl = container.querySelector('#ludo-board-root');
      rootEl?.addEventListener('click', (e) => {
        const tokBtn = e.target.closest('[data-ludo-token]');
        if (!tokBtn) return;
        moveToken(Number(tokBtn.getAttribute('data-ludo-token')));
      });

      container.querySelector('#ludo-roll-btn')?.addEventListener('click', rollDice);
      container.querySelector('#ludo-dice-face-btn')?.addEventListener('click', rollDice);
      container.querySelector('#ludo-restart-btn')?.addEventListener('click', () => initMatch(aiStyle));
      container.querySelectorAll('[data-ludo-style]').forEach((btn) => {
        btn.addEventListener('click', () => initMatch(btn.getAttribute('data-ludo-style')));
      });
      boardMounted = true;
    }

    const isTokenMovable = (pIdx, tIdx) => state.phase === 'move'
      && state.turnIndex === pIdx
      && state.players[pIdx].isHuman
      && state.eligibleTokens.includes(tIdx);

    const hopping = lastHopToken;
    lastHopToken = null;

    // 1. Update Yard Pads incrementally
    PLAYER_CONFIGS.forEach((cfg, pIdx) => {
      const player = state.players[pIdx];
      [0, 1, 2, 3].forEach((tIdx) => {
        const key = `${pIdx}-${tIdx}`;
        const inYard = player.tokens[tIdx] === -1;
        const movable = inYard && isTokenMovable(pIdx, tIdx);
        const nextYard = inYard
          ? `<button type="button" class="ludo-token ludo-token--yard ludo-token--${cfg.key} ${movable ? 'is-selectable' : ''}" ${movable ? `data-ludo-token="${tIdx}"` : 'disabled'} aria-label="${cfg.label} token ${tIdx + 1} in yard">${tIdx + 1}</button>`
          : '';
        if (prevYardHtml.get(key) !== nextYard) {
          prevYardHtml.set(key, nextYard);
          const padEl = container.querySelector(`[data-ludo-yard="${key}"]`);
          if (padEl) padEl.innerHTML = nextYard;
        }
      });
    });

    // 2. Update Center Goal Counts incrementally
    const goalCounts = state.players.map((p) => p.tokens.filter((t) => t === 56).length);
    const goalSig = goalCounts.join('-');
    if (lastGoalSig !== goalSig) {
      lastGoalSig = goalSig;
      const goalEl = container.querySelector('#ludo-goal-counts');
      if (goalEl) {
        goalEl.innerHTML = `
          <span style="position:absolute;left:10%;top:50%;transform:translateY(-50%);color:#FFFFFF;">${goalCounts[0] || ''}</span>
          <span style="position:absolute;top:10%;left:50%;transform:translateX(-50%);color:#FFFFFF;">${goalCounts[1] || ''}</span>
          <span style="position:absolute;right:10%;top:50%;transform:translateY(-50%);color:#0F172A;">${goalCounts[2] || ''}</span>
          <span style="position:absolute;bottom:10%;left:50%;transform:translateX(-50%);color:#FFFFFF;">${goalCounts[3] || ''}</span>
        `;
      }
    }

    // 3. Update Track Cells incrementally (only cells that changed)
    const cellTokens = new Map();
    state.players.forEach((p, pIdx) => {
      p.tokens.forEach((prog, tIdx) => {
        const coord = getTrackCoord(pIdx, prog);
        if (!coord) return;
        const key = `${coord[0]}-${coord[1]}`;
        if (!cellTokens.has(key)) cellTokens.set(key, []);
        cellTokens.get(key).push({ pIdx, tIdx, prog });
      });
    });

    container.querySelectorAll('[data-ludo-cell]').forEach((cellEl) => {
      const key = cellEl.getAttribute('data-ludo-cell');
      const [rStr, cStr] = key.split('-');
      const r = Number(rStr);
      const c = Number(cStr);
      const tokensHere = cellTokens.get(key) || [];
      const isSafeStar = MAIN_TRACK.some(([tr, tc], idx) => tr === r && tc === c && SAFE_INDICES.has(idx));

      let nextCell = isSafeStar && tokensHere.length === 0 ? STAR_ICON_SVG : '';
      if (tokensHere.length > 0) {
        const topTok = tokensHere.find((t) => isTokenMovable(t.pIdx, t.tIdx))
          || (hopping ? tokensHere.find((t) => t.pIdx === hopping.pIdx && t.tIdx === hopping.tIdx) : null)
          || tokensHere[0];
        const cfg = PLAYER_CONFIGS[topTok.pIdx];
        const movable = isTokenMovable(topTok.pIdx, topTok.tIdx);
        const isHopping = Boolean(hopping && hopping.pIdx === topTok.pIdx && hopping.tIdx === topTok.tIdx);
        nextCell = `<button type="button" class="ludo-token ludo-token--${cfg.key} ${movable ? 'is-selectable' : ''} ${isHopping ? 'is-hopping' : ''}" ${movable ? `data-ludo-token="${topTok.tIdx}"` : 'disabled'} aria-label="${cfg.label} token ${topTok.tIdx + 1}">${tokensHere.length > 1 ? `×${tokensHere.length}` : topTok.tIdx + 1}</button>`;
      }

      if (prevCellHtml.get(key) !== nextCell) {
        prevCellHtml.set(key, nextCell);
        cellEl.innerHTML = nextCell;
      }
    });

    // 4. Update HUD, Dice & Sidebar incrementally
    const tacticLabel = container.querySelector('#ludo-tactic-label');
    if (tacticLabel) tacticLabel.textContent = isId ? 'Taktik Lawan' : 'AI Tactics';
    const normBtn = container.querySelector('#ludo-style-normal');
    if (normBtn) {
      normBtn.classList.toggle('is-active', aiStyle === 'normal');
      normBtn.textContent = isId ? 'Santai' : 'Normal';
    }
    const aggBtn = container.querySelector('#ludo-style-aggressive');
    if (aggBtn) {
      aggBtn.classList.toggle('is-active', aiStyle === 'aggressive');
      aggBtn.textContent = isId ? 'Agresif' : 'Aggressive';
    }

    const turnEyebrow = container.querySelector('#ludo-turn-eyebrow');
    if (turnEyebrow) turnEyebrow.textContent = isId ? 'Giliran Aktif' : 'Active Turn';
    const turnBadge = container.querySelector('#ludo-turn-badge');
    if (turnBadge) {
      turnBadge.className = `badge ${state.turnIndex === 0 ? 'badge--navy' : 'badge--neutral'}`;
      turnBadge.textContent = state.players[state.turnIndex].name;
    }

    const humanTurnRoll = state.turnIndex === 0 && state.phase === 'roll';
    const humanChoosing = state.turnIndex === 0 && state.phase === 'move';
    const showWaitingDie = humanTurnRoll && !state.rolledThisTurn;
    const rollJustHappened = state.diceRollingAnim;
    state.diceRollingAnim = false;

    const diceBtn = container.querySelector('#ludo-dice-face-btn');
    if (diceBtn) {
      if (Number(diceBtn.getAttribute('data-rendered-die')) !== state.diceValue) {
        const pips = new Set(DICE_PIPS[state.diceValue] || [4]);
        diceBtn.innerHTML = Array.from({ length: 9 }, (_, i) => (pips.has(i) ? '<span class="dice-pip"></span>' : '<span></span>')).join('');
        diceBtn.setAttribute('data-rendered-die', String(state.diceValue));
      }
      diceBtn.classList.toggle('is-clickable', humanTurnRoll);
      diceBtn.classList.toggle('is-waiting', showWaitingDie);
      diceBtn.disabled = !humanTurnRoll;
      diceBtn.setAttribute('aria-label', `Dice showing ${state.diceValue}. ${humanTurnRoll ? 'Click to roll dice' : ''}`);
      if (rollJustHappened) {
        diceBtn.classList.remove('is-rolling');
        void diceBtn.offsetWidth;
        diceBtn.classList.add('is-rolling');
      } else {
        diceBtn.classList.remove('is-rolling');
      }
    }

    const logEl = container.querySelector('#ludo-log-text');
    if (logEl && logEl.textContent !== state.logText) logEl.textContent = state.logText;

    const rollBtn = container.querySelector('#ludo-roll-btn');
    if (rollBtn) rollBtn.disabled = !humanTurnRoll;
    const rollBtnLabel = container.querySelector('#ludo-roll-btn-label');
    if (rollBtnLabel) {
      rollBtnLabel.textContent = humanTurnRoll
        ? (isId ? 'Kocok Dadu' : 'Roll Dice')
        : humanChoosing
          ? (isId ? 'Pilih Bidak' : 'Pick Token')
          : state.phase === 'animating'
            ? (isId ? 'Bergerak...' : 'Moving...')
            : (isId ? 'Giliran Lawan...' : 'Opponent Turn...');
    }

    const quickChoicesEl = container.querySelector('#ludo-quick-choices');
    if (quickChoicesEl) {
      const nextQuick = humanChoosing
        ? `<div style="display:flex;flex-wrap:wrap;gap:8px;width:100%;">${state.eligibleTokens.map((tIdx) => {
            const prog = state.players[0].tokens[tIdx];
            const label = prog === -1
              ? (isId ? `Keluarkan #${tIdx + 1}` : `Deploy #${tIdx + 1}`)
              : (isId ? `Jalan #${tIdx + 1} (+${state.diceValue})` : `Move #${tIdx + 1} (+${state.diceValue})`);
            return `<button type="button" class="btn btn--highlight btn--sm" data-ludo-token="${tIdx}" style="flex:1 1 45%;">${escapeHtml(label)}</button>`;
          }).join('')}</div>`
        : '';
      if (quickChoicesEl.innerHTML !== nextQuick) quickChoicesEl.innerHTML = nextQuick;
    }

    const playersEyebrow = container.querySelector('#ludo-players-eyebrow');
    if (playersEyebrow) playersEyebrow.textContent = isId ? 'Pemain (Rumah Tengah)' : 'Players (Home Goal)';

    const playersGridEl = container.querySelector('#ludo-players-grid');
    if (playersGridEl) {
      const nextPlayersHtml = state.players.map((p, idx) => {
        const cfg = PLAYER_CONFIGS[idx];
        const homeCount = p.tokens.filter((t) => t === 56).length;
        const isActive = state.turnIndex === idx;
        return `
          <div class="ludo-player-chip ${isActive ? 'is-turn' : ''}">
            <div style="display:flex;align-items:center;gap:8px;min-width:0;">
              ${getAvatarSvg(p.avatarId, 'avatar--sm')}
              <strong style="font-size:0.84rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(p.name)}</strong>
              <span style="font-size:0.75rem;color:var(--ink-secondary);flex-shrink:0;">(${isId ? cfg.labelId : cfg.label})</span>
            </div>
            <span class="badge badge--neutral tabular-nums" style="padding:3px 8px;font-size:0.72rem;flex-shrink:0;">${homeCount}/4 ${isId ? 'Masuk' : 'Home'}</span>
          </div>
        `;
      }).join('');
      if (playersGridEl.innerHTML !== nextPlayersHtml) playersGridEl.innerHTML = nextPlayersHtml;
    }

    const restartLabel = container.querySelector('#ludo-restart-label');
    if (restartLabel) restartLabel.textContent = isId ? 'Ulangi Ludo' : 'Restart Ludo';
  };

  initMatch('aggressive');
  document.addEventListener('keydown', handleKeydown);

  return () => {
    clearTimers();
    document.removeEventListener('keydown', handleKeydown);
  };
}
