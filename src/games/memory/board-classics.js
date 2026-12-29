import { getTrophyIllustrationSvg } from '../../components/game-art.js';
import { showToast } from '../../components/toast.js';
import { recordCompletedGame } from '../../services/guest.js';
import { getLanguage, t } from '../../services/i18n.js';
import { launchConfetti, popCalloutBadge } from '../../utils/fx.js';
import { escapeHtml, iconSvg } from '../../utils/helpers.js';
import { playTone } from '../../utils/sound.js';
import {
  checkConnectFourWinner,
  checkTicTacToeWinner,
  getAllCheckersMoves,
  getCheckersMovesForPiece,
  pickCheckersBotMove,
  pickConnectFourBotMove,
  pickTicTacToeBotMove
} from './board-classics-engine.js';

const KING_CROWN_SVG = '<svg class="checker-disc__crown" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 18h18v2.2H3V18zm.2-2.2L5 7.4l4.7 4 2.3-5.8 2.3 5.8L19 7.4l1.8 8.4H3.2z"/></svg>';
const CHK_FILES = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

function renderDifficultyBarHtml(attrName, activeDiff) {
  const isId = getLanguage() === 'id';
  const tiers = [
    { id: 'casual', label: isId ? 'Santai' : 'Casual' },
    { id: 'smart', label: isId ? 'Cerdas' : 'Smart' },
    { id: 'master', label: 'Master' }
  ];
  return `
    <div class="difficulty-bar">
      <span class="difficulty-bar__label">${isId ? 'Tantangan AI' : 'AI Challenge'}</span>
      <div class="difficulty-pills" role="group" aria-label="${isId ? 'Tingkat Tantangan AI' : 'AI Difficulty'}">
        ${tiers.map((tier) => `
          <button type="button" class="difficulty-pill ${activeDiff === tier.id ? 'is-active' : ''}" ${attrName}="${tier.id}" aria-pressed="${activeDiff === tier.id}">
            ${tier.label}
          </button>
        `).join('')}
      </div>
    </div>
  `;
}

