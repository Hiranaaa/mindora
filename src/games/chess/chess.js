import { getAvatarSvg, getTrophyIllustrationSvg } from '../../components/game-art.js';
import { openConfirmModal } from '../../components/modal.js';
import { showToast } from '../../components/toast.js';
import { ensureGuestProfile, recordCompletedGame } from '../../services/guest.js';
import { escapeHtml, formatTime, iconSvg } from '../../utils/helpers.js';
import { playTone } from '../../utils/sound.js';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

function pieceSvg(type, color, size = 34) {
  const fill = color === 'w' ? '#FFFFFF' : '#20233A';
  const stroke = color === 'w' ? '#20233A' : '#FFFFFF';
  const accentStroke = color === 'w' ? '#20233A' : '#20233A';

  const shapes = {
    p: `<circle cx="16" cy="10" r="4.5" fill="${fill}" stroke="${accentStroke}" stroke-width="1.6"/>
        <path d="M10 25h12l-2-9h-8l-2 9z" fill="${fill}" stroke="${accentStroke}" stroke-width="1.6"/>
        <rect x="8" y="25" width="16" height="3" rx="1.5" fill="${fill}" stroke="${accentStroke}" stroke-width="1.5"/>`,
    r: `<path d="M9 7h3v3h2.5V7h3v3H20V7h3v6l-2 2v9l2 2H9l2-2v-9l-2-2V7z" fill="${fill}" stroke="${accentStroke}" stroke-width="1.6" stroke-linejoin="round"/>
        <line x1="11" y1="15" x2="21" y2="15" stroke="${stroke}" stroke-width="1.4"/>`,
    n: `<path d="M10 26h13v-3l-2-9c0-4-3-7-7-7l-1-2-3 2 1 3-3 3 2 3 4-1-1 4-3 4v3z" fill="${fill}" stroke="${accentStroke}" stroke-width="1.6" stroke-linejoin="round"/>
        <circle cx="14.5" cy="11.5" r="1.1" fill="${stroke}"/>`,
    b: `<circle cx="16" cy="6.5" r="2" fill="${fill}" stroke="${accentStroke}" stroke-width="1.5"/>
        <path d="M16 9c-4 2.5-5 6.5-3.5 10.5L10 25h12l-2.5-5.5C21 15.5 20 11.5 16 9z" fill="${fill}" stroke="${accentStroke}" stroke-width="1.6"/>
        <line x1="13" y1="14" x2="19" y2="14" stroke="${stroke}" stroke-width="1.4"/>`,
    q: `<circle cx="7" cy="10" r="1.7" fill="${fill}" stroke="${accentStroke}" stroke-width="1.4"/>
        <circle cx="16" cy="7" r="1.9" fill="${fill}" stroke="${accentStroke}" stroke-width="1.4"/>
        <circle cx="25" cy="10" r="1.7" fill="${fill}" stroke="${accentStroke}" stroke-width="1.4"/>
        <path d="M8 12l4 6 4-9 4 9 4-6-2 13H10L8 12z" fill="${fill}" stroke="${accentStroke}" stroke-width="1.6" stroke-linejoin="round"/>`,
    k: `<line x1="16" y1="4.5" x2="16" y2="10.5" stroke="${accentStroke}" stroke-width="2" stroke-linecap="round"/>
        <line x1="13" y1="7" x2="19" y2="7" stroke="${accentStroke}" stroke-width="2" stroke-linecap="round"/>
        <path d="M9 14c0-2.5 2.2-4 4.5-4 1.3 0 2.5.8 2.5.8s1.2-.8 2.5-.8c2.3 0 4.5 1.5 4.5 4 0 3.5-2.5 6.5-2.5 11h-9C11.5 20.5 9 17.5 9 14z" fill="${fill}" stroke="${accentStroke}" stroke-width="1.6"/>`
  };

  return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" fill="none" aria-hidden="true">${shapes[type] || ''}</svg>`;
}

