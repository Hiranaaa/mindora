import { getTrophyIllustrationSvg } from '../../components/game-art.js';
import { showToast } from '../../components/toast.js';
import { recordCompletedGame } from '../../services/guest.js';
import { iconSvg } from '../../utils/helpers.js';
import { playTone } from '../../utils/sound.js';

export function mountTicTacToe(container, { game, onFinish } = {}) {
  let board = Array(9).fill(null);
  let winner = null;
  let botTimeout = null;

  const checkWin = (b) => {
    const lines = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8],
      [0, 3, 6], [1, 4, 7], [2, 5, 8],
      [0, 4, 8], [2, 4, 6]
    ];
    for (const [a, c, d] of lines) {
      if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
    }
    return b.every(Boolean) ? 'draw' : null;
  };

  const reset = () => {
    if (botTimeout) window.clearTimeout(botTimeout);
    board = Array(9).fill(null);
    winner = null;
    render();
  };

  const endGame = (res) => {
    winner = res;
    const outcome = res === 'X' ? 'win' : res === 'draw' ? 'draw' : 'loss';
    playTone(outcome === 'win' ? 'win' : 'tap');
    const summary = recordCompletedGame({
      gameId: 'tic-tac-toe',
      gameTitle: game.title,
      category: game.category,
      mode: 'Solo vs Bot',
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
    const empty = board.map((v, i) => (v === null ? i : -1)).filter((i) => i !== -1);
    if (!empty.length) return;
    // Win or block
    for (const sym of ['O', 'X']) {
      for (const idx of empty) {
        const copy = [...board];
        copy[idx] = sym;
        if (checkWin(copy) === sym) {
          board[idx] = 'O';
          const res = checkWin(board);
          if (res) endGame(res);
          else render();
          return;
        }
      }
    }
    const pick = empty.includes(4) ? 4 : empty[Math.floor(Math.random() * empty.length)];
    board[pick] = 'O';
    const res = checkWin(board);
    if (res) endGame(res);
    else render();
  };

  const render = () => {
    container.innerHTML = `
      <div class="bento-card" style="max-width:440px;margin-inline:auto;display:flex;flex-direction:column;align-items:center;gap:20px;">
        <div class="arena-hud-bar" style="width:100%;">
          <span class="badge badge--navy">You: X</span>
          <span class="badge badge--teal">${winner ? (winner === 'draw' ? 'Draw!' : `${winner} Wins!`) : 'Your Turn'}</span>
          <span class="badge badge--neutral">Bot: O</span>
        </div>

        <div class="mini-board-3x3">
          ${board.map((cell, idx) => `
            <button type="button" data-ttt="${idx}" ${cell || winner ? 'disabled' : ''} style="color:${cell === 'X' ? 'var(--brand-navy)' : 'var(--accent-teal)'};">
              ${cell || ''}
            </button>
          `).join('')}
        </div>

        <button type="button" class="btn btn--secondary btn--full" id="ttt-reset">
          ${iconSvg('refresh', 16)}<span>New Round</span>
        </button>
      </div>
    `;

    container.querySelectorAll('[data-ttt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-ttt'));
        if (board[idx] || winner) return;
        board[idx] = 'X';
        playTone('tap');
        const res = checkWin(board);
        if (res) {
          endGame(res);
          return;
        }
        render();
        botTimeout = window.setTimeout(botMove, 300);
      });
    });

    container.querySelector('#ttt-reset')?.addEventListener('click', reset);
  };

  reset();
  return () => {
    if (botTimeout) window.clearTimeout(botTimeout);
  };
}

