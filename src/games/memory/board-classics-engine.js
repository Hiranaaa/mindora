/**
 * MINDORA Board Classics Pure Rules & Tactical AI Engine (Tic-Tac-Toe, Connect Four, Checkers)
 */

export function checkTicTacToeWinner(board) {
  const lines = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];
  for (const line of lines) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line };
    }
  }
  return { winner: board.every(Boolean) ? 'draw' : null, line: [] };
}

function tttMinimax(board, isBotTurn, depth = 0) {
  const res = checkTicTacToeWinner(board);
  if (res.winner === 'O') return 20 - depth;
  if (res.winner === 'X') return depth - 20;
  if (res.winner === 'draw') return 0;

  let best = isBotTurn ? -999 : 999;
  for (let i = 0; i < 9; i += 1) {
    if (board[i] !== null) continue;
    board[i] = isBotTurn ? 'O' : 'X';
    const score = tttMinimax(board, !isBotTurn, depth + 1);
    board[i] = null;
    best = isBotTurn ? Math.max(best, score) : Math.min(best, score);
  }
  return best;
}

export function pickTicTacToeBotMove(board, difficulty = 'smart', boltState = null) {
  const empty = board.map((v, i) => (v === null ? i : -1)).filter((i) => i !== -1);
  if (!empty.length) return -1;

  // Bolt (3-mark FIFO) aware 1-ply + threat lookahead
  if (boltState && boltState.enabled) {
    const botQ = boltState.queues.O || [];
    const humanQ = boltState.queues.X || [];
    const simWithQueue = (idx, player) => {
      const copy = [...board];
      const q = player === 'O' ? [...botQ] : [...humanQ];
      if (q.length >= 3) {
        const dropped = q.shift();
        copy[dropped] = null;
      }
      copy[idx] = player;
      return copy;
    };
    for (const idx of empty) {
      if (checkTicTacToeWinner(simWithQueue(idx, 'O')).winner === 'O') return idx;
    }
    for (const idx of empty) {
      if (checkTicTacToeWinner(simWithQueue(idx, 'X')).winner === 'X') return idx;
    }
    if (difficulty !== 'casual' && empty.includes(4)) return 4;
  }

  if (difficulty === 'casual' && Math.random() < 0.45) {
    return empty[Math.floor(Math.random() * empty.length)];
  }
  if (difficulty === 'smart' && Math.random() < 0.14) {
    if (empty.includes(4)) return 4;
    return empty[Math.floor(Math.random() * empty.length)];
  }

  let bestScore = -999;
  let bestList = [];
  for (const idx of empty) {
    const sim = [...board];
    sim[idx] = 'O';
    const score = tttMinimax(sim, false, 0);
    if (score > bestScore) {
      bestScore = score;
      bestList = [idx];
    } else if (score === bestScore) {
      bestList.push(idx);
    }
  }
  return bestList[Math.floor(Math.random() * bestList.length)];
}

export function checkConnectFourWinner(grid) {
  const rows = grid.length;
  const cols = grid[0]?.length || 0;
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const p = grid[r][c];
      if (!p) continue;
      for (const [dr, dc] of dirs) {
        const cells = [[r, c]];
        for (let k = 1; k < 4; k += 1) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] === p) {
            cells.push([nr, nc]);
          } else {
            break;
          }
        }
        if (cells.length === 4) {
          return { winner: p, cells };
        }
      }
    }
  }

  return { winner: grid[0]?.every((v) => v !== 0) ? 'draw' : null, cells: [] };
}

function scoreC4Window(windowArr, aiPlayer) {
  const opp = aiPlayer === 2 ? 1 : 2;
  let aiCnt = 0;
  let oppCnt = 0;
  let emptyCnt = 0;
  for (let i = 0; i < 4; i += 1) {
    if (windowArr[i] === aiPlayer) aiCnt += 1;
    else if (windowArr[i] === opp) oppCnt += 1;
    else emptyCnt += 1;
  }
  if (aiCnt === 4) return 10000;
  if (oppCnt === 4) return -10000;
  if (aiCnt === 3 && emptyCnt === 1) return 18;
  if (aiCnt === 2 && emptyCnt === 2) return 4;
  if (oppCnt === 3 && emptyCnt === 1) return -24;
  if (oppCnt === 2 && emptyCnt === 2) return -4;
  return 0;
}