function initialBoard() {
  const b = Array.from({ length: 8 }, () => Array(8).fill(null));
  const backRank = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  for (let c = 0; c < 8; c += 1) {
    b[0][c] = { type: backRank[c], color: 'b' };
    b[1][c] = { type: 'p', color: 'b' };
    b[6][c] = { type: 'p', color: 'w' };
    b[7][c] = { type: backRank[c], color: 'w' };
  }
  return b;
}

function cloneBoard(b) {
  return b.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

function inBounds(r, c) {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

function findKing(board, color) {
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const p = board[r][c];
      if (p && p.color === color && p.type === 'k') return { r, c };
    }
  }
  return null;
}

function getPseudoMoves(board, r, c) {
  const p = board[r][c];
  if (!p) return [];
  const moves = [];
  const opp = p.color === 'w' ? 'b' : 'w';

  if (p.type === 'p') {
    const dir = p.color === 'w' ? -1 : 1;
    const startRank = p.color === 'w' ? 6 : 1;
    if (inBounds(r + dir, c) && !board[r + dir][c]) {
      moves.push({ r: r + dir, c });
      if (r === startRank && !board[r + dir * 2][c]) {
        moves.push({ r: r + dir * 2, c });
      }
    }
    [-1, 1].forEach((dc) => {
      const nr = r + dir;
      const nc = c + dc;
      if (inBounds(nr, nc) && board[nr][nc]?.color === opp) {
        moves.push({ r: nr, c: nc });
      }
    });
  } else if (p.type === 'n') {
    [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]].forEach(([dr, dc]) => {
      const nr = r + dr;
      const nc = c + dc;
      if (inBounds(nr, nc) && board[nr][nc]?.color !== p.color) {
        moves.push({ r: nr, c: nc });
      }
    });
  } else if (p.type === 'k') {
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (inBounds(nr, nc) && board[nr][nc]?.color !== p.color) {
          moves.push({ r: nr, c: nc });
        }
      }
    }
  } else {
    const dirs = [];
    if (p.type === 'r' || p.type === 'q') dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
    if (p.type === 'b' || p.type === 'q') dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
    dirs.forEach(([dr, dc]) => {
      let nr = r + dr;
      let nc = c + dc;
      while (inBounds(nr, nc)) {
        const target = board[nr][nc];
        if (!target) {
          moves.push({ r: nr, c: nc });
        } else {
          if (target.color !== p.color) moves.push({ r: nr, c: nc });
          break;
        }
        nr += dr;
        nc += dc;
      }
    });
  }

  return moves;
}

function isSquareAttacked(board, targetR, targetC, byColor) {
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const p = board[r][c];
      if (!p || p.color !== byColor) continue;
      const pseudo = getPseudoMoves(board, r, c);
      if (pseudo.some((m) => m.r === targetR && m.c === targetC)) {
        return true;
      }
    }
  }
  return false;
}

function isKingInCheck(board, color) {
  const king = findKing(board, color);
  if (!king) return false;
  return isSquareAttacked(board, king.r, king.c, color === 'w' ? 'b' : 'w');
}

function getLegalMoves(board, r, c) {
  const p = board[r][c];
  if (!p) return [];
  const pseudo = getPseudoMoves(board, r, c);
  return pseudo.filter((m) => {
    const next = cloneBoard(board);
    next[m.r][m.c] = next[r][c];
    next[r][c] = null;
    if (next[m.r][m.c].type === 'p' && (m.r === 0 || m.r === 7)) {
      next[m.r][m.c].type = 'q';
    }
    return !isKingInCheck(next, p.color);
  });
}

function getAllLegalMoves(board, color) {
  const list = [];
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      if (board[r][c]?.color === color) {
        getLegalMoves(board, r, c).forEach((to) => {
          list.push({ fromR: r, fromC: c, toR: to.r, toC: to.c });
        });
      }
    }
  }
  return list;
}

