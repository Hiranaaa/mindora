import { getTrophyIllustrationSvg } from '../../components/game-art.js';
import { showToast } from '../../components/toast.js';
import { recordCompletedGame } from '../../services/guest.js';
import { iconSvg } from '../../utils/helpers.js';
import { playTone } from '../../utils/sound.js';
import {
  checkConnectFourWinner,
  checkTicTacToeWinner,
  getAllCheckersMoves,
  getCheckersMovesForPiece
} from './board-classics-engine.js';

export function mountTicTacToe(container, { game, shellControl = null, onFinish } = {}) {
  let opponentMode = 'bot'; // 'bot' | 'local'
  let board = Array(9).fill(null);
  let turn = 'X';
  let winner = null;
  let winningLine = [];
  let botTimeout = null;

  const reset = (nextMode = opponentMode) => {
    if (botTimeout) window.clearTimeout(botTimeout);
    botTimeout = null;
    opponentMode = nextMode;
    board = Array(9).fill(null);
    turn = 'X';
    winner = null;
    winningLine = [];
    shellControl?.markFinished?.(false);
    render();
  };

  const endGame = (res, line) => {
    winner = res;
    winningLine = line || [];
    shellControl?.markFinished?.(true);
    const outcome = res === 'X' ? 'win' : res === 'draw' ? 'draw' : 'loss';
    playTone(outcome === 'win' ? 'win' : 'tap');
    const summary = recordCompletedGame({
      gameId: 'tic-tac-toe',
      gameTitle: game.title,
      category: game.category,
      mode: opponentMode === 'bot' ? 'Solo vs AI' : 'Local 2P',
      result: outcome,
      score: outcome === 'win' ? 100 : outcome === 'draw' ? 50 : 10,
      xpEarned: outcome === 'win' ? game.xpBase : 15,
      durationSec: 15
    });
    summary.newlyUnlocked.forEach((a) => showToast({ message: `Achievement Unlocked: ${a.title}`, type: 'info' }));
    if (typeof onFinish === 'function') onFinish();
    render();
  };

  const botMove = () => {
    if (winner || turn !== 'O' || opponentMode !== 'bot') return;
    const empty = board.map((v, i) => (v === null ? i : -1)).filter((i) => i !== -1);
    if (!empty.length) return;

    for (const sym of ['O', 'X']) {
      for (const idx of empty) {
        const copy = [...board];
        copy[idx] = sym;
        if (checkTicTacToeWinner(copy).winner === sym) {
          board[idx] = 'O';
          const res = checkTicTacToeWinner(board);
          if (res.winner) endGame(res.winner, res.line);
          else {
            turn = 'X';
            render();
          }
          return;
        }
      }
    }

    const pick = empty.includes(4) ? 4 : empty[Math.floor(Math.random() * empty.length)];
    board[pick] = 'O';
    const res = checkTicTacToeWinner(board);
    if (res.winner) endGame(res.winner, res.line);
    else {
      turn = 'X';
      render();
    }
  };

  const render = () => {
    const winSet = new Set(winningLine);
    const statusLabel = winner
      ? (winner === 'draw' ? 'Draw!' : `${winner} Wins!`)
      : opponentMode === 'local'
        ? `Player ${turn}’s Turn`
        : (turn === 'X' ? 'Your Turn (X)' : 'AI Thinking...');

    container.innerHTML = `
      <div class="bento-card" style="max-width:440px;margin-inline:auto;display:flex;flex-direction:column;align-items:center;gap:18px;">
        <div style="display:flex;gap:8px;width:100%;">
          <button type="button" class="btn btn--sm ${opponentMode === 'bot' ? 'btn--primary' : 'btn--secondary'}" data-ttt-mode="bot" style="flex:1;">vs AI</button>
          <button type="button" class="btn btn--sm ${opponentMode === 'local' ? 'btn--primary' : 'btn--secondary'}" data-ttt-mode="local" style="flex:1;">Local 2P</button>
        </div>

        <div class="arena-hud-bar" style="width:100%;">
          <span class="badge badge--navy">${opponentMode === 'bot' ? 'You: X' : 'P1: X'}</span>
          <span class="badge badge--teal">${statusLabel}</span>
          <span class="badge badge--neutral">${opponentMode === 'bot' ? 'AI: O' : 'P2: O'}</span>
        </div>

        <div class="mini-board-3x3">
          ${board.map((cell, idx) => {
            const isLocked = Boolean(cell) || Boolean(winner) || (opponentMode === 'bot' && turn !== 'X');
            const isWinCell = winSet.has(idx);
            return `
              <button
                type="button"
                class="${isWinCell ? 'is-win-cell' : ''}"
                data-ttt="${idx}"
                ${isLocked ? 'disabled' : ''}
                style="color:${cell === 'X' ? 'var(--brand-primary)' : 'var(--accent-board)'};"
              >
                ${cell || ''}
              </button>
            `;
          }).join('')}
        </div>

        <button type="button" class="btn btn--secondary btn--full" id="ttt-reset">
          ${iconSvg('refresh', 16)}<span>New Round</span>
        </button>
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
        playTone('tap');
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
  let turn = 1; // 1 = Player 1 (Gold), 2 = AI / Player 2 (Terracotta)
  let winner = null;
  let winningCells = [];
  let botTimeout = null;

  const reset = (nextMode = opponentMode) => {
    if (botTimeout) window.clearTimeout(botTimeout);
    botTimeout = null;
    opponentMode = nextMode;
    grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
    turn = 1;
    winner = null;
    winningCells = [];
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
    playTone(outcome === 'win' ? 'win' : 'tap');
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
  };

  const botTurn = () => {
    if (winner || turn !== 2 || opponentMode !== 'bot') return;
    const openCols = Array.from({ length: COLS }, (_, c) => c).filter((c) => grid[0][c] === 0);
    if (!openCols.length) return;
    let chosen = openCols[Math.floor(Math.random() * openCols.length)];
    searchLoop: for (const p of [2, 1]) {
      for (const c of openCols) {
        const r = dropInCol(c, p);
        const w = checkConnectFourWinner(grid).winner;
        grid[r][c] = 0;
        if (w === p) {
          chosen = c;
          break searchLoop;
        }
      }
    }
    dropInCol(chosen, 2);
    playTone('tap');
    const res = checkConnectFourWinner(grid);
    if (res.winner) finish(res.winner, res.cells);
    else {
      turn = 1;
      render();
    }
  };

  const render = () => {
    const winSet = new Set(winningCells.map(([r, c]) => `${r}-${c}`));
    const cells = [];
    for (let r = 0; r < ROWS; r += 1) {
      for (let c = 0; c < COLS; c += 1) {
        const v = grid[r][c];
        const isWin = winSet.has(`${r}-${c}`);
        const locked = Boolean(winner) || (opponentMode === 'bot' && turn !== 1) || grid[0][c] !== 0;
        cells.push(`
          <button
            type="button"
            class="c4-slot ${v === 1 ? 'c4-slot--p1' : v === 2 ? 'c4-slot--p2' : ''} ${isWin ? 'is-win-cell' : ''}"
            data-c4-col="${c}"
            ${locked ? 'disabled' : ''}
            aria-label="Drop disc in column ${c + 1}"
          ></button>
        `);
      }
    }

    const statusText = winner
      ? (winner === 'draw' ? 'Draw!' : winner === 1 ? (opponentMode === 'bot' ? 'You Win!' : 'Player 1 Wins!') : (opponentMode === 'bot' ? 'AI Wins!' : 'Player 2 Wins!'))
      : opponentMode === 'local'
        ? (turn === 1 ? 'Player 1 (Gold) — Tap Column' : 'Player 2 (Berry) — Tap Column')
        : (turn === 1 ? 'Your Turn — Tap Column' : 'AI Thinking...');

    container.innerHTML = `
      <div class="bento-card" style="max-width:540px;margin-inline:auto;display:flex;flex-direction:column;gap:16px;align-items:center;">
        <div style="display:flex;gap:8px;width:100%;">
          <button type="button" class="btn btn--sm ${opponentMode === 'bot' ? 'btn--primary' : 'btn--secondary'}" data-c4-mode="bot" style="flex:1;">vs AI</button>
          <button type="button" class="btn btn--sm ${opponentMode === 'local' ? 'btn--primary' : 'btn--secondary'}" data-c4-mode="local" style="flex:1;">Local 2P</button>
        </div>
        <div class="arena-hud-bar" style="width:100%;">
          <span class="badge badge--yellow">${opponentMode === 'bot' ? 'You (Gold)' : 'P1 (Gold)'}</span>
          <span class="badge badge--navy">${statusText}</span>
          <span class="badge badge--pink">${opponentMode === 'bot' ? 'AI (Berry)' : 'P2 (Berry)'}</span>
        </div>
        <div class="c4-grid">${cells.join('')}</div>
        <button type="button" class="btn btn--secondary" id="c4-reset">${iconSvg('refresh', 16)}<span>New Match</span></button>
      </div>
    `;

    container.querySelectorAll('[data-c4-mode]').forEach((btn) => {
      btn.addEventListener('click', () => reset(btn.getAttribute('data-c4-mode')));
    });

    container.querySelectorAll('[data-c4-col]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (winner || (opponentMode === 'bot' && turn !== 1)) return;
        const col = Number(btn.getAttribute('data-c4-col'));
        if (dropInCol(col, turn) === -1) return;
        playTone('tap');
        const res = checkConnectFourWinner(grid);
        if (res.winner) {
          finish(res.winner, res.cells);
          return;
        }
        turn = turn === 1 ? 2 : 1;
        render();
        if (opponentMode === 'bot' && turn === 2) {
          botTimeout = window.setTimeout(botTurn, 380);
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
    playTone(won ? 'win' : 'tap');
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
        finish('w', 'AI has no legal moves left.');
        return;
      }
      const captures = all.filter((x) => x.move.cap);
      const pool = captures.length ? captures : all;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      applyMove(pick.fromR, pick.fromC, pick.move);
    }, 420);
  };

  const applyMove = (fromR, fromC, move) => {
    const p = board[fromR][fromC];
    const promotedNow = !p.king && ((p.color === 'w' && move.r === 0) || (p.color === 'b' && move.r === 7));
    board[move.r][move.c] = { ...p, king: p.king || promotedNow };
    board[fromR][fromC] = null;
    if (move.cap) board[move.cap.r][move.cap.c] = null;
    playTone(move.cap ? 'success' : 'tap');

    if (countColor('b') === 0) { finish('w', 'All dark pieces captured.'); return; }
    if (countColor('w') === 0) { finish('b', 'All light pieces captured.'); return; }

    // Multi-jump capture continuation if same piece has another capture (and wasn't just crowned)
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

    // Check stalemate / blocked condition for BOTH White and Black
    const nextLegal = getAllCheckersMoves(board, turn);
    if (nextLegal.length === 0) {
      finish(turn === 'w' ? 'b' : 'w', `${turn === 'w' ? 'Light' : 'Dark'} has no legal moves.`);
      return;
    }

    render();

    if (opponentMode === 'bot' && turn === 'b' && !winner) {
      scheduleBotMove();
    }
  };

  const render = () => {
    if (winner) {
      const title = opponentMode === 'local'
        ? (winner === 'w' ? 'Player 1 (Light) Wins!' : 'Player 2 (Crimson) Wins!')
        : (winner === 'w' ? 'Checkers Victory!' : 'AI Wins Checkers');
      container.innerHTML = `
        <div class="bento-card" style="max-width:500px;margin-inline:auto;text-align:center;display:flex;flex-direction:column;align-items:center;gap:16px;">
          ${getTrophyIllustrationSvg()}
          <h1 class="section-h2">${title}</h1>
          ${winReason ? `<p style="color:var(--ink-secondary);">${winReason}</p>` : ''}
          <button type="button" class="btn btn--primary" id="chk-replay">${iconSvg('refresh', 16)}<span>Play Again</span></button>
        </div>
      `;
      container.querySelector('#chk-replay')?.addEventListener('click', () => init(opponentMode));
      return;
    }

    const cells = [];
    for (let r = 0; r < 8; r += 1) {
      for (let c = 0; c < 8; c += 1) {
        const dark = (r + c) % 2 === 1;
        const p = board[r][c];
        const isSel = selected?.r === r && selected?.c === c;
        const isTarget = moves.some((m) => m.r === r && m.c === c);
        cells.push(`
          <button
            type="button"
            class="chess-sq ${dark ? 'chess-sq--dark' : 'chess-sq--light'} ${isSel ? 'chess-sq--selected' : ''}"
            data-chk-r="${r}"
            data-chk-c="${c}"
          >
            ${p ? `<span class="checker-disc ${p.color === 'w' ? 'checker-disc--light' : 'checker-disc--dark'}">${p.king ? 'K' : ''}</span>` : ''}
            ${isTarget ? '<span class="chess-sq__dot"></span>' : ''}
          </button>
        `);
      }
    }

    const turnText = lockedJumpPiece
      ? 'Chain Jump Available!'
      : opponentMode === 'local'
        ? (turn === 'w' ? 'Player 1 Turn (Light)' : 'Player 2 Turn (Crimson)')
        : (turn === 'w' ? 'Your Turn' : 'AI Moving...');

    container.innerHTML = `
      <div class="chess-board-wrap">
        <div style="display:flex;gap:8px;width:100%;">
          <button type="button" class="btn btn--sm ${opponentMode === 'bot' ? 'btn--primary' : 'btn--secondary'}" data-chk-mode="bot" style="flex:1;">vs AI</button>
          <button type="button" class="btn btn--sm ${opponentMode === 'local' ? 'btn--primary' : 'btn--secondary'}" data-chk-mode="local" style="flex:1;">Local 2P</button>
        </div>
        <div class="arena-hud-bar">
          <span class="badge badge--navy tabular-nums">${opponentMode === 'bot' ? 'You' : 'P1'} (Light): ${countColor('w')}</span>
          <span class="badge badge--teal">${turnText}</span>
          <span class="badge badge--neutral tabular-nums">${opponentMode === 'bot' ? 'AI' : 'P2'} (Crimson): ${countColor('b')}</span>
        </div>
        <div class="chess-board">${cells.join('')}</div>
        <button type="button" class="btn btn--secondary" id="chk-reset">${iconSvg('refresh', 16)}<span>Restart Checkers</span></button>
      </div>
    `;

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
