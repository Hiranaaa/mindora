/**
 * MINDORA Board Classics Pure Rules Engine (Tic-Tac-Toe, Connect Four, Checkers)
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