function evaluateC4Board(grid, aiPlayer = 2) {
  const rows = grid.length;
  const cols = grid[0]?.length || 7;
  let score = 0;

  // Center column dominance
  const centerCol = Math.floor(cols / 2);
  for (let r = 0; r < rows; r += 1) {
    if (grid[r][centerCol] === aiPlayer) score += 6;
    else if (grid[r][centerCol] !== 0) score -= 4;
  }

  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      for (const [dr, dc] of dirs) {
        const er = r + dr * 3;
        const ec = c + dc * 3;
        if (er < 0 || er >= rows || ec < 0 || ec >= cols) continue;
        score += scoreC4Window(
          [grid[r][c], grid[r + dr][c + dc], grid[r + dr * 2][c + dc * 2], grid[er][ec]],
          aiPlayer
        );
      }
    }
  }
  return score;
}

function c4AlphaBeta(grid, depth, alpha, beta, maximizing, aiPlayer = 2) {
  const res = checkConnectFourWinner(grid);
  if (res.winner === aiPlayer) return 100000 + depth;
  if (res.winner && res.winner !== 'draw') return -100000 - depth;
  if (res.winner === 'draw' || depth === 0) return evaluateC4Board(grid, aiPlayer);

  const cols = grid[0].length;
  const order = [3, 2, 4, 1, 5, 0, 6].filter((c) => c < cols && grid[0][c] === 0);
  const drop = (c, p) => {
    for (let r = grid.length - 1; r >= 0; r -= 1) {
      if (grid[r][c] === 0) {
        grid[r][c] = p;
        return r;
      }
    }
    return -1;
  };

  const opp = aiPlayer === 2 ? 1 : 2;
  if (maximizing) {
    let val = -Infinity;
    for (const c of order) {
      const r = drop(c, aiPlayer);
      val = Math.max(val, c4AlphaBeta(grid, depth - 1, alpha, beta, false, aiPlayer));
      grid[r][c] = 0;
      alpha = Math.max(alpha, val);
      if (alpha >= beta) break;
    }
    return val;
  }

  let val = Infinity;
  for (const c of order) {
    const r = drop(c, opp);
    val = Math.min(val, c4AlphaBeta(grid, depth - 1, alpha, beta, true, aiPlayer));
    grid[r][c] = 0;
    beta = Math.min(beta, val);
    if (alpha >= beta) break;
  }
  return val;
}

export function pickConnectFourBotMove(grid, difficulty = 'smart', aiPlayer = 2) {
  const cols = grid[0]?.length || 7;
  const order = [3, 2, 4, 1, 5, 0, 6].filter((c) => c < cols && grid[0][c] === 0);
  if (!order.length) return -1;

  const clone = grid.map((r) => [...r]);
  const drop = (g, c, p) => {
    for (let r = g.length - 1; r >= 0; r -= 1) {
      if (g[r][c] === 0) {
        g[r][c] = p;
        return r;
      }
    }
    return -1;
  };

  // Immediate win or block check regardless of depth
  const opp = aiPlayer === 2 ? 1 : 2;
  for (const p of [aiPlayer, opp]) {
    for (const c of order) {
      const r = drop(clone, c, p);
      const w = checkConnectFourWinner(clone).winner;
      clone[r][c] = 0;
      if (w === p) return c;
    }
  }

  if (difficulty === 'casual' && Math.random() < 0.35) {
    return order[Math.floor(Math.random() * order.length)];
  }

  const depth = difficulty === 'master' ? 5 : difficulty === 'smart' ? 3 : 1;
  let bestScore = -Infinity;
  let bestCols = [];
  for (const c of order) {
    const r = drop(clone, c, aiPlayer);
    const sc = c4AlphaBeta(clone, depth, -Infinity, Infinity, false, aiPlayer);
    clone[r][c] = 0;
    if (sc > bestScore) {
      bestScore = sc;
      bestCols = [c];
    } else if (sc === bestScore) {
      bestCols.push(c);
    }
  }
  return bestCols[Math.floor(Math.random() * bestCols.length)];
}