export function mountTicTacToe(container, { game, shellControl = null, onFinish } = {}) {
  let opponentMode = 'bot'; // 'bot' | 'local'
  let difficulty = 'smart'; // 'casual' | 'smart' | 'master'
  let variant = 'classic'; // 'classic' | 'bolt' (max 3 marks on board FIFO)
  let board = Array(9).fill(null);
  let queues = { X: [], O: [] };
  let turn = 'X';
  let winner = null;
  let winningLine = [];
  let lastPlacedIdx = null;
  let botTimeout = null;
  let tttMounted = false;
  let prevCellSigs = Array(9).fill('');

  const reset = (nextMode = opponentMode, nextDiff = difficulty, nextVariant = variant) => {
    if (botTimeout) window.clearTimeout(botTimeout);
    botTimeout = null;
    opponentMode = nextMode;
    difficulty = nextDiff;
    variant = nextVariant;
    board = Array(9).fill(null);
    queues = { X: [], O: [] };
    turn = 'X';
    winner = null;
    winningLine = [];
    lastPlacedIdx = null;
    tttMounted = false;
    prevCellSigs = Array(9).fill('');
    shellControl?.markFinished?.(false);
    render();
  };

  const applyMark = (idx, player) => {
    if (variant === 'bolt') {
      const q = queues[player];
      if (q.length >= 3) {
        const oldest = q.shift();
        board[oldest] = null;
      }
      q.push(idx);
    }
    board[idx] = player;
    lastPlacedIdx = idx;
  };

  const endGame = (res, line) => {
    winner = res;
    winningLine = line || [];
    shellControl?.markFinished?.(true);
    const outcome = res === 'X' ? 'win' : res === 'draw' ? 'draw' : 'loss';
    playTone(outcome === 'win' ? 'win' : outcome === 'draw' ? 'success' : 'lose');

    const summary = recordCompletedGame({
      gameId: 'tic-tac-toe',
      gameTitle: game.title,
      category: game.category,
      mode: `${opponentMode === 'bot' ? `vs AI (${difficulty})` : 'Local 2P'}${variant === 'bolt' ? ' · Bolt' : ''}`,
      result: outcome,
      score: outcome === 'win' ? (difficulty === 'master' ? 200 : 140) : outcome === 'draw' ? 60 : 10,
      xpEarned: outcome === 'win' ? game.xpBase : 15,
      durationSec: 15
    });
    summary.newlyUnlocked.forEach((a) => showToast({ message: `Achievement Unlocked: ${a.title}`, type: 'info' }));
    if (typeof onFinish === 'function') onFinish();
    render();
    if (outcome === 'win') {
      launchConfetti(container.querySelector('.ttt-card'));
    }
  };

  const botMove = () => {
    if (winner || turn !== 'O' || opponentMode !== 'bot') return;
    const pick = pickTicTacToeBotMove(board, difficulty, { enabled: variant === 'bolt', queues });
    if (pick === -1) return;

    applyMark(pick, 'O');
    playTone('pieceMove');
    const res = checkTicTacToeWinner(board);
    if (res.winner) endGame(res.winner, res.line);
    else {
      turn = 'X';
      render();
    }
  };

  const render = () => {
    const isId = getLanguage() === 'id';
    const winSet = new Set(winningLine);
    const placedIdx = lastPlacedIdx;
    lastPlacedIdx = null;
    const fadingIdx = !winner && variant === 'bolt' && queues[turn].length >= 3 ? queues[turn][0] : -1;
    const statusLabel = winner
      ? (winner === 'draw' ? (isId ? 'Seri!' : 'Draw!') : `${winner} ${isId ? 'Menang!' : 'Wins!'}`)
      : opponentMode === 'local'
        ? (isId ? `Giliran Pemain ${turn}` : `Player ${turn}’s Turn`)
        : (turn === 'X' ? (isId ? 'Giliranmu (X)' : 'Your Turn (X)') : t('play.aiTurn'));

    if (!tttMounted || !container.querySelector('#ttt-root')) {
      prevCellSigs = Array(9).fill('');
      container.innerHTML = `
        <div class="bento-card ttt-card animate-fade-up" id="ttt-root" style="max-width:480px;margin-inline:auto;display:flex;flex-direction:column;align-items:center;gap:12px;">
          <div style="display:flex;gap:8px;width:100%;">
            <button type="button" class="btn btn--sm" data-ttt-mode="bot" style="flex:1;">${escapeHtml(t('play.vsAi'))}</button>
            <button type="button" class="btn btn--sm" data-ttt-mode="local" style="flex:1;">${escapeHtml(t('play.local2p'))}</button>
          </div>

          <div class="difficulty-bar">
            <span class="difficulty-bar__label">${isId ? 'Aturan' : 'Rules'}</span>
            <div class="difficulty-pills">
              <button type="button" class="difficulty-pill" data-ttt-variant="classic">${isId ? 'Klasik' : 'Classic'}</button>
              <button type="button" class="difficulty-pill" data-ttt-variant="bolt">${isId ? 'Bolt (3 Bidak)' : 'Bolt (3 Max)'}</button>
            </div>
          </div>

          <div id="ttt-diff-wrap" style="width:100%;">${renderDifficultyBarHtml('data-ttt-diff', difficulty)}</div>

          <div class="arena-hud-bar" style="width:100%;">
            <span class="badge badge--navy" id="ttt-p1-badge"></span>
            <span class="badge badge--teal" id="ttt-status-badge"></span>
            <span class="badge badge--neutral" id="ttt-p2-badge"></span>
          </div>

          <p id="ttt-bolt-hint" style="font-size:0.78rem;color:var(--ink-secondary);text-align:center;min-height:1.2em;"></p>

          <div class="mini-board-3x3">
            ${Array.from({ length: 9 }, (_, idx) => `<button type="button" data-ttt="${idx}"></button>`).join('')}
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:10px;width:100%;justify-content:center;">
            <button type="button" class="btn btn--secondary" id="ttt-reset" style="flex:1;">
              ${iconSvg('refresh', 16)}<span>${escapeHtml(t('play.newRound'))}</span>
            </button>
          </div>
        </div>
      `;

      container.querySelectorAll('[data-ttt-mode]').forEach((btn) => {
        btn.addEventListener('click', () => reset(btn.getAttribute('data-ttt-mode'), difficulty, variant));
      });
      container.querySelectorAll('[data-ttt-variant]').forEach((btn) => {
        btn.addEventListener('click', () => reset(opponentMode, difficulty, btn.getAttribute('data-ttt-variant')));
      });
      container.querySelectorAll('[data-ttt-diff]').forEach((btn) => {
        btn.addEventListener('click', () => reset(opponentMode, btn.getAttribute('data-ttt-diff'), variant));
      });
      container.querySelectorAll('[data-ttt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (winner || (opponentMode === 'bot' && turn !== 'X')) return;
          const idx = Number(btn.getAttribute('data-ttt'));
          if (board[idx]) return;

          applyMark(idx, turn);
          playTone('pieceMove');
          const res = checkTicTacToeWinner(board);
          if (res.winner) {
            endGame(res.winner, res.line);
            return;
          }

          turn = turn === 'X' ? 'O' : 'X';
          render();

          if (opponentMode === 'bot' && turn === 'O') {
            botTimeout = window.setTimeout(botMove, 300);
          }
        });
      });
      container.querySelector('#ttt-reset')?.addEventListener('click', () => reset(opponentMode, difficulty, variant));
      tttMounted = true;
    }

    container.querySelectorAll('[data-ttt-mode]').forEach((btn) => {
      const active = btn.getAttribute('data-ttt-mode') === opponentMode;
      btn.className = `btn btn--sm ${active ? 'btn--primary' : 'btn--secondary'}`;
    });
    container.querySelectorAll('[data-ttt-variant]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-ttt-variant') === variant);
    });
    const diffWrap = container.querySelector('#ttt-diff-wrap');
    if (diffWrap) {
      diffWrap.hidden = opponentMode !== 'bot';
      diffWrap.querySelectorAll('[data-ttt-diff]').forEach((btn) => {
        const active = btn.getAttribute('data-ttt-diff') === difficulty;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    }

    const p1Badge = container.querySelector('#ttt-p1-badge');
    const stBadge = container.querySelector('#ttt-status-badge');
    const p2Badge = container.querySelector('#ttt-p2-badge');
    if (p1Badge) p1Badge.textContent = opponentMode === 'bot' ? (isId ? 'Kamu: X' : 'You: X') : 'P1: X';
    if (stBadge) stBadge.textContent = statusLabel;
    if (p2Badge) p2Badge.textContent = opponentMode === 'bot' ? 'AI: O' : 'P2: O';

    const hintEl = container.querySelector('#ttt-bolt-hint');
    if (hintEl) {
      hintEl.hidden = variant !== 'bolt' || Boolean(winner);
      hintEl.textContent = isId
        ? 'Maksimal 3 bidak per pemain! Bidak paling tua memudar & berpindah saat langkah ke-4.'
        : 'Max 3 marks each! Your oldest faded mark disappears when placing a 4th.';
    }

    container.querySelectorAll('[data-ttt]').forEach((btn, idx) => {
      const cell = board[idx];
      const isLocked = Boolean(cell) || Boolean(winner) || (opponentMode === 'bot' && turn !== 'X');
      const isWinCell = winSet.has(idx);
      const isNew = placedIdx === idx;
      const isFading = fadingIdx === idx;
      btn.classList.toggle('is-win-cell', isWinCell);
      btn.disabled = isLocked;
      const sig = `${cell || ''}-${isFading ? 1 : 0}-${isNew ? 1 : 0}`;
      if (prevCellSigs[idx] !== sig) {
        prevCellSigs[idx] = sig;
        btn.innerHTML = cell
          ? `<span class="ttt-mark ttt-mark--${cell.toLowerCase()} ${isNew ? 'is-pop-in' : ''}" style="${isFading ? 'opacity:0.42;border-bottom:2px dashed currentColor;' : ''}">${cell}</span>`
          : '';
      }
    });
  };

  reset('bot', 'smart', 'classic');
  return () => {
    if (botTimeout) window.clearTimeout(botTimeout);
  };
}

