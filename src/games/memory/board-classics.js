import { getTrophyIllustrationSvg } from '../../components/game-art.js';
import { showToast } from '../../components/toast.js';
import { recordCompletedGame } from '../../services/guest.js';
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
import { escapeHtml, iconSvg } from '../../utils/helpers.js';
import { playTone } from '../../utils/sound.js';
import {
  checkConnectFourWinner,
  checkTicTacToeWinner,
  getAllCheckersMoves,
  getCheckersMovesForPiece
} from './board-classics-engine.js';

const KING_CROWN_SVG = '<svg class="checker-disc__crown" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 18h18v2H3v-2zm0-2l2-9 5 4 2-6 2 6 5-4 2 9H3z"/></svg>';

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
  let activeLevel = getGameLevelState('tic-tac-toe').currentLevel;
  let opponentMode = 'bot'; // 'bot' | 'local'
  let board = Array(9).fill(null);
  let turn = 'X';
  let winner = null;
  let winningLine = [];
  let lastAdvance = null;
  let botTimeout = null;

  const reset = (nextMode = opponentMode) => {
    if (botTimeout) window.clearTimeout(botTimeout);
    botTimeout = null;
    opponentMode = nextMode;
    board = Array(9).fill(null);
    turn = 'X';
    winner = null;
    winningLine = [];
    lastAdvance = null;
    shellControl?.markFinished?.(false);
    render();
  };

  const endGame = (res, line) => {
    winner = res;
    winningLine = line || [];
    shellControl?.markFinished?.(true);
    const spec = getLevelSpec(activeLevel);
    const outcome = res === 'X' ? 'win' : res === 'draw' ? 'draw' : 'loss';
    playTone(outcome === 'win' ? 'win' : 'tap');

    if (outcome === 'win' && opponentMode === 'bot') {
      lastAdvance = advanceGameLevelOnWin('tic-tac-toe', activeLevel);
      if (lastAdvance.newlyUnlocked) {
        showToast({ message: t('level.unlockedToast', { level: lastAdvance.unlockedLevel }), type: 'success' });
      }
    }

    const summary = recordCompletedGame({
      gameId: 'tic-tac-toe',
      gameTitle: game.title,
      category: game.category,
      mode: opponentMode === 'bot' ? `Solo vs AI · Lv.${activeLevel}` : 'Local 2P',
      result: outcome,
      score: outcome === 'win' ? Math.round(100 * spec.xpMult) : outcome === 'draw' ? 50 : 10,
      xpEarned: outcome === 'win' ? Math.round(game.xpBase * spec.xpMult) : 15,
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

    const spec = getLevelSpec(activeLevel);
    let pick = empty[Math.floor(Math.random() * empty.length)];

    if (activeLevel >= 7 && Math.random() < spec.aiSkill) {
      // Master minimax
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
    } else if (Math.random() < spec.aiSkill + 0.15) {
      // Immediate win or block
      let found = null;
      for (const sym of ['O', 'X']) {
        for (const idx of empty) {
          const copy = [...board];
          copy[idx] = sym;
          if (checkTicTacToeWinner(copy).winner === sym) {
            found = idx;
            break;
          }
        }
        if (found !== null) break;
      }
      if (found !== null) {
        pick = found;
      } else if (activeLevel >= 3 && empty.includes(4)) {
        pick = 4;
      }
    }

    board[pick] = 'O';
    playTone('tap');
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
    const nextLv = winner === 'X' && opponentMode === 'bot' ? lastAdvance?.nextLevel : null;
    const statusLabel = winner
      ? (winner === 'draw' ? (isId ? 'Seri!' : 'Draw!') : `${winner} ${isId ? 'Menang!' : 'Wins!'}`)
      : opponentMode === 'local'
        ? (isId ? `Giliran Pemain ${turn}` : `Player ${turn}’s Turn`)
        : (turn === 'X' ? (isId ? 'Giliranmu (X)' : 'Your Turn (X)') : t('play.aiTurn'));

    container.innerHTML = `
      <div class="bento-card" style="max-width:460px;margin-inline:auto;display:flex;flex-direction:column;align-items:center;gap:16px;">
        <div style="display:flex;gap:8px;width:100%;">
          <button type="button" class="btn btn--sm ${opponentMode === 'bot' ? 'btn--primary' : 'btn--secondary'}" data-ttt-mode="bot" style="flex:1;">${escapeHtml(t('play.vsAi'))}</button>
          <button type="button" class="btn btn--sm ${opponentMode === 'local' ? 'btn--primary' : 'btn--secondary'}" data-ttt-mode="local" style="flex:1;">${escapeHtml(t('play.local2p'))}</button>
        </div>

        ${opponentMode === 'bot' ? renderLevelBar('tic-tac-toe', { activeLevel, compact: true }) : ''}

        <div class="arena-hud-bar" style="width:100%;">
          <span class="badge badge--navy">${opponentMode === 'bot' ? (isId ? 'Kamu: X' : 'You: X') : 'P1: X'}</span>
          <span class="badge badge--teal">${escapeHtml(statusLabel)}</span>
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
              >
                ${cell ? `<span class="ttt-mark ttt-mark--${cell.toLowerCase()}">${cell}</span>` : ''}
              </button>
            `;
          }).join('')}
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:10px;width:100%;justify-content:center;">
          ${nextLv ? renderNextLevelButton(nextLv, 'ttt-next-level') : ''}
          <button type="button" class="btn btn--secondary" id="ttt-reset" style="flex:1;">
            ${iconSvg('refresh', 16)}<span>${escapeHtml(t('play.newRound'))}</span>
          </button>
        </div>
      </div>
    `;

    bindLevelBar(container, 'tic-tac-toe', (picked) => {
      activeLevel = picked;
      reset(opponentMode);
    });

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
          botTimeout = window.setTimeout(botMove, Math.round(300 * getLevelSpec(activeLevel).aiDelayMult));
        }
      });
    });

    container.querySelector('#ttt-next-level')?.addEventListener('click', () => {
      if (nextLv) {
        setGameLevel('tic-tac-toe', nextLv);
        activeLevel = nextLv;
        reset(opponentMode);
      }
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
  let activeLevel = getGameLevelState('connect-four').currentLevel;
  let opponentMode = 'bot';
  let grid = [];
  let turn = 1; // 1 = Player 1 (Gold), 2 = AI / Player 2 (Berry)
  let winner = null;
  let winningCells = [];
  let lastAdvance = null;
  let botTimeout = null;

  const reset = (nextMode = opponentMode) => {
    if (botTimeout) window.clearTimeout(botTimeout);
    botTimeout = null;
    opponentMode = nextMode;
    grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
    turn = 1;
    winner = null;
    winningCells = [];
    lastAdvance = null;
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
    const spec = getLevelSpec(activeLevel);
    const outcome = res === 1 ? 'win' : res === 'draw' ? 'draw' : 'loss';
    playTone(outcome === 'win' ? 'win' : 'tap');

    if (outcome === 'win' && opponentMode === 'bot') {
      lastAdvance = advanceGameLevelOnWin('connect-four', activeLevel);
      if (lastAdvance.newlyUnlocked) {
        showToast({ message: t('level.unlockedToast', { level: lastAdvance.unlockedLevel }), type: 'success' });
      }
    }

    const summary = recordCompletedGame({
      gameId: 'connect-four',
      gameTitle: game.title,
      category: game.category,
      mode: opponentMode === 'bot' ? `Solo vs AI · Lv.${activeLevel}` : 'Local 2P',
      result: outcome,
      score: outcome === 'win' ? Math.round(400 * spec.xpMult) : 120,
      xpEarned: outcome === 'win' ? Math.round(game.xpBase * spec.xpMult) : 20,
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

    const spec = getLevelSpec(activeLevel);
    let chosen = openCols[Math.floor(Math.random() * openCols.length)];

    if (Math.random() < spec.aiSkill + 0.1) {
      let tactical = null;
      // 1. Immediate win or block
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

      // 2. Strategic column scoring (center control + avoiding giving human an immediate winning ceiling at Lv.6+)
      if (tactical === null && activeLevel >= 4) {
        let bestSc = -999;
        let bestCols = [];
        for (const c of openCols) {
          const r = dropInCol(c, 2);
          let sc = (3 - Math.abs(3 - c)) * 2.4 + Math.random() * (activeLevel >= 8 ? 0.3 : 1.5);
          // Penalize moves that let human win right above on next turn
          if (activeLevel >= 6 && r > 0) {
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
    const isId = getLanguage() === 'id';
    const winSet = new Set(winningCells.map(([r, c]) => `${r}-${c}`));
    const nextLv = winner === 1 && opponentMode === 'bot' ? lastAdvance?.nextLevel : null;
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
      ? (winner === 'draw' ? (isId ? 'Seri!' : 'Draw!') : winner === 1 ? (opponentMode === 'bot' ? (isId ? 'Kamu Menang!' : 'You Win!') : (isId ? 'Pemain 1 Menang!' : 'Player 1 Wins!')) : (opponentMode === 'bot' ? (isId ? 'AI Menang!' : 'AI Wins!') : (isId ? 'Pemain 2 Menang!' : 'Player 2 Wins!')))
      : opponentMode === 'local'
        ? (turn === 1 ? (isId ? 'Pemain 1 (Emas) — Pilih Kolom' : 'Player 1 (Gold) — Tap Column') : (isId ? 'Pemain 2 (Merah) — Pilih Kolom' : 'Player 2 (Berry) — Tap Column'))
        : (turn === 1 ? (isId ? 'Giliranmu — Pilih Kolom' : 'Your Turn — Tap Column') : t('play.aiTurn'));

    container.innerHTML = `
      <div class="bento-card" style="max-width:540px;margin-inline:auto;display:flex;flex-direction:column;gap:14px;align-items:center;">
        <div style="display:flex;gap:8px;width:100%;">
          <button type="button" class="btn btn--sm ${opponentMode === 'bot' ? 'btn--primary' : 'btn--secondary'}" data-c4-mode="bot" style="flex:1;">${escapeHtml(t('play.vsAi'))}</button>
          <button type="button" class="btn btn--sm ${opponentMode === 'local' ? 'btn--primary' : 'btn--secondary'}" data-c4-mode="local" style="flex:1;">${escapeHtml(t('play.local2p'))}</button>
        </div>

        ${opponentMode === 'bot' ? renderLevelBar('connect-four', { activeLevel, compact: true }) : ''}

        <div class="arena-hud-bar" style="width:100%;">
          <span class="badge badge--yellow">${opponentMode === 'bot' ? (isId ? 'Kamu (Emas)' : 'You (Gold)') : (isId ? 'P1 (Emas)' : 'P1 (Gold)')}</span>
          <span class="badge badge--navy">${escapeHtml(statusText)}</span>
          <span class="badge badge--pink">${opponentMode === 'bot' ? (isId ? 'AI (Merah)' : 'AI (Berry)') : (isId ? 'P2 (Merah)' : 'P2 (Berry)')}</span>
        </div>
        <div class="c4-grid">${cells.join('')}</div>
        <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;">
          ${nextLv ? renderNextLevelButton(nextLv, 'c4-next-level') : ''}
          <button type="button" class="btn btn--secondary" id="c4-reset">${iconSvg('refresh', 16)}<span>${escapeHtml(t('play.newMatch'))}</span></button>
        </div>
      </div>
    `;

    bindLevelBar(container, 'connect-four', (picked) => {
      activeLevel = picked;
      reset(opponentMode);
    });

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
          botTimeout = window.setTimeout(botTurn, Math.round(360 * getLevelSpec(activeLevel).aiDelayMult));
        }
      });
    });

    container.querySelector('#c4-next-level')?.addEventListener('click', () => {
      if (nextLv) {
        setGameLevel('connect-four', nextLv);
        activeLevel = nextLv;
        reset(opponentMode);
      }
    });
    container.querySelector('#c4-reset')?.addEventListener('click', () => reset(opponentMode));
  };

  reset('bot');
  return () => {
    if (botTimeout) window.clearTimeout(botTimeout);
  };
}

export function mountCheckers(container, { game, shellControl = null, onFinish } = {}) {
  let activeLevel = getGameLevelState('checkers').currentLevel;
  let opponentMode = 'bot';
  let board = [];
  let turn = 'w';
  let selected = null;
  let lockedJumpPiece = null;
  let moves = [];
  let winner = null;
  let winReason = '';
  let lastAdvance = null;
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
    lastAdvance = null;
    shellControl?.markFinished?.(false);
    render();
  };

  const countColor = (color) => board.flat().filter((p) => p?.color === color).length;

  const finish = (winColor, reason = '') => {
    winner = winColor;
    winReason = reason;
    shellControl?.markFinished?.(true);
    const spec = getLevelSpec(activeLevel);
    const won = winColor === 'w';
    playTone(won ? 'win' : 'tap');

    if (won && opponentMode === 'bot') {
      lastAdvance = advanceGameLevelOnWin('checkers', activeLevel);
      if (lastAdvance.newlyUnlocked) {
        showToast({ message: t('level.unlockedToast', { level: lastAdvance.unlockedLevel }), type: 'success' });
      }
    }

    const summary = recordCompletedGame({
      gameId: 'checkers',
      gameTitle: game.title,
      category: game.category,
      mode: opponentMode === 'bot' ? `Solo vs AI · Lv.${activeLevel}` : 'Local 2P',
      result: won ? 'win' : 'loss',
      score: won ? Math.round(500 * spec.xpMult) : 120,
      xpEarned: won ? Math.round(game.xpBase * spec.xpMult) : 20,
      durationSec: 60
    });
    summary.newlyUnlocked.forEach((a) => showToast({ message: `Achievement Unlocked: ${a.title}`, type: 'info' }));
    if (typeof onFinish === 'function') onFinish();
    render();
  };

  const scheduleBotMove = () => {
    const spec = getLevelSpec(activeLevel);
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

      if (Math.random() > spec.aiSkill) {
        const pick = pool[Math.floor(Math.random() * pool.length)];
        applyMove(pick.fromR, pick.fromC, pick.move);
        return;
      }

      // Tactical scoring: crown promotion, captures, center safety & edge defense
      let best = pool[0];
      let bestScore = -999;
      pool.forEach((cand) => {
        let sc = Math.random() * 0.6;
        if (cand.move.cap) sc += 25;
        if (cand.move.r === 7) sc += 18; // King promotion
        if (cand.move.c === 0 || cand.move.c === 7) sc += 3; // Safe side rail
        sc += cand.move.r * 0.6;
        if (sc > bestScore) {
          bestScore = sc;
          best = cand;
        }
      });
      applyMove(best.fromR, best.fromC, best.move);
    }, Math.round(420 * spec.aiDelayMult));
  };

  const applyMove = (fromR, fromC, move) => {
    const isId = getLanguage() === 'id';
    const p = board[fromR][fromC];
    const promotedNow = !p.king && ((p.color === 'w' && move.r === 0) || (p.color === 'b' && move.r === 7));
    board[move.r][move.c] = { ...p, king: p.king || promotedNow };
    board[fromR][fromC] = null;
    if (move.cap) board[move.cap.r][move.cap.c] = null;
    playTone(move.cap || promotedNow ? 'success' : 'tap');

    if (countColor('b') === 0) { finish('w', isId ? 'Semua bidak merah berhasil ditangkap.' : 'All crimson pieces captured.'); return; }
    if (countColor('w') === 0) { finish('b', isId ? 'Semua bidak putih berhasil ditangkap.' : 'All light pieces captured.'); return; }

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
      finish(turn === 'w' ? 'b' : 'w', `${turn === 'w' ? (isId ? 'Putih' : 'Light') : (isId ? 'Merah' : 'Crimson')} ${isId ? 'tidak punya langkah legal.' : 'has no legal moves.'}`);
      return;
    }

    render();

    if (opponentMode === 'bot' && turn === 'b' && !winner) {
      scheduleBotMove();
    }
  };

  const render = () => {
    const isId = getLanguage() === 'id';
    if (winner) {
      const nextLv = winner === 'w' && opponentMode === 'bot' ? lastAdvance?.nextLevel : null;
      const title = opponentMode === 'local'
        ? (winner === 'w' ? (isId ? 'Pemain 1 (Putih) Menang!' : 'Player 1 (Light) Wins!') : (isId ? 'Pemain 2 (Merah) Menang!' : 'Player 2 (Crimson) Wins!'))
        : (winner === 'w' ? (isId ? 'Menang Checkers!' : 'Checkers Victory!') : (isId ? 'AI Menang Checkers' : 'AI Wins Checkers'));
      container.innerHTML = `
        <div class="bento-card" style="max-width:500px;margin-inline:auto;text-align:center;display:flex;flex-direction:column;align-items:center;gap:16px;">
          ${getTrophyIllustrationSvg()}
          <h1 class="section-h2">${escapeHtml(title)}</h1>
          ${winReason ? `<p style="color:var(--ink-secondary);">${escapeHtml(winReason)}</p>` : ''}
          <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;">
            ${nextLv ? renderNextLevelButton(nextLv, 'chk-next-level') : ''}
            <button type="button" class="btn btn--primary" id="chk-replay">${iconSvg('refresh', 16)}<span>${escapeHtml(t('play.playAgain'))}</span></button>
          </div>
        </div>
      `;
      container.querySelector('#chk-next-level')?.addEventListener('click', () => {
        if (nextLv) {
          setGameLevel('checkers', nextLv);
          activeLevel = nextLv;
          init(opponentMode);
        }
      });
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
            ${p ? `<span class="checker-disc ${p.color === 'w' ? 'checker-disc--light' : 'checker-disc--dark'}">${p.king ? KING_CROWN_SVG : ''}</span>` : ''}
            ${isTarget ? '<span class="chess-sq__dot"></span>' : ''}
          </button>
        `);
      }
    }

    const turnText = lockedJumpPiece
      ? (isId ? 'Lompatan Berantai!' : 'Chain Jump Available!')
      : opponentMode === 'local'
        ? (turn === 'w' ? (isId ? 'Giliran P1 (Putih)' : 'Player 1 Turn (Light)') : (isId ? 'Giliran P2 (Merah)' : 'Player 2 Turn (Crimson)'))
        : (turn === 'w' ? t('play.yourTurn') : t('play.aiTurn'));

    container.innerHTML = `
      <div class="chess-board-wrap">
        <div style="display:flex;gap:8px;width:100%;">
          <button type="button" class="btn btn--sm ${opponentMode === 'bot' ? 'btn--primary' : 'btn--secondary'}" data-chk-mode="bot" style="flex:1;">${escapeHtml(t('play.vsAi'))}</button>
          <button type="button" class="btn btn--sm ${opponentMode === 'local' ? 'btn--primary' : 'btn--secondary'}" data-chk-mode="local" style="flex:1;">${escapeHtml(t('play.local2p'))}</button>
        </div>
        ${opponentMode === 'bot' ? renderLevelBar('checkers', { activeLevel, compact: true }) : ''}
        <div class="arena-hud-bar">
          <span class="badge badge--navy tabular-nums">${opponentMode === 'bot' ? (isId ? 'Kamu' : 'You') : 'P1'} (${isId ? 'Putih' : 'Light'}): ${countColor('w')}</span>
          <span class="badge badge--teal">${escapeHtml(turnText)}</span>
          <span class="badge badge--neutral tabular-nums">${opponentMode === 'bot' ? 'AI' : 'P2'} (${isId ? 'Merah' : 'Crimson'}): ${countColor('b')}</span>
        </div>
        <div class="chess-board">${cells.join('')}</div>
        <button type="button" class="btn btn--secondary" id="chk-reset">${iconSvg('refresh', 16)}<span>${isId ? 'Ulangi Checkers' : 'Restart Checkers'}</span></button>
      </div>
    `;

    bindLevelBar(container, 'checkers', (picked) => {
      activeLevel = picked;
      init(opponentMode);
    });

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