export function mountConnectFour(container, { game, onFinish } = {}) {
  const ROWS = 6;
  const COLS = 7;
  let grid = [];
  let turn = 1; // 1 = Player (Yellow), 2 = Bot (Pink)
  let winner = null;
  let botTimeout = null;

  const reset = () => {
    if (botTimeout) window.clearTimeout(botTimeout);
    grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
    turn = 1;
    winner = null;
    render();
  };

  const checkWinner = (g) => {
    const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
    for (let r = 0; r < ROWS; r += 1) {
      for (let c = 0; c < COLS; c += 1) {
        const p = g[r][c];
        if (!p) continue;
        for (const [dr, dc] of dirs) {
          let count = 1;
          for (let k = 1; k < 4; k += 1) {
            const nr = r + dr * k;
            const nc = c + dc * k;
            if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && g[nr][nc] === p) count += 1;
          }
          if (count === 4) return p;
        }
      }
    }
    return g[0].every((v) => v !== 0) ? 'draw' : null;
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

  const finish = (res) => {
    winner = res;
    const outcome = res === 1 ? 'win' : res === 'draw' ? 'draw' : 'loss';
    playTone(outcome === 'win' ? 'win' : 'tap');
    const summary = recordCompletedGame({
      gameId: 'connect-four',
      gameTitle: game.title,
      category: game.category,
      mode: 'Solo vs Bot',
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
    const openCols = Array.from({ length: COLS }, (_, c) => c).filter((c) => grid[0][c] === 0);
    if (!openCols.length) return;
    let chosen = openCols[Math.floor(Math.random() * openCols.length)];
    searchLoop: for (const p of [2, 1]) {
      for (const c of openCols) {
        const r = dropInCol(c, p);
        const w = checkWinner(grid);
        grid[r][c] = 0;
        if (w === p) {
          chosen = c;
          break searchLoop;
        }
      }
    }
    dropInCol(chosen, 2);
    playTone('tap');
    const res = checkWinner(grid);
    if (res) finish(res);
    else {
      turn = 1;
      render();
    }
  };

  const render = () => {
    const cells = [];
    for (let r = 0; r < ROWS; r += 1) {
      for (let c = 0; c < COLS; c += 1) {
        const v = grid[r][c];
        cells.push(`
          <button
            type="button"
            class="c4-slot ${v === 1 ? 'c4-slot--p1' : v === 2 ? 'c4-slot--p2' : ''}"
            data-c4-col="${c}"
            ${winner || turn !== 1 || grid[0][c] !== 0 ? 'disabled' : ''}
            aria-label="Drop disc in column ${c + 1}"
          ></button>
        `);
      }
    }

    container.innerHTML = `
      <div class="bento-card" style="max-width:540px;margin-inline:auto;display:flex;flex-direction:column;gap:16px;align-items:center;">
        <div class="arena-hud-bar" style="width:100%;">
          <span class="badge badge--yellow">You (Yellow)</span>
          <span class="badge badge--navy">${winner ? (winner === 'draw' ? 'Draw!' : winner === 1 ? 'You Win!' : 'Bot Wins!') : turn === 1 ? 'Your Turn — Tap Column' : 'Bot Thinking...'}</span>
          <span class="badge badge--pink">Bot (Pink)</span>
        </div>
        <div class="c4-grid">${cells.join('')}</div>
        <button type="button" class="btn btn--secondary" id="c4-reset">${iconSvg('refresh', 16)}<span>New Match</span></button>
      </div>
    `;

    container.querySelectorAll('[data-c4-col]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (winner || turn !== 1) return;
        const col = Number(btn.getAttribute('data-c4-col'));
        if (dropInCol(col, 1) === -1) return;
        playTone('tap');
        const res = checkWinner(grid);
        if (res) {
          finish(res);
          return;
        }
        turn = 2;
        render();
        botTimeout = window.setTimeout(botTurn, 380);
      });
    });

    container.querySelector('#c4-reset')?.addEventListener('click', reset);
  };

  reset();
  return () => {
    if (botTimeout) window.clearTimeout(botTimeout);
  };
}