export function mountConnectFour(container, { game, shellControl = null, onFinish } = {}) {
  const ROWS = 6;
  const COLS = 7;
  let opponentMode = 'bot';
  let difficulty = 'smart';
  let grid = [];
  let turn = 1; // 1 = Player 1 (Gold), 2 = AI / Player 2 (Berry)
  let winner = null;
  let winningCells = [];
  let lastDropped = null;
  let botTimeout = null;
  let c4Mounted = false;

  const reset = (nextMode = opponentMode, nextDiff = difficulty) => {
    if (botTimeout) window.clearTimeout(botTimeout);
    botTimeout = null;
    opponentMode = nextMode;
    difficulty = nextDiff;
    grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
    turn = 1;
    winner = null;
    winningCells = [];
    lastDropped = null;
    c4Mounted = false;
    shellControl?.markFinished?.(false);
    render();
  };

  const dropInCol = (col, player) => {
    for (let r = ROWS - 1; r >= 0; r -= 1) {
      if (grid[r][col] === 0) {
        grid[r][col] = player;
        return r;
      }
    }
    return -1;
  };

  const finish = (res, cells) => {
    winner = res;
    winningCells = cells || [];
    shellControl?.markFinished?.(true);
    const outcome = res === 1 ? 'win' : res === 'draw' ? 'draw' : 'loss';
    playTone(outcome === 'win' ? 'win' : outcome === 'draw' ? 'success' : 'lose');

    const summary = recordCompletedGame({
      gameId: 'connect-four',
      gameTitle: game.title,
      category: game.category,
      mode: opponentMode === 'bot' ? `vs AI (${difficulty})` : 'Local 2P',
      result: outcome,
      score: outcome === 'win' ? (difficulty === 'master' ? 560 : 420) : 120,
      xpEarned: outcome === 'win' ? game.xpBase : 20,
      durationSec: 45
    });
    summary.newlyUnlocked.forEach((a) => showToast({ message: `Achievement Unlocked: ${a.title}`, type: 'info' }));
    if (typeof onFinish === 'function') onFinish();
    render();
    if (outcome === 'win') {
      launchConfetti(container.querySelector('.c4-card'));
    }
  };

  const botTurn = () => {
    if (winner || turn !== 2 || opponentMode !== 'bot') return;
    const chosen = pickConnectFourBotMove(grid, difficulty, 2);
    if (chosen === -1) return;

    const landedR = dropInCol(chosen, 2);
    lastDropped = { r: landedR, c: chosen };
    playTone('discDrop');
    const res = checkConnectFourWinner(grid);
    if (res.winner) finish(res.winner, res.cells);
    else {
      turn = 1;
      render();
    }
  };

  const render = () => {
    const isId = getLanguage() === 'id';
    const winSet = new Set(winningCells.map(([r, c]) => `${r}-${c}`));
    const recentDrop = lastDropped;
    lastDropped = null;

    if (!c4Mounted || !container.querySelector('#c4-root')) {
      const cellsSkeleton = [];
      for (let r = 0; r < ROWS; r += 1) {
        for (let c = 0; c < COLS; c += 1) {
          cellsSkeleton.push(`
            <button
              type="button"
              class="c4-slot"
              data-c4-r="${r}"
              data-c4-col="${c}"
              style="--drop-rows:${r + 1};"
              aria-label="Drop disc in column ${c + 1}"
            ></button>
          `);
        }
      }

      container.innerHTML = `
        <div class="bento-card c4-card animate-fade-up" id="c4-root" style="max-width:540px;margin-inline:auto;display:flex;flex-direction:column;gap:12px;align-items:center;">
          <div style="display:flex;gap:8px;width:100%;">
            <button type="button" class="btn btn--sm" data-c4-mode="bot" style="flex:1;">${escapeHtml(t('play.vsAi'))}</button>
            <button type="button" class="btn btn--sm" data-c4-mode="local" style="flex:1;">${escapeHtml(t('play.local2p'))}</button>
          </div>

          <div id="c4-diff-wrap" style="width:100%;">${renderDifficultyBarHtml('data-c4-diff', difficulty)}</div>

          <div class="arena-hud-bar" style="width:100%;">
            <span class="badge badge--yellow" id="c4-p1-badge"></span>
            <span class="badge badge--navy" id="c4-status-badge"></span>
            <span class="badge badge--pink" id="c4-p2-badge"></span>
          </div>
          <div class="c4-grid">${cellsSkeleton.join('')}</div>
          <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;width:100%;">
            <button type="button" class="btn btn--secondary" id="c4-reset">${iconSvg('refresh', 16)}<span>${escapeHtml(t('play.newMatch'))}</span></button>
          </div>
        </div>
      `;

      container.querySelectorAll('[data-c4-mode]').forEach((btn) => {
        btn.addEventListener('click', () => reset(btn.getAttribute('data-c4-mode'), difficulty));
      });
      container.querySelectorAll('[data-c4-diff]').forEach((btn) => {
        btn.addEventListener('click', () => reset(opponentMode, btn.getAttribute('data-c4-diff')));
      });
      container.querySelectorAll('[data-c4-col]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (winner || (opponentMode === 'bot' && turn !== 1)) return;
          const col = Number(btn.getAttribute('data-c4-col'));
          const landedR = dropInCol(col, turn);
          if (landedR === -1) return;
          lastDropped = { r: landedR, c: col };
          playTone('discDrop');
          const res = checkConnectFourWinner(grid);
          if (res.winner) {
            finish(res.winner, res.cells);
            return;
          }
          turn = turn === 1 ? 2 : 1;
          render();
          if (opponentMode === 'bot' && turn === 2) {
            botTimeout = window.setTimeout(botTurn, 340);
          }
        });
      });
      container.querySelector('#c4-reset')?.addEventListener('click', () => reset(opponentMode, difficulty));
      c4Mounted = true;
    }

    container.querySelectorAll('[data-c4-mode]').forEach((btn) => {
      const active = btn.getAttribute('data-c4-mode') === opponentMode;
      btn.className = `btn btn--sm ${active ? 'btn--primary' : 'btn--secondary'}`;
    });
    const diffWrap = container.querySelector('#c4-diff-wrap');
    if (diffWrap) {
      diffWrap.hidden = opponentMode !== 'bot';
      diffWrap.querySelectorAll('[data-c4-diff]').forEach((btn) => {
        const active = btn.getAttribute('data-c4-diff') === difficulty;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    }

    const statusText = winner
      ? (winner === 'draw' ? (isId ? 'Seri!' : 'Draw!') : winner === 1 ? (opponentMode === 'bot' ? (isId ? 'Kamu Menang!' : 'You Win!') : (isId ? 'Pemain 1 Menang!' : 'Player 1 Wins!')) : (opponentMode === 'bot' ? (isId ? 'AI Menang!' : 'AI Wins!') : (isId ? 'Pemain 2 Menang!' : 'Player 2 Wins!')))
      : opponentMode === 'local'
        ? (turn === 1 ? (isId ? 'Pemain 1 (Emas) — Pilih Kolom' : 'Player 1 (Gold) — Tap Column') : (isId ? 'Pemain 2 (Merah) — Pilih Kolom' : 'Player 2 (Berry) — Tap Column'))
        : (turn === 1 ? (isId ? 'Giliranmu — Pilih Kolom' : 'Your Turn — Tap Column') : t('play.aiTurn'));

    const p1El = container.querySelector('#c4-p1-badge');
    const stEl = container.querySelector('#c4-status-badge');
    const p2El = container.querySelector('#c4-p2-badge');
    if (p1El) p1El.textContent = opponentMode === 'bot' ? (isId ? 'Kamu (Emas)' : 'You (Gold)') : 'P1 (Emas)';
    if (stEl) stEl.textContent = statusText;
    if (p2El) p2El.textContent = opponentMode === 'bot' ? (isId ? 'AI (Merah)' : 'AI (Berry)') : (isId ? 'P2 (Merah)' : 'P2 (Berry)');

    container.querySelectorAll('.c4-slot').forEach((btn) => {
      const r = Number(btn.getAttribute('data-c4-r'));
      const c = Number(btn.getAttribute('data-c4-col'));
      const v = grid[r][c];
      const isWin = winSet.has(`${r}-${c}`);
      const isJustDropped = recentDrop && recentDrop.r === r && recentDrop.c === c;
      const locked = Boolean(winner) || (opponentMode === 'bot' && turn !== 1) || grid[0][c] !== 0;

      btn.classList.toggle('c4-slot--p1', v === 1);
      btn.classList.toggle('c4-slot--p2', v === 2);
      btn.classList.toggle('is-win-cell', isWin);
      btn.disabled = locked;
      if (isJustDropped) {
        btn.classList.remove('is-dropping');
        void btn.offsetWidth;
        btn.classList.add('is-dropping');
      } else {
        btn.classList.remove('is-dropping');
      }
    });
  };

  reset('bot', 'smart');
  return () => {
    if (botTimeout) window.clearTimeout(botTimeout);
  };
}

