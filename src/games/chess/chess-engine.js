/**
 * MINDORA Chess Rules Engine — Pure, Testable Move Validation, Castling & Promotion
 */

export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
export const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

export function initialBoard() {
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

export function cloneBoard(board) {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function createInitialChessState() {
  return {
    board: initialBoard(),
    turn: 'w',
    castling: { wK: true, wQ: true, bK: true, bQ: true }
  };
}

export function inBounds(r, c) {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

export function findKing(board, color) {
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const p = board[r][c];
      if (p && p.color === color && p.type === 'k') return { r, c };
    }
  }
  return null;
}

/**
 * Pure geometric square attack test (correctly detects pawn diagonal attacks even on empty squares).
 */
export function isSquareAttacked(board, targetR, targetC, byColor) {
  // 1. Pawn attacks (reverse direction from target square)
  const pawnSourceRow = byColor === 'w' ? targetR + 1 : targetR - 1;
  if (inBounds(pawnSourceRow, targetC - 1)) {
    const p = board[pawnSourceRow][targetC - 1];
    if (p && p.color === byColor && p.type === 'p') return true;
  }
  if (inBounds(pawnSourceRow, targetC + 1)) {
    const p = board[pawnSourceRow][targetC + 1];
    if (p && p.color === byColor && p.type === 'p') return true;
  }

  // 2. Knight attacks
  const knightSteps = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  for (const [dr, dc] of knightSteps) {
    const nr = targetR + dr;
    const nc = targetC + dc;
    if (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p && p.color === byColor && p.type === 'n') return true;
    }
  }

  // 3. King attacks
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const nr = targetR + dr;
      const nc = targetC + dc;
      if (inBounds(nr, nc)) {
        const p = board[nr][nc];
        if (p && p.color === byColor && p.type === 'k') return true;
      }
    }
  }

  // 4. Sliding orthogonal (Rook / Queen)
  const ortho = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const [dr, dc] of ortho) {
    let nr = targetR + dr;
    let nc = targetC + dc;
    while (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p) {
        if (p.color === byColor && (p.type === 'r' || p.type === 'q')) return true;
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  // 5. Sliding diagonal (Bishop / Queen)
  const diag = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (const [dr, dc] of diag) {
    let nr = targetR + dr;
    let nc = targetC + dc;
    while (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p) {
        if (p.color === byColor && (p.type === 'b' || p.type === 'q')) return true;
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  return false;
}

export function isKingInCheck(board, color) {
  const king = findKing(board, color);
  if (!king) return false;
  return isSquareAttacked(board, king.r, king.c, color === 'w' ? 'b' : 'w');
}

function getPseudoMoves(board, r, c) {
  const p = board[r][c];
  if (!p) return [];
  const moves = [];
  const opp = p.color === 'w' ? 'b' : 'w';

  if (p.type === 'p') {
    const dir = p.color === 'w' ? -1 : 1;
    const startRank = p.color === 'w' ? 6 : 1;
    const promoRank = p.color === 'w' ? 0 : 7;
    if (inBounds(r + dir, c) && !board[r + dir][c]) {
      moves.push({ r: r + dir, c, promotion: r + dir === promoRank });
      if (r === startRank && !board[r + dir * 2][c]) {
        moves.push({ r: r + dir * 2, c, promotion: false });
      }
    }
    [-1, 1].forEach((dc) => {
      const nr = r + dir;
      const nc = c + dc;
      if (inBounds(nr, nc) && board[nr][nc]?.color === opp) {
        moves.push({ r: nr, c: nc, promotion: nr === promoRank });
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

export function applyMove(state, fromR, fromC, toR, toC, promoteTo = 'q') {
  const board = cloneBoard(state.board);
  const castling = { ...(state.castling || { wK: false, wQ: false, bK: false, bQ: false }) };
  const piece = board[fromR][fromC];
  if (!piece) return { ...state, board, castling };

  const isCastle = piece.type === 'k' && Math.abs(toC - fromC) === 2;
  board[toR][toC] = { ...piece };
  board[fromR][fromC] = null;

  if (isCastle) {
    if (toC === 6) {
      board[fromR][5] = board[fromR][7] ? { ...board[fromR][7] } : null;
      board[fromR][7] = null;
    } else if (toC === 2) {
      board[fromR][3] = board[fromR][0] ? { ...board[fromR][0] } : null;
      board[fromR][0] = null;
    }
  }

  if (piece.type === 'p' && (toR === 0 || toR === 7)) {
    const validPromo = ['q', 'r', 'b', 'n'].includes(promoteTo) ? promoteTo : 'q';
    board[toR][toC].type = validPromo;
  }

  // Update castling rights when king or corner rooks move or get captured
  if (piece.type === 'k') {
    if (piece.color === 'w') { castling.wK = false; castling.wQ = false; }
    else { castling.bK = false; castling.bQ = false; }
  }
  if ((fromR === 7 && fromC === 0) || (toR === 7 && toC === 0)) castling.wQ = false;
  if ((fromR === 7 && fromC === 7) || (toR === 7 && toC === 7)) castling.wK = false;
  if ((fromR === 0 && fromC === 0) || (toR === 0 && toC === 0)) castling.bQ = false;
  if ((fromR === 0 && fromC === 7) || (toR === 0 && toC === 7)) castling.bK = false;

  return {
    ...state,
    board,
    castling,
    turn: state.turn === 'w' ? 'b' : 'w'
  };
}

export function getLegalMoves(state, r, c) {
  const board = state.board;
  const p = board[r][c];
  if (!p) return [];
  const opp = p.color === 'w' ? 'b' : 'w';
  const pseudo = getPseudoMoves(board, r, c);

  const legal = pseudo.filter((m) => {
    const next = applyMove({ board, castling: state.castling, turn: p.color }, r, c, m.r, m.c, 'q');
    return !isKingInCheck(next.board, p.color);
  });

  // Kingside & Queenside castling checks
  const rights = state.castling || {};
  const homeRow = p.color === 'w' ? 7 : 0;
  if (p.type === 'k' && r === homeRow && c === 4 && !isSquareAttacked(board, homeRow, 4, opp)) {
    const kKey = p.color === 'w' ? 'wK' : 'bK';
    const qKey = p.color === 'w' ? 'wQ' : 'bQ';

    if (
      rights[kKey]
      && board[homeRow][7]?.type === 'r'
      && board[homeRow][7]?.color === p.color
      && !board[homeRow][5]
      && !board[homeRow][6]
      && !isSquareAttacked(board, homeRow, 5, opp)
      && !isSquareAttacked(board, homeRow, 6, opp)
    ) {
      legal.push({ r: homeRow, c: 6, castle: 'K' });
    }

    if (
      rights[qKey]
      && board[homeRow][0]?.type === 'r'
      && board[homeRow][0]?.color === p.color
      && !board[homeRow][1]
      && !board[homeRow][2]
      && !board[homeRow][3]
      && !isSquareAttacked(board, homeRow, 3, opp)
      && !isSquareAttacked(board, homeRow, 2, opp)
    ) {
      legal.push({ r: homeRow, c: 2, castle: 'Q' });
    }
  }

  return legal;
}

export function getAllLegalMoves(state, color) {
  const list = [];
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      if (state.board[r][c]?.color === color) {
        getLegalMoves(state, r, c).forEach((to) => {
          list.push({
            fromR: r,
            fromC: c,
            toR: to.r,
            toC: to.c,
            castle: to.castle || null,
            promotion: Boolean(to.promotion)
          });
        });
      }
    }
  }
  return list;
}

export function toNotation(piece, fromR, fromC, toR, toC, captured, inCheck, castle, promoteTo) {
  if (castle === 'K') return `O-O${inCheck ? '+' : ''}`;
  if (castle === 'Q') return `O-O-O${inCheck ? '+' : ''}`;
  const sym = piece.type === 'p' ? '' : piece.type.toUpperCase();
  const cap = captured ? (piece.type === 'p' ? `${FILES[fromC]}x` : 'x') : '';
  const sq = `${FILES[toC]}${8 - toR}`;
  const promo = promoteTo && piece.type === 'p' && (toR === 0 || toR === 7)
    ? `=${promoteTo.toUpperCase()}`
    : '';
  return `${sym}${cap}${sq}${promo}${inCheck ? '+' : ''}`;
}

export function evaluateBoard(board, perspectiveColor) {
  let score = 0;
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const p = board[r][c];
      if (!p) continue;
      const base = (PIECE_VALUES[p.type] || 0) * 10;
      const centerBonus = (r >= 2 && r <= 5 && c >= 2 && c <= 5) ? 0.65 : 0;
      const advanceBonus = p.type === 'p' ? (p.color === 'b' ? r * 0.25 : (7 - r) * 0.25) : 0;
      const val = base + centerBonus + advanceBonus;
      score += p.color === perspectiveColor ? val : -val;
    }
  }
  return score;
}

export function pickChessBotMove(state, color = 'b', level = 1) {
  const moves = getAllLegalMoves(state, color);
  if (!moves.length) return null;

  const opp = color === 'w' ? 'b' : 'w';
  const clamped = Math.max(1, Math.min(10, Math.round(Number(level) || 1)));

  // Level 1-2 (Easy): beginner bot — sometimes misses captures or picks casual legal moves
  if (clamped <= 2) {
    const captureChance = clamped === 1 ? 0.35 : 0.62;
    const captures = moves.filter((m) => Boolean(state.board[m.toR][m.toC]));
    if (captures.length && Math.random() < captureChance) {
      return captures[Math.floor(Math.random() * captures.length)];
    }
    return moves[Math.floor(Math.random() * moves.length)];
  }

  const useTwoPly = clamped >= 6;
  const noiseScale = Math.max(0.04, (10 - clamped) * 0.32);

  let bestScore = -Infinity;
  let bestMoves = [];

  for (const m of moves) {
    const sim = applyMove(state, m.fromR, m.fromC, m.toR, m.toC, 'q');
    let score = evaluateBoard(sim.board, color) + Math.random() * noiseScale;

    if (m.castle) score += 2.2;
    if (m.promotion) score += 8.0;
    if (isKingInCheck(sim.board, opp)) score += 2.6;

    if (useTwoPly) {
      const oppReplies = getAllLegalMoves(sim, opp);
      if (oppReplies.length === 0) {
        score = isKingInCheck(sim.board, opp) ? 9999 : 0;
      } else {
        // Evaluate worst opponent reply (fast 2-ply minimax, capped to strongest tactical replies at high levels)
        const rankedReplies = oppReplies
          .map((rep) => {
            const cap = sim.board[rep.toR][rep.toC];
            return { rep, prio: cap ? (PIECE_VALUES[cap.type] || 1) * 10 : (rep.promotion ? 9 : 0) };
          })
          .sort((a, b) => b.prio - a.prio)
          .slice(0, clamped >= 9 ? 20 : 12);

        let worstReplyScore = Infinity;
        for (const { rep } of rankedReplies) {
          const sim2 = applyMove(sim, rep.fromR, rep.fromC, rep.toR, rep.toC, 'q');
          let val2 = evaluateBoard(sim2.board, color);
          if (isKingInCheck(sim2.board, color)) val2 -= 2.2;
          if (val2 < worstReplyScore) worstReplyScore = val2;
        }
        score = worstReplyScore + Math.random() * (clamped >= 9 ? 0.05 : 0.25);
      }
    } else if (isSquareAttacked(sim.board, m.toR, m.toC, opp)) {
      score -= (PIECE_VALUES[state.board[m.fromR][m.fromC].type] || 1) * 3.2;
    }

    if (score > bestScore + 0.01) {
      bestScore = score;
      bestMoves = [m];
    } else if (Math.abs(score - bestScore) <= 0.01) {
      bestMoves.push(m);
    }
  }

  return bestMoves[Math.floor(Math.random() * bestMoves.length)];
}