export function getCheckersMovesForPiece(board, r, c) {
  const p = board[r]?.[c];
  if (!p) return [];
  const dirs = p.king ? [-1, 1] : p.color === 'w' ? [-1] : [1];
  const result = [];

  dirs.forEach((dr) => {
    [-1, 1].forEach((dc) => {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        if (!board[nr][nc]) {
          result.push({ r: nr, c: nc, cap: null });
        } else if (board[nr][nc].color !== p.color) {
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
}

export function getAllCheckersMoves(board, color) {
  const all = [];
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      if (board[r][c]?.color === color) {
        getCheckersMovesForPiece(board, r, c).forEach((move) => {
          all.push({ fromR: r, fromC: c, move });
        });
      }
    }
  }
  return all;
}

function cloneCheckersBoard(board) {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

function applyCheckersSimMove(board, fromR, fromC, move) {
  const next = cloneCheckersBoard(board);
  const p = next[fromR][fromC];
  if (!p) return next;
  const promoted = !p.king && ((p.color === 'w' && move.r === 0) || (p.color === 'b' && move.r === 7));
  next[move.r][move.c] = { ...p, king: p.king || promoted };
  next[fromR][fromC] = null;
  if (move.cap) next[move.cap.r][move.cap.c] = null;
  return next;
}

function evaluateCheckersBoard(board, aiColor = 'b') {
  let score = 0;
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const p = board[r][c];
      if (!p) continue;
      const base = p.king ? 18 : 10;
      const centerBonus = r >= 2 && r <= 5 && c >= 2 && c <= 5 ? 1.2 : 0;
      const edgeSafe = c === 0 || c === 7 ? 0.65 : 0;
      const homeGuard = !p.king && ((p.color === 'b' && r === 0) || (p.color === 'w' && r === 7)) ? 1.25 : 0;
      const adv = !p.king ? (p.color === 'b' ? r * 0.35 : (7 - r) * 0.35) : 0;
      const total = base + centerBonus + edgeSafe + homeGuard + adv;
      score += p.color === aiColor ? total : -total;
    }
  }
  return score;
}

function checkersAlphaBeta(board, depth, alpha, beta, turnColor, aiColor) {
  const opp = turnColor === 'b' ? 'w' : 'b';
  const all = getAllCheckersMoves(board, turnColor);
  if (!all.length) {
    return turnColor === aiColor ? -5000 - depth : 5000 + depth;
  }
  if (depth === 0) return evaluateCheckersBoard(board, aiColor);

  const captures = all.filter((m) => m.move.cap);
  const legal = captures.length ? captures : all;

  if (turnColor === aiColor) {
    let best = -Infinity;
    for (const cand of legal) {
      const next = applyCheckersSimMove(board, cand.fromR, cand.fromC, cand.move);
      const chainCaps = cand.move.cap
        ? getCheckersMovesForPiece(next, cand.move.r, cand.move.c).filter((m) => m.cap)
        : [];
      const val = chainCaps.length > 0 && depth > 1
        ? checkersAlphaBeta(next, depth - 1, alpha, beta, turnColor, aiColor)
        : checkersAlphaBeta(next, depth - 1, alpha, beta, opp, aiColor);
      best = Math.max(best, val);
      alpha = Math.max(alpha, best);
      if (alpha >= beta) break;
    }
    return best;
  }

  let best = Infinity;
  for (const cand of legal) {
    const next = applyCheckersSimMove(board, cand.fromR, cand.fromC, cand.move);
    const val = checkersAlphaBeta(next, depth - 1, alpha, beta, opp, aiColor);
    best = Math.min(best, val);
    beta = Math.min(beta, best);
    if (alpha >= beta) break;
  }
  return best;
}

export function pickCheckersBotMove(board, color = 'b', difficulty = 'smart', lockedJumpPiece = null) {
  const all = lockedJumpPiece
    ? getCheckersMovesForPiece(board, lockedJumpPiece.r, lockedJumpPiece.c)
      .filter((m) => m.cap)
      .map((move) => ({ fromR: lockedJumpPiece.r, fromC: lockedJumpPiece.c, move }))
    : getAllCheckersMoves(board, color);
  if (!all.length) return null;

  const captures = all.filter((x) => x.move.cap);
  const pool = captures.length ? captures : all;
  if (difficulty === 'casual' && Math.random() < 0.42) {
    return pool[Math.floor(Math.random() * pool.length)];
  }

  const opp = color === 'b' ? 'w' : 'b';
  const depth = difficulty === 'master' ? 4 : difficulty === 'smart' ? 2 : 0;
  let bestScore = -Infinity;
  let bestList = [];

  for (const cand of pool) {
    const next = applyCheckersSimMove(board, cand.fromR, cand.fromC, cand.move);
    let sc = depth > 0
      ? checkersAlphaBeta(next, depth, -Infinity, Infinity, opp, color)
      : evaluateCheckersBoard(next, color);
    if (cand.move.cap) sc += 2;
    if (sc > bestScore + 0.01) {
      bestScore = sc;
      bestList = [cand];
    } else if (Math.abs(sc - bestScore) <= 0.01) {
      bestList.push(cand);
    }
  }
  return bestList[Math.floor(Math.random() * bestList.length)];
}