function toNotation(piece, fromR, fromC, toR, toC, captured, inCheck) {
  const sym = piece.type === 'p' ? '' : piece.type.toUpperCase();
  const cap = captured ? (piece.type === 'p' ? `${FILES[fromC]}x` : 'x') : '';
  const sq = `${FILES[toC]}${8 - toR}`;
  return `${sym}${cap}${sq}${inCheck ? '+' : ''}`;
}

export function mountChessGame(container, { game, onFinish } = {}) {
  const profile = ensureGuestProfile();
  let state = null;
  let timerInterval = null;
  let botTimeout = null;

  const clearTimers = () => {
    if (botTimeout) window.clearTimeout(botTimeout);
    botTimeout = null;
  };

  const initMatch = (opponentMode = 'bot') => {
    clearTimers();
    state = {
      opponentMode, // 'bot' | 'local'
      board: initialBoard(),
      turn: 'w',
      selected: null,
      legalTargets: [],
      lastMove: null,
      moveHistory: [],
      capturedByW: [],
      capturedByB: [],
      undoStack: [],
      clocks: { w: 600, b: 600 },
      status: 'playing', // playing | won_w | won_b | draw
      resultReason: '',
      startedAt: Date.now()
    };
    render();
  };

  const finalizeMatch = (status, reason) => {
    state.status = status;
    state.resultReason = reason;
    clearTimers();

    const durationSec = Math.max(5, Math.round((Date.now() - state.startedAt) / 1000));
    const result = status === 'won_w' ? 'win' : status === 'draw' ? 'draw' : 'loss';
    const xpEarned = result === 'win' ? game.xpBase : result === 'draw' ? 35 : 20;

    if (result === 'win') playTone('win');
    else playTone('tap');

    const summary = recordCompletedGame({
      gameId: 'chess',
      gameTitle: game.title,
      category: game.category,
      mode: state.opponentMode === 'bot' ? 'Solo vs Bot' : 'Local 2P',
      result,
      score: result === 'win' ? 1000 : result === 'draw' ? 500 : 150,
      xpEarned,
      durationSec
    });
    summary.newlyUnlocked.forEach((ach) => {
      showToast({ message: `Achievement Unlocked: ${ach.title}`, type: 'info' });
    });
    if (typeof onFinish === 'function') onFinish();
    render();
  };

  const executeMove = (fromR, fromC, toR, toC) => {
    const piece = state.board[fromR][fromC];
    if (!piece) return;

    state.undoStack.push({
      board: cloneBoard(state.board),
      turn: state.turn,
      lastMove: state.lastMove,
      moveHistory: [...state.moveHistory],
      capturedByW: [...state.capturedByW],
      capturedByB: [...state.capturedByB]
    });

    const captured = state.board[toR][toC];
    if (captured) {
      if (state.turn === 'w') state.capturedByW.push(captured);
      else state.capturedByB.push(captured);
    }

    state.board[toR][toC] = { ...piece };
    state.board[fromR][fromC] = null;

    if (piece.type === 'p' && (toR === 0 || toR === 7)) {
      state.board[toR][toC].type = 'q';
    }

    const nextTurn = state.turn === 'w' ? 'b' : 'w';
    const givesCheck = isKingInCheck(state.board, nextTurn);
    const notation = toNotation(piece, fromR, fromC, toR, toC, captured, givesCheck);

    state.moveHistory.push(notation);
    state.lastMove = { fromR, fromC, toR, toC };
    state.selected = null;
    state.legalTargets = [];
    state.turn = nextTurn;

    playTone(captured ? 'success' : 'tap');

    const oppMoves = getAllLegalMoves(state.board, nextTurn);
    if (oppMoves.length === 0) {
      if (givesCheck) {
        const winner = nextTurn === 'b' ? 'won_w' : 'won_b';
        finalizeMatch(winner, nextTurn === 'b' ? 'Checkmate — White Wins' : 'Checkmate — Black Wins');
      } else {
        finalizeMatch('draw', 'Stalemate — Draw');
      }
      return;
    }

    render();

    if (state.status === 'playing' && state.opponentMode === 'bot' && state.turn === 'b') {
      botTimeout = window.setTimeout(runBotMove, 450);
    }
  };

  const runBotMove = () => {
    if (!state || state.status !== 'playing' || state.turn !== 'b') return;
    const moves = getAllLegalMoves(state.board, 'b');
    if (!moves.length) return;

    let bestScore = -999;
    let bestCandidates = [];

    moves.forEach((m) => {
      let score = Math.random() * 0.4;
      const target = state.board[m.toR][m.toC];
      if (target) score += (PIECE_VALUES[target.type] || 1) * 10;

      // Center control preference
      if (m.toR >= 3 && m.toR <= 4 && m.toC >= 3 && m.toC <= 4) score += 1.2;

      const sim = cloneBoard(state.board);
      sim[m.toR][m.toC] = sim[m.fromR][m.fromC];
      sim[m.fromR][m.fromC] = null;
      if (isKingInCheck(sim, 'w')) score += 2.5;
      if (isSquareAttacked(sim, m.toR, m.toC, 'w')) {
        score -= (PIECE_VALUES[state.board[m.fromR][m.fromC].type] || 1) * 3;
      }

      if (score > bestScore + 0.01) {
        bestScore = score;
        bestCandidates = [m];
      } else if (Math.abs(score - bestScore) <= 0.01) {
        bestCandidates.push(m);
      }
    });

    const chosen = bestCandidates[Math.floor(Math.random() * bestCandidates.length)];
    executeMove(chosen.fromR, chosen.fromC, chosen.toR, chosen.toC);
  };

  const renderCaptured = (list) => list.map((p) => pieceSvg(p.type, p.color, 18)).join('');

  const render = () => {
    const inCheckColor = isKingInCheck(state.board, state.turn) ? state.turn : null;
    const checkKingPos = inCheckColor ? findKing(state.board, inCheckColor) : null;

    const squaresHtml = [];
    for (let r = 0; r < 8; r += 1) {
      for (let c = 0; c < 8; c += 1) {
        const isLight = (r + c) % 2 === 0;
        const piece = state.board[r][c];
        const isSelected = state.selected?.r === r && state.selected?.c === c;
        const isLegal = state.legalTargets.some((t) => t.r === r && t.c === c);
        const isLast = state.lastMove && (
          (state.lastMove.fromR === r && state.lastMove.fromC === c)
          || (state.lastMove.toR === r && state.lastMove.toC === c)
        );
        const isCheckSq = checkKingPos && checkKingPos.r === r && checkKingPos.c === c;

        const cls = [
          'chess-sq',
          isLight ? 'chess-sq--light' : 'chess-sq--dark',
          isLast ? 'chess-sq--last' : '',
          isSelected ? 'chess-sq--selected' : '',
          isCheckSq ? 'chess-sq--check' : ''
        ].filter(Boolean).join(' ');

        const coordRank = c === 0 ? `<span class="chess-sq__coord-rank">${8 - r}</span>` : '';
        const coordFile = r === 7 ? `<span class="chess-sq__coord-file">${FILES[c]}</span>` : '';
        const legalMarker = isLegal
          ? (piece ? '<span class="chess-sq__capture-ring"></span>' : '<span class="chess-sq__dot"></span>')
          : '';

        squaresHtml.push(`
          <button
            type="button"
            class="${cls}"
            data-sq-r="${r}"
            data-sq-c="${c}"
            aria-label="${FILES[c]}${8 - r}${piece ? ` ${piece.color === 'w' ? 'White' : 'Black'} ${piece.type}` : ''}"
          >
            ${coordRank}
            ${piece ? pieceSvg(piece.type, piece.color, 34) : ''}
            ${legalMarker}
            ${coordFile}
          </button>
        `);
      }
    }

    const moveRows = [];
    for (let i = 0; i < state.moveHistory.length; i += 2) {
      moveRows.push(`
        <span style="color:var(--ink-secondary);font-weight:700;">${i / 2 + 1}.</span>
        <strong>${escapeHtml(state.moveHistory[i] || '')}</strong>
        <strong>${escapeHtml(state.moveHistory[i + 1] || '')}</strong>
      `);
    }

    container.innerHTML = `
      <div class="arena-split arena-split--chess">
        <div class="chess-board-wrap">
          <div class="arena-hud-bar ${state.turn === 'b' && state.status === 'playing' ? 'is-turn' : ''}">
            <div style="display:flex;align-items:center;gap:10px;">
              ${getAvatarSvg('avatar-07', 'avatar--sm')}
              <div>
                <strong style="font-size:0.9rem;">${state.opponentMode === 'bot' ? 'Tactician Bot (Black)' : 'Player 2 (Black)'}</strong>
                <div class="captured-tray">${renderCaptured(state.capturedByB)}</div>
              </div>
            </div>
            <span class="timer-badge" id="chess-clock-b">${formatTime(state.clocks.b)}</span>
          </div>

          <div class="chess-board" role="grid" aria-label="8 by 8 Chess board">
            ${squaresHtml.join('')}
          </div>

          <div class="arena-hud-bar ${state.turn === 'w' && state.status === 'playing' ? 'is-turn' : ''}">
            <div style="display:flex;align-items:center;gap:10px;">
              ${getAvatarSvg(profile.avatarId, 'avatar--sm')}
              <div>
                <strong style="font-size:0.9rem;">${escapeHtml(profile.username)} (White)</strong>
                <div class="captured-tray">${renderCaptured(state.capturedByW)}</div>
              </div>
            </div>
            <span class="timer-badge" id="chess-clock-w">${formatTime(state.clocks.w)}</span>
          </div>
        </div>

        <aside class="arena-panel">
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn btn--sm ${state.opponentMode === 'bot' ? 'btn--primary' : 'btn--secondary'}" data-chess-mode="bot" style="flex:1;">vs Bot</button>
            <button type="button" class="btn btn--sm ${state.opponentMode === 'local' ? 'btn--primary' : 'btn--secondary'}" data-chess-mode="local" style="flex:1;">Local 2P</button>
          </div>

          ${state.status !== 'playing' ? `
            <div class="bento-card" style="padding:16px;text-align:center;background-color:var(--bg-canvas);">
              <div style="display:flex;justify-content:center;margin-bottom:8px;">${getTrophyIllustrationSvg()}</div>
              <span class="badge badge--navy">${escapeHtml(state.resultReason)}</span>
              <button type="button" class="btn btn--primary btn--full" id="chess-new-match" style="margin-top:12px;">Play New Match</button>
            </div>
          ` : `
            <div style="display:flex;align-items:center;justify-content:space-between;">
              <span class="eyebrow">Status</span>
              <span class="badge ${inCheckColor ? 'badge--danger' : 'badge--navy'}">
                ${inCheckColor ? 'CHECK!' : state.turn === 'w' ? 'White to Move' : 'Black to Move'}
              </span>
            </div>
          `}

          <div>
            <p class="eyebrow" style="margin-bottom:8px;">Move History</p>
            <div class="chess-move-log">
              ${moveRows.length ? moveRows.join('') : '<span style="grid-column:span 3;color:var(--ink-secondary);">Make your opening move (White).</span>'}
            </div>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <button type="button" class="btn btn--secondary btn--sm" id="chess-undo" ${state.undoStack.length && state.status === 'playing' ? '' : 'disabled'}>
              ${iconSvg('undo', 14)}<span>Undo</span>
            </button>
            <button type="button" class="btn btn--secondary btn--sm" id="chess-draw" ${state.status === 'playing' ? '' : 'disabled'}>
              Offer Draw
            </button>
            <button type="button" class="btn btn--danger btn--sm" id="chess-resign" ${state.status === 'playing' ? '' : 'disabled'}>
              Resign
            </button>
            <button type="button" class="btn btn--secondary btn--sm" id="chess-restart">
              ${iconSvg('refresh', 14)}<span>Restart</span>
            </button>
          </div>
        </aside>
      </div>
    `;

    container.querySelectorAll('.chess-sq').forEach((sqBtn) => {
      sqBtn.addEventListener('click', () => {
        if (state.status !== 'playing') return;
        if (state.opponentMode === 'bot' && state.turn === 'b') return;

        const r = Number(sqBtn.getAttribute('data-sq-r'));
        const c = Number(sqBtn.getAttribute('data-sq-c'));
        const isLegal = state.legalTargets.some((t) => t.r === r && t.c === c);

        if (state.selected && isLegal) {
          executeMove(state.selected.r, state.selected.c, r, c);
          return;
        }

        const clickedPiece = state.board[r][c];
        if (clickedPiece && clickedPiece.color === state.turn) {
          state.selected = { r, c };
          state.legalTargets = getLegalMoves(state.board, r, c);
          render();
        } else {
          state.selected = null;
          state.legalTargets = [];
          render();
        }
      });
    });

    container.querySelectorAll('[data-chess-mode]').forEach((btn) => {
      btn.addEventListener('click', () => initMatch(btn.getAttribute('data-chess-mode')));
    });

    container.querySelector('#chess-undo')?.addEventListener('click', () => {
      if (!state.undoStack.length || state.status !== 'playing') return;
      clearTimers();
      // In bot mode undo 2 plies back to player's turn if possible
      const steps = state.opponentMode === 'bot' && state.turn === 'w' && state.undoStack.length >= 2 ? 2 : 1;
      for (let i = 0; i < steps; i += 1) {
        const snap = state.undoStack.pop();
        if (snap) {
          state.board = snap.board;
          state.turn = snap.turn;
          state.lastMove = snap.lastMove;
          state.moveHistory = snap.moveHistory;
          state.capturedByW = snap.capturedByW;
          state.capturedByB = snap.capturedByB;
        }
      }
      state.selected = null;
      state.legalTargets = [];
      render();
    });

    container.querySelector('#chess-draw')?.addEventListener('click', () => {
      openConfirmModal({
        title: 'Agree to a Draw?',
        message: 'Conclude this Chess match as a draw and award participation XP?',
        confirmLabel: 'Accept Draw',
        onConfirm: () => finalizeMatch('draw', 'Agreed Draw')
      });
    });

    container.querySelector('#chess-resign')?.addEventListener('click', () => {
      openConfirmModal({
        title: 'Resign Match?',
        message: 'Forfeit this game to your opponent?',
        confirmLabel: 'Resign',
        danger: true,
        onConfirm: () => finalizeMatch(state.turn === 'w' ? 'won_b' : 'won_w', 'Resignation')
      });
    });

    container.querySelector('#chess-restart')?.addEventListener('click', () => initMatch(state.opponentMode));
    container.querySelector('#chess-new-match')?.addEventListener('click', () => initMatch(state.opponentMode));
  };

  initMatch('bot');

  timerInterval = window.setInterval(() => {
    if (!state || state.status !== 'playing') return;
    state.clocks[state.turn] = Math.max(0, state.clocks[state.turn] - 1);
    const wEl = container.querySelector('#chess-clock-w');
    const bEl = container.querySelector('#chess-clock-b');
    if (wEl) wEl.textContent = formatTime(state.clocks.w);
    if (bEl) bEl.textContent = formatTime(state.clocks.b);

    if (state.clocks[state.turn] === 0) {
      finalizeMatch(state.turn === 'w' ? 'won_b' : 'won_w', 'Time Flagged');
    }
  }, 1000);

  return () => {
    clearTimers();
    window.clearInterval(timerInterval);
  };
}
