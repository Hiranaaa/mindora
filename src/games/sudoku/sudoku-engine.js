/**
 * MINDORA Sudoku Engine — Unique-Solution Puzzle Generator & Backtracking Solver
 */

const BASE_SOLUTION = [
  [5, 3, 4, 6, 7, 8, 9, 1, 2],
  [6, 7, 2, 1, 9, 5, 3, 4, 8],
  [1, 9, 8, 3, 4, 2, 5, 6, 7],
  [8, 5, 9, 7, 6, 1, 4, 2, 3],
  [4, 2, 6, 8, 5, 3, 7, 9, 1],
  [7, 1, 3, 9, 2, 4, 8, 5, 6],
  [9, 6, 1, 5, 3, 7, 2, 8, 4],
  [2, 8, 7, 4, 1, 9, 6, 3, 5],
  [3, 4, 5, 2, 8, 6, 1, 7, 9]
];

export const CLUES_BY_DIFF = {
  easy: 40,
  medium: 33,
  hard: 27
};

export const CLUES_BY_LEVEL = [44, 41, 38, 35, 33, 31, 29, 27, 25, 23];

export function evaluateCompletedUnits(grid, solution, row, col) {
  const validUnits = [];
  const errorUnits = [];
  const completedCells = new Set();
  const errorUnitCells = new Set();

  // Check Row
  let rowFilled = true;
  let rowValid = true;
  for (let c = 0; c < 9; c += 1) {
    if (grid[row][c] === 0) {
      rowFilled = false;
      break;
    }
    if (grid[row][c] !== solution[row][c]) rowValid = false;
  }
  if (rowFilled) {
    if (rowValid) {
      validUnits.push('row');
      for (let c = 0; c < 9; c += 1) completedCells.add(`${row}-${c}`);
    } else {
      errorUnits.push('row');
      for (let c = 0; c < 9; c += 1) errorUnitCells.add(`${row}-${c}`);
    }
  }

  // Check Column
  let colFilled = true;
  let colValid = true;
  for (let r = 0; r < 9; r += 1) {
    if (grid[r][col] === 0) {
      colFilled = false;
      break;
    }
    if (grid[r][col] !== solution[r][col]) colValid = false;
  }
  if (colFilled) {
    if (colValid) {
      validUnits.push('col');
      for (let r = 0; r < 9; r += 1) completedCells.add(`${r}-${col}`);
    } else {
      errorUnits.push('col');
      for (let r = 0; r < 9; r += 1) errorUnitCells.add(`${r}-${col}`);
    }
  }

  // Check 3x3 Box
  const boxR = Math.floor(row / 3) * 3;
  const boxC = Math.floor(col / 3) * 3;
  let boxFilled = true;
  let boxValid = true;
  for (let r = boxR; r < boxR + 3 && boxFilled; r += 1) {
    for (let c = boxC; c < boxC + 3; c += 1) {
      if (grid[r][c] === 0) {
        boxFilled = false;
        break;
      }
      if (grid[r][c] !== solution[r][c]) boxValid = false;
    }
  }
  if (boxFilled) {
    if (boxValid) {
      validUnits.push('box');
      for (let r = boxR; r < boxR + 3; r += 1) {
        for (let c = boxC; c < boxC + 3; c += 1) completedCells.add(`${r}-${c}`);
      }
    } else {
      errorUnits.push('box');
      for (let r = boxR; r < boxR + 3; r += 1) {
        for (let c = boxC; c < boxC + 3; c += 1) errorUnitCells.add(`${r}-${c}`);
      }
    }
  }

  return { validUnits, errorUnits, completedCells, errorUnitCells };
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Counts valid solutions up to `limit` using Minimum Remaining Values (MRV) bitmask backtracking.
 */
export function countSolutions(grid, limit = 2) {
  const board = grid.map((row) => [...row]);
  const rowMask = new Uint16Array(9);
  const colMask = new Uint16Array(9);
  const boxMask = new Uint16Array(9);
  const empties = [];

  for (let r = 0; r < 9; r += 1) {
    for (let c = 0; c < 9; c += 1) {
      const v = board[r][c];
      if (v === 0) {
        empties.push([r, c]);
      } else {
        const bit = 1 << v;
        const b = Math.floor(r / 3) * 3 + Math.floor(c / 3);
        if ((rowMask[r] & bit) || (colMask[c] & bit) || (boxMask[b] & bit)) {
          return 0;
        }
        rowMask[r] |= bit;
        colMask[c] |= bit;
        boxMask[b] |= bit;
      }
    }
  }

  let solutions = 0;

  const backtrack = (remaining) => {
    if (solutions >= limit) return;
    if (remaining === 0) {
      solutions += 1;
      return;
    }

    // MRV: pick unfilled cell with fewest legal digits
    let bestIdx = -1;
    let bestMask = 0;
    let bestCount = 10;

    for (let i = 0; i < empties.length; i += 1) {
      const [r, c] = empties[i];
      if (board[r][c] !== 0) continue;
      const b = Math.floor(r / 3) * 3 + Math.floor(c / 3);
      const used = rowMask[r] | colMask[c] | boxMask[b];
      const avail = (~used) & 0x3FE; // bits 1..9
      if (avail === 0) return;

      // Popcount of 9-bit mask
      let cnt = 0;
      let tmp = avail;
      while (tmp) {
        tmp &= tmp - 1;
        cnt += 1;
      }
      if (cnt < bestCount) {
        bestCount = cnt;
        bestMask = avail;
        bestIdx = i;
        if (cnt === 1) break;
      }
    }

    if (bestIdx === -1) {
      solutions += 1;
      return;
    }

    const [r, c] = empties[bestIdx];
    const b = Math.floor(r / 3) * 3 + Math.floor(c / 3);

    for (let d = 1; d <= 9; d += 1) {
      const bit = 1 << d;
      if ((bestMask & bit) === 0) continue;
      board[r][c] = d;
      rowMask[r] |= bit;
      colMask[c] |= bit;
      boxMask[b] |= bit;

      backtrack(remaining - 1);

      board[r][c] = 0;
      rowMask[r] &= ~bit;
      colMask[c] &= ~bit;
      boxMask[b] &= ~bit;
      if (solutions >= limit) return;
    }
  };

  backtrack(empties.length);
  return solutions;
}

/**
 * Generates a Sudoku puzzle guaranteed to have strictly ONE unique valid solution.
 */
export function generateUniqueSudoku(difficultyOrLevel = 'medium') {
  const digitsMap = shuffleArray([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const bandOrder = shuffleArray([0, 1, 2]);
  const stackOrder = shuffleArray([0, 1, 2]);

  const rowOrder = bandOrder.flatMap((b) => shuffleArray([0, 1, 2]).map((r) => b * 3 + r));
  const colOrder = stackOrder.flatMap((s) => shuffleArray([0, 1, 2]).map((c) => s * 3 + c));
  const transpose = Math.random() < 0.5;

  const solution = Array.from({ length: 9 }, (_, r) =>
    Array.from({ length: 9 }, (_, c) => {
      const sr = transpose ? colOrder[c] : rowOrder[r];
      const sc = transpose ? rowOrder[r] : colOrder[c];
      return digitsMap[BASE_SOLUTION[sr][sc] - 1];
    })
  );

  let targetClues = CLUES_BY_DIFF.medium;
  if (typeof difficultyOrLevel === 'number') {
    const idx = Math.max(0, Math.min(CLUES_BY_LEVEL.length - 1, Math.round(difficultyOrLevel) - 1));
    targetClues = CLUES_BY_LEVEL[idx];
  } else {
    targetClues = CLUES_BY_DIFF[difficultyOrLevel] || CLUES_BY_DIFF.medium;
  }

  const initial = solution.map((row) => [...row]);
  const positions = shuffleArray(Array.from({ length: 81 }, (_, i) => i));
  let currentClues = 81;

  for (let i = 0; i < positions.length && currentClues > targetClues; i += 1) {
    const pos = positions[i];
    const r = Math.floor(pos / 9);
    const c = pos % 9;
    const backup = initial[r][c];
    initial[r][c] = 0;

    if (countSolutions(initial, 2) === 1) {
      currentClues -= 1;
    } else {
      initial[r][c] = backup;
    }
  }

  return { initial, solution };
}
