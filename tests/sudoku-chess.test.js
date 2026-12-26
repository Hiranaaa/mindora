import { describe, it, expect } from 'vitest';
import { countSolutions, generateUniqueSudoku } from '../src/games/sudoku/sudoku-engine.js';
import {
  createInitialChessState,
  isSquareAttacked,
  getLegalMoves,
  applyMove
} from '../src/games/chess/chess-engine.js';

describe('Sudoku unique-solution generator', () => {
  it.each(['easy', 'medium', 'hard'])('generates strictly unique %s puzzles', (diff) => {
    for (let i = 0; i < 3; i += 1) {
      const { initial, solution } = generateUniqueSudoku(diff);
      expect(countSolutions(initial, 2)).toBe(1);
      for (let r = 0; r < 9; r += 1) {
        for (let c = 0; c < 9; c += 1) {
          if (initial[r][c] !== 0) expect(initial[r][c]).toBe(solution[r][c]);
        }
      }
    }
  });
});

describe('Chess engine rules', () => {
  it('detects geometric pawn attacks on empty squares', () => {
    const empty = Array.from({ length: 8 }, () => Array(8).fill(null));
    empty[4][4] = { type: 'p', color: 'w' };
    expect(isSquareAttacked(empty, 3, 3, 'w')).toBe(true);
    expect(isSquareAttacked(empty, 3, 5, 'w')).toBe(true);
    expect(isSquareAttacked(empty, 3, 4, 'w')).toBe(false);
  });

  it('allows kingside castling when clear and unattacked, and blocks when transit square is attacked or king moved', () => {
    const state = createInitialChessState();
    state.board[7][5] = null;
    state.board[7][6] = null;
    expect(getLegalMoves(state, 7, 4).some((m) => m.r === 7 && m.c === 6 && m.castle === 'K')).toBe(true);

    // Put black rook attacking f1 (transit square) -> castling must be blocked
    state.board[6][5] = null;
    state.board[1][5] = null;
    state.board[0][5] = { type: 'r', color: 'b' };
    expect(getLegalMoves(state, 7, 4).some((m) => m.castle === 'K')).toBe(false);

    // Remove rook, put white king in check on e1 -> castling must be blocked
    state.board[0][5] = null;
    state.board[6][4] = null;
    state.board[1][4] = null;
    state.board[0][4] = { type: 'r', color: 'b' };
    expect(getLegalMoves(state, 7, 4).some((m) => m.castle === 'K')).toBe(false);

    // Clear check, revoke castling right -> blocked
    state.board[0][4] = null;
    state.castling.wK = false;
    expect(getLegalMoves(state, 7, 4).some((m) => m.castle === 'K')).toBe(false);
  });

  it('executes castling moving both king and rook and revokes rights', () => {
    const state = createInitialChessState();
    state.board[7][5] = null;
    state.board[7][6] = null;
    const next = applyMove(state, 7, 4, 7, 6);
    expect(next.board[7][6]).toEqual({ type: 'k', color: 'w' });
    expect(next.board[7][5]).toEqual({ type: 'r', color: 'w' });
    expect(next.board[7][4]).toBeNull();
    expect(next.board[7][7]).toBeNull();
    expect(next.castling.wK).toBe(false);
    expect(next.castling.wQ).toBe(false);
  });

  it('promotes pawn to chosen piece type (e.g. Knight)', () => {
    const state = createInitialChessState();
    state.board = Array.from({ length: 8 }, () => Array(8).fill(null));
    state.board[0][4] = { type: 'k', color: 'b' };
    state.board[7][4] = { type: 'k', color: 'w' };
    state.board[1][0] = { type: 'p', color: 'w' };
    const next = applyMove(state, 1, 0, 0, 0, 'n');
    expect(next.board[0][0]).toEqual({ type: 'n', color: 'w' });
  });
});
