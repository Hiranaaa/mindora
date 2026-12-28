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
  getCheckersMovesForPiece
} from './board-classics-engine.js';

const KING_CROWN_SVG = '<svg class="checker-disc__crown" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 18h18v2.2H3V18zm.2-2.2L5 7.4l4.7 4 2.3-5.8 2.3 5.8L19 7.4l1.8 8.4H3.2z"/></svg>';
const CHK_FILES = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

function tttMinimax(board, isBotTurn) {
  const res = checkTicTacToeWinner(board);
  if (res.winner === 'O') return 10;
  if (res.winner === 'X') return -10;
  if (res.winner === 'draw') return 0;

  let best = isBotTurn ? -99 : 99;
  for (let i = 0; i < 9; i += 1) {
    if (board[i] !== null) continue;
    board[i] = isBotTurn ? 'O' : 'X';
    const score = tttMinimax(board, !isBotTurn);
    board[i] = null;
    best = isBotTurn ? Math.max(best, score) : Math.min(best, score);
  }
  return best;
}

export function mountTicTacToe(container, { game, shellControl = null, onFinish } = {}) {
  let opponentMode = 'bot'; // 'bot' | 'local'
  let board = Array(9).fill(null);
  let turn = 'X';
  let winner = null;
  let winningLine = [];
  let lastPlacedIdx = null;
  let botTimeout = null;

  const reset = (nextMode = opponentMode) => {
    if (botTimeout) window.clearTimeout(botTimeout);
    botTimeout = null;
    opponentMode = nextMode;
    board = Array(9).fill(null);
    turn = 'X';
    winner = null;
    winningLine = [];
    lastPlacedIdx = null;
    shellControl?.markFinished?.(false);
    render();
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
      mode: opponentMode === 'bot' ? 'Solo vs AI' : 'Local 2P',
      result: outcome,
      score: outcome === 'win' ? 120 : outcome === 'draw' ? 50 : 10,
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
    const empty = board.map((v, i) => (v === null ? i : -1)).filter((i) => i !== -1);
    if (!empty.length) return;

    let pick = empty[Math.floor(Math.random() * empty.length)];
    // Smart balanced AI: blocks & takes wins consistently with natural strategic priority
    if (Math.random() < 0.78) {
      let bestScore = -99;
      let bestList = [];
      for (const idx of empty) {
        board[idx] = 'O';
        const score = tttMinimax(board, false);
        board[idx] = null;
        if (score > bestScore) {
          bestScore = score;
          bestList = [idx];
        } else if (score === bestScore) {
          bestList.push(idx);
        }
      }
      pick = bestList[Math.floor(Math.random() * bestList.length)];
    } else if (empty.includes(4)) {
      pick = 4;
    }

    board[pick] = 'O';
    lastPlacedIdx = pick;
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
    const statusLabel = winner
      ? (winner === 'draw' ? (isId ? 'Seri!' : 'Draw!') : `${winner} ${isId ? 'Menang!' : 'Wins!'}`)
      : opponentMode === 'local'
        ? (isId ? `Giliran Pemain ${turn}` : `Player ${turn}’s Turn`)
        : (turn === 'X' ? (isId ? 'Giliranmu (X)' : 'Your Turn (X)') : t('play.aiTurn'));

    container.innerHTML = `
      <div class="bento-card ttt-card animate-fade-up" style="max-width:460px;margin-inline:auto;display:flex;flex-direction:column;align-items:center;gap:16px;">
        <div style="display:flex;gap:8px;width:100%;">
          <button type="button" class="btn btn--sm ${opponentMode === 'bot' ? 'btn--primary' : 'btn--secondary'}" data-ttt-mode="bot" style="flex:1;">${escapeHtml(t('play.vsAi'))}</button>
          <button type="button" class="btn btn--sm ${opponentMode === 'local' ? 'btn--primary' : 'btn--secondary'}" data-ttt-mode="local" style="flex:1;">${escapeHtml(t('play.local2p'))}</button>
        </div>

        <div class="arena-hud-bar" style="width:100%;">
          <span class="badge badge--navy">${opponentMode === 'bot' ? (isId ? 'Kamu: X' : 'You: X') : 'P1: X'}</span>
          <span class="badge badge--teal">${escapeHtml(statusLabel)}</span>
          <span class="badge badge--neutral">${opponentMode === 'bot' ? 'AI: O' : 'P2: O'}</span>
        </div>

        <div class="mini-board-3x3">
          ${board.map((cell, idx) => {
            const isLocked = Boolean(cell) || Boolean(winner) || (opponentMode === 'bot' && turn !== 'X');
            const isWinCell = winSet.has(idx);
            const isNew = placedIdx === idx;
            return `
              <button
                type="button"
                class="${isWinCell ? 'is-win-cell' : ''}"
                data-ttt="${idx}"
                ${isLocked ? 'disabled' : ''}
              >
                ${cell ? `<span class="ttt-mark ttt-mark--${cell.toLowerCase()} ${isNew ? 'is-pop-in' : ''}">${cell}</span>` : ''}
              </button>
            `;
          }).join('')}
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:10px;width:100%;justify-content:center;">
          <button type="button" class="btn btn--secondary" id="ttt-reset" style="flex:1;">
            ${iconSvg('refresh', 16)}<span>${escapeHtml(t('play.newRound'))}</span>
          </button>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-ttt-mode]').forEach((btn) => {
      btn.addEventListener('click', () => reset(btn.getAttribute('data-ttt-mode')));
    });

    container.querySelectorAll('[data-ttt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (winner || (opponentMode === 'bot' && turn !== 'X')) return;
        const idx = Number(btn.getAttribute('data-ttt'));
        if (board[idx]) return;

        board[idx] = turn;
        lastPlacedIdx = idx;
        playTone('pieceMove');
        const res = checkTicTacToeWinner(board);
        if (res.winner) {
          endGame(res.winner, res.line);
          return;
        }

        turn = turn === 'X' ? 'O' : 'X';
        render();

        if (opponentMode === 'bot' && turn === 'O') {
          botTimeout = window.setTimeout(botMove, 320);
        }
      });
    });

    container.querySelector('#ttt-reset')?.addEventListener('click', () => reset(opponentMode));
  };

  reset('bot');
  return () => {
    if (botTimeout) window.clearTimeout(botTimeout);
  };
}

export function mountConnectFour(container, { game, shellControl = null, onFinish } = {}) {
  const ROWS = 6;
  const COLS = 7;
  let opponentMode = 'bot';
  let grid = [];
  let turn = 1; // 1 = Player 1 (Gold), 2 = AI / Player 2 (Berry)
  let winner = null;
  let winningCells = [];
  let lastDropped = null;
  let botTimeout = null;

  const reset = (nextMode = opponentMode) => {
    if (botTimeout) window.clearTimeout(botTimeout);
    botTimeout = null;
    opponentMode = nextMode;
    grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
    turn = 1;
    winner = null;
    winningCells = [];
    lastDropped = null;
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
      mode: opponentMode === 'bot' ? 'Solo vs AI' : 'Local 2P',
      result: outcome,
      score: outcome === 'win' ? 400 : 120,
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
    const openCols = Array.from({ length: COLS }, (_, c) => c).filter((c) => grid[0][c] === 0);
    if (!openCols.length) return;

    let chosen = openCols[Math.floor(Math.random() * openCols.length)];
    let tactical = null;
    searchLoop: for (const p of [2, 1]) {
      for (const c of openCols) {
        const r = dropInCol(c, p);
        const w = checkConnectFourWinner(grid).winner;
        grid[r][c] = 0;
        if (w === p) {
          tactical = c;
          break searchLoop;
        }
      }
    }

    if (tactical === null) {
      let bestSc = -999;
      let bestCols = [];
      for (const c of openCols) {
        const r = dropInCol(c, 2);
        let sc = (3 - Math.abs(3 - c)) * 2.4 + Math.random() * 1.1;
        if (r > 0) {
          grid[r - 1][c] = 1;
          if (checkConnectFourWinner(grid).winner === 1) sc -= 35;
          grid[r - 1][c] = 0;
        }
        grid[r][c] = 0;
        if (sc > bestSc + 0.05) {
          bestSc = sc;
          bestCols = [c];
        } else if (Math.abs(sc - bestSc) <= 0.05) {
          bestCols.push(c);
        }
      }
      tactical = bestCols[Math.floor(Math.random() * bestCols.length)];
    }

    if (tactical !== null) chosen = tactical;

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
    const cells = [];
    for (let r = 0; r < ROWS; r += 1) {
      for (let c = 0; c < COLS; c += 1) {
        const v = grid[r][c];
        const isWin = winSet.has(`${r}-${c}`);
        const isJustDropped = recentDrop && recentDrop.r === r && recentDrop.c === c;
        const locked = Boolean(winner) || (opponentMode === 'bot' && turn !== 1) || grid[0][c] !== 0;
        cells.push(`
          <button
            type="button"
            class="c4-slot ${v === 1 ? 'c4-slot--p1' : v === 2 ? 'c4-slot--p2' : ''} ${isWin ? 'is-win-cell' : ''} ${isJustDropped ? 'is-dropping' : ''}"
            data-c4-col="${c}"
            style="--drop-rows:${r + 1};"
            ${locked ? 'disabled' : ''}
            aria-label="Drop disc in column ${c + 1}"
          ></button>
        `);
      }
    }

    const statusText = winner
      ? (winner === 'draw' ? (isId ? 'Seri!' : 'Draw!') : winner === 1 ? (opponentMode === 'bot' ? (isId ? 'Kamu Menang!' : 'You Win!') : (isId ? 'Pemain 1 Menang!' : 'Player 1 Wins!')) : (opponentMode === 'bot' ? (isId ? 'AI Menang!' : 'AI Wins!') : (isId ? 'Pemain 2 Menang!' : 'Player 2 Wins!')))
      : opponentMode === 'local'
        ? (turn === 1 ? (isId ? 'Pemain 1 (Emas) — Pilih Kolom' : 'Player 1 (Gold) — Tap Column') : (isId ? 'Pemain 2 (Merah) — Pilih Kolom' : 'Player 2 (Berry) — Tap Column'))
        : (turn === 1 ? (isId ? 'Giliranmu — Pilih Kolom' : 'Your Turn — Tap Column') : t('play.aiTurn'));

    container.innerHTML = `
      <div class="bento-card c4-card animate-fade-up" style="max-width:540px;margin-inline:auto;display:flex;flex-direction:column;gap:14px;align-items:center;">
        <div style="display:flex;gap:8px;width:100%;">
          <button type="button" class="btn btn--sm ${opponentMode === 'bot' ? 'btn--primary' : 'btn--secondary'}" data-c4-mode="bot" style="flex:1;">${escapeHtml(t('play.vsAi'))}</button>
          <button type="button" class="btn btn--sm ${opponentMode === 'local' ? 'btn--primary' : 'btn--secondary'}" data-c4-mode="local" style="flex:1;">${escapeHtml(t('play.local2p'))}</button>
        </div>

        <div class="arena-hud-bar" style="width:100%;">
          <span class="badge badge--yellow">${opponentMode === 'bot' ? (isId ? 'Kamu (Emas)' : 'You (Gold)') : 'P1 (Emas)'}</span>
          <span class="badge badge--navy">${escapeHtml(statusText)}</span>
          <span class="badge badge--pink">${opponentMode === 'bot' ? (isId ? 'AI (Merah)' : 'AI (Berry)') : (isId ? 'P2 (Merah)' : 'P2 (Berry)')}</span>
        </div>
        <div class="c4-grid">${cells.join('')}</div>
        <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;">
          <button type="button" class="btn btn--secondary" id="c4-reset">${iconSvg('refresh', 16)}<span>${escapeHtml(t('play.newMatch'))}</span></button>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-c4-mode]').forEach((btn) => {
      btn.addEventListener('click', () => reset(btn.getAttribute('data-c4-mode')));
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
          botTimeout = window.setTimeout(botTurn, 360);
        }
      });
    });

    container.querySelector('#c4-reset')?.addEventListener('click', () => reset(opponentMode));
  };

  reset('bot');
  return () => {
    if (botTimeout) window.clearTimeout(botTimeout);
  };
}