export function mountCheckers(container, { game, onFinish } = {}) {
  let board = [];
  let turn = 'w';
  let selected = null;
  let moves = [];
  let winner = null;
  let botTimeout = null;

  const init = () => {
    if (botTimeout) window.clearTimeout(botTimeout);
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
    moves = [];
    winner = null;
    render();
  };

  const getMovesForPiece = (r, c) => {
    const p = board[r][c];
    if (!p) return [];
    const dirs = p.king ? [-1, 1] : p.color === 'w' ? [-1] : [1];
    const result = [];
    dirs.forEach((dr) => {
      [-1, 1].forEach((dc) => {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          if (!board[nr][nc]) result.push({ r: nr, c: nc, cap: null });
          else if (board[nr][nc].color !== p.color) {
            const jr = nr + dr;
            const jc = nc + dc;
            if (jr >= 0 && jr < 8 && jc >= 0 && jc < 8 && !board[jr][jc]) {
              result.push({ r: jr, c: jc, cap: { r: nr, c: nc } });
            }
          }
        }
      });
    });
    return result;
  };

  const countColor = (color) => board.flat().filter((p) => p?.color === color).length;

  const finish = (winColor) => {
    winner = winColor;
    const won = winColor === 'w';
    playTone(won ? 'win' : 'tap');
    const summary = recordCompletedGame({
      gameId: 'checkers',
      gameTitle: game.title,
      category: game.category,
      mode: 'Solo vs Bot',
      result: won ? 'win' : 'loss',
      score: won ? 500 : 120,
      xpEarned: won ? game.xpBase : 20,
      durationSec: 60
    });
    summary.newlyUnlocked.forEach((a) => showToast({ message: `Achievement Unlocked: ${a.title}`, type: 'info' }));
    if (typeof onFinish === 'function') onFinish();
    render();
  };

  const applyMove = (fromR, fromC, move) => {
    const p = board[fromR][fromC];
    board[move.r][move.c] = { ...p };
    board[fromR][fromC] = null;
    if (move.cap) board[move.cap.r][move.cap.c] = null;
    if ((p.color === 'w' && move.r === 0) || (p.color === 'b' && move.r === 7)) {
      board[move.r][move.c].king = true;
    }
    playTone(move.cap ? 'success' : 'tap');

    if (countColor('b') === 0) { finish('w'); return; }
    if (countColor('w') === 0) { finish('b'); return; }

    turn = turn === 'w' ? 'b' : 'w';
    selected = null;
    moves = [];
    render();

    if (turn === 'b' && !winner) {
      botTimeout = window.setTimeout(() => {
        const all = [];
        for (let r = 0; r < 8; r += 1) {
          for (let c = 0; c < 8; c += 1) {
            if (board[r][c]?.color === 'b') {
              getMovesForPiece(r, c).forEach((m) => all.push({ r, c, m }));
            }
          }
        }
        if (!all.length) { finish('w'); return; }
        const captures = all.filter((x) => x.m.cap);
        const pick = (captures.length ? captures : all)[Math.floor(Math.random() * (captures.length ? captures.length : all.length))];
        applyMove(pick.r, pick.c, pick.m);
      }, 420);
    }
  };

  const render = () => {
    if (winner) {
      container.innerHTML = `
        <div class="bento-card" style="max-width:500px;margin-inline:auto;text-align:center;display:flex;flex-direction:column;align-items:center;gap:16px;">
          ${getTrophyIllustrationSvg()}
          <h1 class="section-h2">${winner === 'w' ? 'Checkers Victory!' : 'Bot Wins Checkers'}</h1>
          <button type="button" class="btn btn--primary" id="chk-replay">${iconSvg('refresh', 16)}<span>Play Again</span></button>
        </div>
      `;
      container.querySelector('#chk-replay')?.addEventListener('click', init);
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
            ${p ? `<span style="width:74%;height:74%;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:0.75rem;font-weight:800;border:2px solid #20233A;background:${p.color === 'w' ? '#FFFFFF' : '#253C78'};color:${p.color === 'w' ? '#20233A' : '#FFFFFF'};">${p.king ? 'K' : ''}</span>` : ''}
            ${isTarget ? '<span class="chess-sq__dot"></span>' : ''}
          </button>
        `);
      }
    }

    container.innerHTML = `
      <div class="chess-board-wrap">
        <div class="arena-hud-bar">
          <span class="badge badge--navy tabular-nums">You (White): ${countColor('w')}</span>
          <span class="badge badge--teal">${turn === 'w' ? 'Your Turn' : 'Bot Moving...'}</span>
          <span class="badge badge--neutral tabular-nums">Bot (Navy): ${countColor('b')}</span>
        </div>
        <div class="chess-board">${cells.join('')}</div>
        <button type="button" class="btn btn--secondary" id="chk-reset">${iconSvg('refresh', 16)}<span>Restart Checkers</span></button>
      </div>
    `;

    container.querySelectorAll('[data-chk-r]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (turn !== 'w' || winner) return;
        const r = Number(btn.getAttribute('data-chk-r'));
        const c = Number(btn.getAttribute('data-chk-c'));
        const target = moves.find((m) => m.r === r && m.c === c);
        if (selected && target) {
          applyMove(selected.r, selected.c, target);
          return;
        }
        if (board[r][c]?.color === 'w') {
          selected = { r, c };
          moves = getMovesForPiece(r, c);
          render();
        }
      });
    });

    container.querySelector('#chk-reset')?.addEventListener('click', init);
  };

  init();
  return () => {
    if (botTimeout) window.clearTimeout(botTimeout);
  };
}