export function mountCheckers(container, { game, shellControl = null, onFinish } = {}) {
  let opponentMode = 'bot';
  let difficulty = 'smart';
  let board = [];
  let turn = 'w';
  let selected = null;
  let lockedJumpPiece = null;
  let moves = [];
  let lastMove = null;
  let justMoved = null;
  let capturedLight = 0;
  let capturedDark = 0;
  let lastCallout = null;
  let winner = null;
  let winReason = '';
  let botTimeout = null;
  let checkersMounted = false;
  let prevSqSigs = new Map();

  const init = (nextMode = opponentMode, nextDiff = difficulty) => {
    if (botTimeout) window.clearTimeout(botTimeout);
    botTimeout = null;
    opponentMode = nextMode;
    difficulty = nextDiff;
    board = Array.from({ length: 8 }, (_, r) =>
      Array.from({ length: 8 }, (__, c) => {
        if ((r + c) % 2 === 1) {
          if (r < 3) return { color: 'b', king: false };
          if (r > 4) return { color: 'w', king: false };
        }
        return null;
      })
    );
    turn = 'w';
    selected = null;
    lockedJumpPiece = null;
    moves = [];
    lastMove = null;
    justMoved = null;
    capturedLight = 0;
    capturedDark = 0;
    lastCallout = null;
    winner = null;
    winReason = '';
    checkersMounted = false;
    prevSqSigs.clear();
    shellControl?.markFinished?.(false);
    render();
  };

  const countColor = (color) => board.flat().filter((p) => p?.color === color).length;

  const finish = (winColor, reason = '') => {
    winner = winColor;
    winReason = reason;
    shellControl?.markFinished?.(true);
    const won = winColor === 'w';
    playTone(won ? 'win' : 'lose');

    const summary = recordCompletedGame({
      gameId: 'checkers',
      gameTitle: game.title,
      category: game.category,
      mode: opponentMode === 'bot' ? `vs AI (${difficulty})` : 'Local 2P',
      result: won ? 'win' : 'loss',
      score: won ? (difficulty === 'master' ? 750 : 520) : 120,
      xpEarned: won ? game.xpBase : 20,
      durationSec: 60
    });
    summary.newlyUnlocked.forEach((a) => showToast({ message: `Achievement Unlocked: ${a.title}`, type: 'info' }));
    if (typeof onFinish === 'function') onFinish();
    render();
    if (won) launchConfetti(container.querySelector('.checkers-result-card'));
  };

  const scheduleBotMove = () => {
    botTimeout = window.setTimeout(() => {
      if (winner || turn !== 'b' || opponentMode !== 'bot') return;
      const picked = pickCheckersBotMove(board, 'b', difficulty, lockedJumpPiece);
      if (!picked) {
        finish('w', getLanguage() === 'id' ? 'AI kehabisan langkah legal.' : 'AI has no legal moves left.');
        return;
      }
      applyMove(picked.fromR, picked.fromC, picked.move);
    }, 380);
  };

  const applyMove = (fromR, fromC, move) => {
    const isId = getLanguage() === 'id';
    const p = board[fromR][fromC];
    const promotedNow = !p.king && ((p.color === 'w' && move.r === 0) || (p.color === 'b' && move.r === 7));
    board[move.r][move.c] = { ...p, king: p.king || promotedNow };
    board[fromR][fromC] = null;
    lastMove = { fromR, fromC, toR: move.r, toC: move.c };
    justMoved = { r: move.r, c: move.c };

    if (move.cap) {
      const capPiece = board[move.cap.r][move.cap.c];
      if (capPiece?.color === 'b') capturedDark += 1;
      else if (capPiece?.color === 'w') capturedLight += 1;
      board[move.cap.r][move.cap.c] = null;
    }

    if (promotedNow) {
      playTone('king');
      lastCallout = { r: move.r, c: move.c, text: '👑 KING!', variant: 'gold' };
    } else if (move.cap) {
      playTone('capture');
      lastCallout = { r: move.r, c: move.c, text: isId ? 'TANGKAP!' : 'CAPTURE!', variant: 'danger' };
    } else {
      playTone('pieceMove');
    }

    if (countColor('b') === 0) { finish('w', isId ? 'Semua bidak merah berhasil ditangkap.' : 'All crimson pieces captured.'); return; }
    if (countColor('w') === 0) { finish('b', isId ? 'Semua bidak gading berhasil ditangkap.' : 'All ivory pieces captured.'); return; }

    if (move.cap && !promotedNow) {
      const followCaptures = getCheckersMovesForPiece(board, move.r, move.c).filter((m) => m.cap);
      if (followCaptures.length > 0) {
        lockedJumpPiece = { r: move.r, c: move.c };
        selected = { r: move.r, c: move.c };
        moves = followCaptures;
        render();
        if (opponentMode === 'bot' && turn === 'b') {
          scheduleBotMove();
        }
        return;
      }
    }

    lockedJumpPiece = null;
    turn = turn === 'w' ? 'b' : 'w';
    selected = null;
    moves = [];

    const nextLegal = getAllCheckersMoves(board, turn);
    if (nextLegal.length === 0) {
      finish(turn === 'w' ? 'b' : 'w', `${turn === 'w' ? (isId ? 'Gading' : 'Ivory') : (isId ? 'Merah' : 'Crimson')} ${isId ? 'tidak punya langkah legal.' : 'has no legal moves.'}`);
      return;
    }

    render();

    if (opponentMode === 'bot' && turn === 'b' && !winner) {
      scheduleBotMove();
    }
  };

  const renderCapturedMini = (count, isDarkDisc) => Array.from({ length: count }, () =>
    `<i class="checkers-mini-chip ${isDarkDisc ? 'is-dark' : 'is-light'}" aria-hidden="true"></i>`
  ).join('');

  const render = () => {
    const isId = getLanguage() === 'id';
    if (winner) {
      checkersMounted = false;
      const won = winner === 'w';
      const title = opponentMode === 'local'
        ? (won ? (isId ? 'Pemain 1 (Gading) Menang!' : 'Player 1 (Ivory) Wins!') : (isId ? 'Pemain 2 (Merah) Menang!' : 'Player 2 (Crimson) Wins!'))
        : (won ? (isId ? 'Menang Checkers!' : 'Checkers Victory!') : (isId ? 'AI Menang Checkers' : 'AI Wins Checkers'));
      container.innerHTML = `
        <div class="bento-card checkers-result-card animate-pop" style="max-width:500px;margin-inline:auto;text-align:center;display:flex;flex-direction:column;align-items:center;gap:16px;">
          ${getTrophyIllustrationSvg()}
          <span class="badge ${won ? 'badge--teal' : 'badge--neutral'}">${won ? escapeHtml(t('play.victory')) : escapeHtml(t('play.matchFinished'))}</span>
          <h1 class="section-h2">${escapeHtml(title)}</h1>
          ${winReason ? `<p style="color:var(--ink-secondary);">${escapeHtml(winReason)}</p>` : ''}
          <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;">
            <button type="button" class="btn btn--primary" id="chk-replay">${iconSvg('refresh', 16)}<span>${escapeHtml(t('play.playAgain'))}</span></button>
          </div>
        </div>
      `;
      container.querySelector('#chk-replay')?.addEventListener('click', () => init(opponentMode, difficulty));
      return;
    }

    if (!checkersMounted || !container.querySelector('#chk-root')) {
      prevSqSigs.clear();
      const skeletonSquares = [];
      for (let r = 0; r < 8; r += 1) {
        for (let c = 0; c < 8; c += 1) {
          const dark = (r + c) % 2 === 1;
          skeletonSquares.push(`
            <button
              type="button"
              class="checkers-sq ${dark ? 'checkers-sq--dark' : 'checkers-sq--light'}"
              data-chk-r="${r}"
              data-chk-c="${c}"
            ></button>
          `);
        }
      }

      container.innerHTML = `
        <div class="checkers-wrap animate-fade-up" id="chk-root">
          <div class="checkers-mode-bar">
            <button type="button" class="btn btn--sm" data-chk-mode="bot" style="flex:1;">${escapeHtml(t('play.vsAi'))}</button>
            <button type="button" class="btn btn--sm" data-chk-mode="local" style="flex:1;">${escapeHtml(t('play.local2p'))}</button>
          </div>

          <div id="chk-diff-wrap" style="width:100%;">${renderDifficultyBarHtml('data-chk-diff', difficulty)}</div>

          <div class="arena-hud-bar checkers-hud" id="chk-hud-b">
            <div class="checkers-hud__side">
              <span class="checkers-hud__chip checkers-hud__chip--dark" aria-hidden="true"></span>
              <strong class="checkers-hud__name" id="chk-name-b"></strong>
              <span class="badge badge--neutral tabular-nums" id="chk-count-b">12</span>
            </div>
            <div class="checkers-captured" id="chk-cap-b" aria-label="Captured light discs"></div>
          </div>

          <div class="checkers-turn-banner">
            <span class="badge" id="chk-turn-badge"></span>
          </div>

          <div class="checkers-frame">
            <div class="checkers-board" id="chk-board" role="grid" aria-label="8 by 8 Checkers board">
              ${skeletonSquares.join('')}
            </div>
          </div>

          <div class="arena-hud-bar checkers-hud" id="chk-hud-w">
            <div class="checkers-hud__side">
              <span class="checkers-hud__chip checkers-hud__chip--light" aria-hidden="true"></span>
              <strong class="checkers-hud__name" id="chk-name-w"></strong>
              <span class="badge badge--navy tabular-nums" id="chk-count-w">12</span>
            </div>
            <div class="checkers-captured" id="chk-cap-w" aria-label="Captured crimson discs"></div>
          </div>

          <button type="button" class="btn btn--secondary btn--full" id="chk-reset">${iconSvg('refresh', 16)}<span>${isId ? 'Ulangi Checkers' : 'Restart Checkers'}</span></button>
        </div>
      `;

      container.querySelectorAll('[data-chk-mode]').forEach((btn) => {
        btn.addEventListener('click', () => init(btn.getAttribute('data-chk-mode'), difficulty));
      });
      container.querySelectorAll('[data-chk-diff]').forEach((btn) => {
        btn.addEventListener('click', () => init(opponentMode, btn.getAttribute('data-chk-diff')));
      });

      container.querySelector('#chk-board')?.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-chk-r]');
        if (!btn || winner || (opponentMode === 'bot' && turn !== 'w')) return;
        const curId = getLanguage() === 'id';
        const r = Number(btn.getAttribute('data-chk-r'));
        const c = Number(btn.getAttribute('data-chk-c'));
        const target = moves.find((m) => m.r === r && m.c === c);
        if (selected && target) {
          applyMove(selected.r, selected.c, target);
          return;
        }
        if (lockedJumpPiece) return;
        if (board[r][c]?.color === turn) {
          const allTurnMoves = getAllCheckersMoves(board, turn);
          const curJumpSet = new Set(allTurnMoves.filter((m) => m.move.cap).map((m) => `${m.fromR}-${m.fromC}`));
          const curMustCap = curJumpSet.size > 0;
          if (curMustCap && !curJumpSet.has(`${r}-${c}`)) {
            playTone('error');
            showToast({
              message: curId ? 'Aturan turnamen: kamu wajib melompati bidak lawan yang tersedia!' : 'Mandatory capture rule: select a glowing piece to jump!',
              type: 'warning',
              duration: 1800
            });
            return;
          }
          playTone('uiTap');
          selected = { r, c };
          const allPieceMoves = getCheckersMovesForPiece(board, r, c);
          moves = curMustCap ? allPieceMoves.filter((m) => m.cap) : allPieceMoves;
          render();
        }
      });

      container.querySelector('#chk-reset')?.addEventListener('click', () => init(opponentMode, difficulty));
      checkersMounted = true;
    }

    const movableAll = getAllCheckersMoves(board, turn);
    const jumpSet = new Set(movableAll.filter((m) => m.move.cap).map((m) => `${m.fromR}-${m.fromC}`));
    const mustCapture = jumpSet.size > 0;
    const landed = justMoved;
    justMoved = null;

    container.querySelectorAll('[data-chk-mode]').forEach((btn) => {
      const active = btn.getAttribute('data-chk-mode') === opponentMode;
      btn.className = `btn btn--sm ${active ? 'btn--primary' : 'btn--secondary'}`;
    });
    const diffWrap = container.querySelector('#chk-diff-wrap');
    if (diffWrap) {
      diffWrap.hidden = opponentMode !== 'bot';
      diffWrap.querySelectorAll('[data-chk-diff]').forEach((btn) => {
        const active = btn.getAttribute('data-chk-diff') === difficulty;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    }

    container.querySelector('#chk-hud-b')?.classList.toggle('is-turn', turn === 'b');
    container.querySelector('#chk-hud-w')?.classList.toggle('is-turn', turn === 'w');

    const nameB = container.querySelector('#chk-name-b');
    const nameW = container.querySelector('#chk-name-w');
    const cntB = container.querySelector('#chk-count-b');
    const cntW = container.querySelector('#chk-count-w');
    if (nameB) nameB.textContent = `${opponentMode === 'bot' ? 'AI' : 'P2'} (${isId ? 'Merah' : 'Crimson'})`;
    if (nameW) nameW.textContent = `${opponentMode === 'bot' ? (isId ? 'Kamu' : 'You') : 'P1'} (${isId ? 'Gading' : 'Ivory'})`;
    if (cntB) cntB.textContent = String(countColor('b'));
    if (cntW) cntW.textContent = String(countColor('w'));

    const capBEl = container.querySelector('#chk-cap-b');
    const capWEl = container.querySelector('#chk-cap-w');
    if (capBEl) {
      const nextCapB = capturedLight > 0 ? renderCapturedMini(capturedLight, false) : `<span class="checkers-captured__empty">${isId ? 'Belum menangkap' : 'No captures'}</span>`;
      if (capBEl.innerHTML !== nextCapB) capBEl.innerHTML = nextCapB;
    }
    if (capWEl) {
      const nextCapW = capturedDark > 0 ? renderCapturedMini(capturedDark, true) : `<span class="checkers-captured__empty">${isId ? 'Belum menangkap' : 'No captures'}</span>`;
      if (capWEl.innerHTML !== nextCapW) capWEl.innerHTML = nextCapW;
    }

    const turnText = lockedJumpPiece
      ? (isId ? 'Lompatan Berantai!' : 'Chain Jump!')
      : mustCapture && (turn === 'w' || opponentMode === 'local')
        ? (isId ? 'Wajib Tangkap!' : 'Must Capture!')
        : opponentMode === 'local'
          ? (turn === 'w' ? (isId ? 'Giliran P1 (Gading)' : 'P1 Turn (Ivory)') : (isId ? 'Giliran P2 (Merah)' : 'P2 Turn (Crimson)'))
          : (turn === 'w' ? t('play.yourTurn') : t('play.aiTurn'));
    const turnBadge = container.querySelector('#chk-turn-badge');
    if (turnBadge) {
      turnBadge.className = `badge ${lockedJumpPiece || mustCapture ? 'badge--yellow' : 'badge--teal'}`;
      turnBadge.textContent = turnText;
    }

    container.querySelectorAll('#chk-board .checkers-sq').forEach((sqBtn) => {
      const r = Number(sqBtn.getAttribute('data-chk-r'));
      const c = Number(sqBtn.getAttribute('data-chk-c'));
      const key = `${r}-${c}`;
      const p = board[r][c];
      const isSel = selected?.r === r && selected?.c === c;
      const targetObj = moves.find((m) => m.r === r && m.c === c);
      const isLast = Boolean(lastMove && ((lastMove.fromR === r && lastMove.fromC === c) || (lastMove.toR === r && lastMove.toC === c)));
      const isLanded = Boolean(landed && landed.r === r && landed.c === c);
      const canJumpFromHere = Boolean(!lockedJumpPiece && p?.color === turn && jumpSet.has(key));

      sqBtn.classList.toggle('is-last', isLast);
      sqBtn.classList.toggle('is-selected', isSel);
      sqBtn.classList.toggle('is-jump-ready', canJumpFromHere);
      sqBtn.classList.toggle('is-target', Boolean(targetObj));
      sqBtn.setAttribute('aria-label', `${CHK_FILES[c]}${8 - r}${p ? ` ${p.color === 'w' ? 'Ivory' : 'Crimson'}${p.king ? ' King' : ''}` : ''}`);

      const innerSig = `${p ? `${p.color}${p.king ? 'K' : 'm'}:${isSel ? 1 : 0}:${isLanded ? 1 : 0}` : '0'}|${targetObj ? (targetObj.cap ? 'C' : 'M') : '0'}`;
      if (prevSqSigs.get(key) !== innerSig) {
        prevSqSigs.set(key, innerSig);
        const coordRank = c === 0 ? `<span class="checkers-sq__rank">${8 - r}</span>` : '';
        const coordFile = r === 7 ? `<span class="checkers-sq__file">${CHK_FILES[c]}</span>` : '';
        sqBtn.innerHTML = `
          ${coordRank}
          ${p ? `<span class="checker-disc ${p.color === 'w' ? 'checker-disc--light' : 'checker-disc--dark'} ${p.king ? 'is-king' : ''} ${isSel ? 'is-picked' : ''} ${isLanded ? 'is-landed' : ''}">${p.king ? KING_CROWN_SVG : '<i class="checker-disc__core"></i>'}</span>` : ''}
          ${targetObj ? `<span class="checkers-sq__target ${targetObj.cap ? 'is-capture' : ''}"></span>` : ''}
          ${coordFile}
        `;
      }
    });

    const callout = lastCallout;
    lastCallout = null;
    if (callout) {
      const targetBtn = container.querySelector(`[data-chk-r="${callout.r}"][data-chk-c="${callout.c}"]`);
      popCalloutBadge(targetBtn, callout.text, callout.variant);
    }
  };

  init('bot', 'smart');
  return () => {
    if (botTimeout) window.clearTimeout(botTimeout);
  };
}