export function mountCheckers(container, { game, shellControl = null, onFinish } = {}) {
  let opponentMode = 'bot';
  let board = [];
  let turn = 'w';
  let selected = null;
  let lockedJumpPiece = null;
  let moves = [];
  let lastMove = null;
  let capturedLight = 0; // Captured by Crimson/AI
  let capturedDark = 0; // Captured by Player/Light
  let lastCallout = null;
  let winner = null;
  let winReason = '';
  let botTimeout = null;

  const init = (nextMode = opponentMode) => {
    if (botTimeout) window.clearTimeout(botTimeout);
    botTimeout = null;
    opponentMode = nextMode;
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
    capturedLight = 0;
    capturedDark = 0;
    lastCallout = null;
    winner = null;
    winReason = '';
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
      mode: opponentMode === 'bot' ? 'Solo vs AI' : 'Local 2P',
      result: won ? 'win' : 'loss',
      score: won ? 500 : 120,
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
      const all = lockedJumpPiece
        ? getCheckersMovesForPiece(board, lockedJumpPiece.r, lockedJumpPiece.c)
          .filter((m) => m.cap)
          .map((move) => ({ fromR: lockedJumpPiece.r, fromC: lockedJumpPiece.c, move }))
        : getAllCheckersMoves(board, 'b');

      if (!all.length) {
        finish('w', getLanguage() === 'id' ? 'AI kehabisan langkah legal.' : 'AI has no legal moves left.');
        return;
      }

      const captures = all.filter((x) => x.move.cap);
      const pool = captures.length ? captures : all;

      let best = pool[0];
      let bestScore = -999;
      pool.forEach((cand) => {
        let sc = Math.random() * 1.1;
        if (cand.move.cap) sc += 25;
        if (cand.move.r === 7) sc += 18;
        if (cand.move.c === 0 || cand.move.c === 7) sc += 3;
        sc += cand.move.r * 0.6;
        if (sc > bestScore) {
          bestScore = sc;
          best = cand;
        }
      });
      applyMove(best.fromR, best.fromC, best.move);
    }, 400);
  };

  const applyMove = (fromR, fromC, move) => {
    const isId = getLanguage() === 'id';
    const p = board[fromR][fromC];
    const promotedNow = !p.king && ((p.color === 'w' && move.r === 0) || (p.color === 'b' && move.r === 7));
    board[move.r][move.c] = { ...p, king: p.king || promotedNow };
    board[fromR][fromC] = null;
    lastMove = { fromR, fromC, toR: move.r, toC: move.c };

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
      container.querySelector('#chk-replay')?.addEventListener('click', () => init(opponentMode));
      return;
    }

    const movableAll = getAllCheckersMoves(board, turn);
    const jumpSet = new Set(movableAll.filter((m) => m.move.cap).map((m) => `${m.fromR}-${m.fromC}`));

    const cells = [];
    for (let r = 0; r < 8; r += 1) {
      for (let c = 0; c < 8; c += 1) {
        const dark = (r + c) % 2 === 1;
        const p = board[r][c];
        const isSel = selected?.r === r && selected?.c === c;
        const targetObj = moves.find((m) => m.r === r && m.c === c);
        const isLast = lastMove && ((lastMove.fromR === r && lastMove.fromC === c) || (lastMove.toR === r && lastMove.toC === c));
        const isLanded = lastMove && lastMove.toR === r && lastMove.toC === c;
        const canJumpFromHere = !lockedJumpPiece && p?.color === turn && jumpSet.has(`${r}-${c}`);

        const coordRank = c === 0 ? `<span class="checkers-sq__rank">${8 - r}</span>` : '';
        const coordFile = r === 7 ? `<span class="checkers-sq__file">${CHK_FILES[c]}</span>` : '';

        cells.push(`
          <button
            type="button"
            class="checkers-sq ${dark ? 'checkers-sq--dark' : 'checkers-sq--light'} ${isLast ? 'is-last' : ''} ${isSel ? 'is-selected' : ''} ${canJumpFromHere ? 'is-jump-ready' : ''} ${targetObj ? 'is-target' : ''}"
            data-chk-r="${r}"
            data-chk-c="${c}"
            aria-label="${CHK_FILES[c]}${8 - r}${p ? ` ${p.color === 'w' ? 'Ivory' : 'Crimson'}${p.king ? ' King' : ''}` : ''}"
          >
            ${coordRank}
            ${p ? `<span class="checker-disc ${p.color === 'w' ? 'checker-disc--light' : 'checker-disc--dark'} ${p.king ? 'is-king' : ''} ${isSel ? 'is-picked' : ''} ${isLanded ? 'is-landed' : ''}">${p.king ? KING_CROWN_SVG : '<i class="checker-disc__core"></i>'}</span>` : ''}
            ${targetObj ? `<span class="checkers-sq__target ${targetObj.cap ? 'is-capture' : ''}"></span>` : ''}
            ${coordFile}
          </button>
        `);
      }
    }

    const turnText = lockedJumpPiece
      ? (isId ? 'Lompatan Berantai!' : 'Chain Jump!')
      : jumpSet.size > 0 && (turn === 'w' || opponentMode === 'local')
        ? (isId ? 'Kesempatan Tangkap!' : 'Capture Ready!')
        : opponentMode === 'local'
          ? (turn === 'w' ? (isId ? 'Giliran P1 (Gading)' : 'P1 Turn (Ivory)') : (isId ? 'Giliran P2 (Merah)' : 'P2 Turn (Crimson)'))
          : (turn === 'w' ? t('play.yourTurn') : t('play.aiTurn'));

    const callout = lastCallout;
    lastCallout = null;

    container.innerHTML = `
      <div class="checkers-wrap animate-fade-up">
        <div class="checkers-mode-bar">
          <button type="button" class="btn btn--sm ${opponentMode === 'bot' ? 'btn--primary' : 'btn--secondary'}" data-chk-mode="bot" style="flex:1;">${escapeHtml(t('play.vsAi'))}</button>
          <button type="button" class="btn btn--sm ${opponentMode === 'local' ? 'btn--primary' : 'btn--secondary'}" data-chk-mode="local" style="flex:1;">${escapeHtml(t('play.local2p'))}</button>
        </div>

        <div class="arena-hud-bar checkers-hud ${turn === 'b' ? 'is-turn' : ''}">
          <div class="checkers-hud__side">
            <span class="checkers-hud__chip checkers-hud__chip--dark" aria-hidden="true"></span>
            <strong class="checkers-hud__name">${opponentMode === 'bot' ? 'AI' : 'P2'} (${isId ? 'Merah' : 'Crimson'})</strong>
            <span class="badge badge--neutral tabular-nums">${countColor('b')}</span>
          </div>
          <div class="checkers-captured" aria-label="Captured light discs">
            ${capturedLight > 0 ? renderCapturedMini(capturedLight, false) : `<span class="checkers-captured__empty">${isId ? 'Belum menangkap' : 'No captures'}</span>`}
          </div>
        </div>

        <div class="checkers-turn-banner">
          <span class="badge ${lockedJumpPiece || jumpSet.size > 0 ? 'badge--yellow' : 'badge--teal'}">${escapeHtml(turnText)}</span>
        </div>

        <div class="checkers-frame">
          <div class="checkers-board" role="grid" aria-label="8 by 8 Checkers board">
            ${cells.join('')}
          </div>
        </div>

        <div class="arena-hud-bar checkers-hud ${turn === 'w' ? 'is-turn' : ''}">
          <div class="checkers-hud__side">
            <span class="checkers-hud__chip checkers-hud__chip--light" aria-hidden="true"></span>
            <strong class="checkers-hud__name">${opponentMode === 'bot' ? (isId ? 'Kamu' : 'You') : 'P1'} (${isId ? 'Gading' : 'Ivory'})</strong>
            <span class="badge badge--navy tabular-nums">${countColor('w')}</span>
          </div>
          <div class="checkers-captured" aria-label="Captured crimson discs">
            ${capturedDark > 0 ? renderCapturedMini(capturedDark, true) : `<span class="checkers-captured__empty">${isId ? 'Belum menangkap' : 'No captures'}</span>`}
          </div>
        </div>

        <button type="button" class="btn btn--secondary btn--full" id="chk-reset">${iconSvg('refresh', 16)}<span>${isId ? 'Ulangi Checkers' : 'Restart Checkers'}</span></button>
      </div>
    `;

    if (callout) {
      const targetBtn = container.querySelector(`[data-chk-r="${callout.r}"][data-chk-c="${callout.c}"]`);
      popCalloutBadge(targetBtn, callout.text, callout.variant);
    }

    container.querySelectorAll('[data-chk-mode]').forEach((btn) => {
      btn.addEventListener('click', () => init(btn.getAttribute('data-chk-mode')));
    });

    container.querySelectorAll('[data-chk-r]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (winner || (opponentMode === 'bot' && turn !== 'w')) return;
        const r = Number(btn.getAttribute('data-chk-r'));
        const c = Number(btn.getAttribute('data-chk-c'));
        const target = moves.find((m) => m.r === r && m.c === c);
        if (selected && target) {
          applyMove(selected.r, selected.c, target);
          return;
        }
        if (lockedJumpPiece) return;
        if (board[r][c]?.color === turn) {
          playTone('uiTap');
          selected = { r, c };
          moves = getCheckersMovesForPiece(board, r, c);
          render();
        }
      });
    });

    container.querySelector('#chk-reset')?.addEventListener('click', () => init(opponentMode));
  };

  init('bot');
  return () => {
    if (botTimeout) window.clearTimeout(botTimeout);
  };
}
