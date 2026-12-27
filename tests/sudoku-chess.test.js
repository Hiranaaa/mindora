import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { countSolutions, generateUniqueSudoku } from '../src/games/sudoku/sudoku-engine.js';
import { mountSudokuGame } from '../src/games/sudoku/sudoku.js';
import {
  createInitialChessState,
  isSquareAttacked,
  getLegalMoves,
  applyMove
} from '../src/games/chess/chess-engine.js';
import { mountChessGame } from '../src/games/chess/chess.js';
import { getHistory } from '../src/services/storage.js';
import { GAMES_CATALOG } from '../src/utils/constants.js';

describe('Sudoku unique-solution generator & controls', () => {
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

  it('places the actual solved digit when Hint is clicked while Notes mode is ON', () => {
    localStorage.clear();
    document.body.innerHTML = '<div id="root"></div><div id="modal-root"></div><div id="toast-root"></div>';
    const root = document.getElementById('root');
    const game = GAMES_CATALOG.find((g) => g.id === 'sudoku');
    const cleanup = mountSudokuGame(root, { game });

    const emptyCell = root.querySelector('.sudoku-cell:not(.is-given)');
    expect(emptyCell).toBeTruthy();
    const r = emptyCell.getAttribute('data-row');
    const c = emptyCell.getAttribute('data-col');
    emptyCell.click();

    // Enable Notes mode, then click Hint
    root.querySelector('#sudoku-notes').click();
    expect(root.querySelector('#sudoku-notes').getAttribute('aria-pressed')).toBe('true');
    root.querySelector('#sudoku-hint').click();

    const updatedCell = root.querySelector(`.sudoku-cell[data-row="${r}"][data-col="${c}"]`);
    expect(updatedCell.querySelector('.sudoku-notes-grid')).toBeNull();
    expect(/^[1-9]$/.test(updatedCell.textContent.trim())).toBe(true);
    cleanup?.();
  });

  it('shows immediate right/wrong feedback per cell and celebrates when a full row or column is completed', () => {
    localStorage.clear();
    document.body.innerHTML = '<div id="root"></div><div id="modal-root"></div><div id="toast-root"></div>';
    const root = document.getElementById('root');
    const game = GAMES_CATALOG.find((g) => g.id === 'sudoku');

    // Deterministic board where row 0 is missing only (0,8)=2 and col 0 is missing only (8,0)=3
    const solution = [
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
    const initial = solution.map((row) => [...row]);
    initial[0][8] = 0; // last empty cell in Row 0 (correct = 2)
    initial[8][0] = 0; // last empty cell in Col 0 (correct = 3)
    initial[4][4] = 0; // extra empty cell so board doesn't finish prematurely

    const cleanup = mountSudokuGame(root, { game, presetPuzzle: { initial, solution } });

    // 1. Place WRONG digit (5) in (0,8) -> fills Row 0 with mistake! (5 is available because (4,4)=5 is empty)
    root.querySelector('.sudoku-cell[data-row="0"][data-col="8"]').click();
    root.querySelector('[data-pad-digit="5"]').click();
    const wrongCell = root.querySelector('.sudoku-cell[data-row="0"][data-col="8"]');
    expect(wrongCell.classList.contains('is-error')).toBe(true);
    expect(wrongCell.classList.contains('is-just-wrong')).toBe(true);
    expect(root.querySelectorAll('.sudoku-cell[data-row="0"].is-unit-error')).toHaveLength(9);
    const barAfterWrong = root.querySelector('#sudoku-feedback-bar');
    expect(barAfterWrong.classList.contains('is-wrong')).toBe(true);

    // 2. Replace (0,8) with CORRECT digit (2) -> completes Row 0 cleanly!
    root.querySelector('[data-pad-digit="2"]').click();
    const rightCell = root.querySelector('.sudoku-cell[data-row="0"][data-col="8"]');
    expect(rightCell.classList.contains('is-just-correct')).toBe(true);
    expect(rightCell.classList.contains('is-verified-user')).toBe(true);
    expect(root.querySelectorAll('.sudoku-cell[data-row="0"].is-unit-complete')).toHaveLength(9);
    const barAfterRow = root.querySelector('#sudoku-feedback-bar');
    expect(barAfterRow.classList.contains('is-complete')).toBe(true);

    // 3. Fill (8,0) with CORRECT digit (3) -> completes Column 0 cleanly!
    root.querySelector('.sudoku-cell[data-row="8"][data-col="0"]').click();
    root.querySelector('[data-pad-digit="3"]').click();
    expect(root.querySelectorAll('.sudoku-cell[data-col="0"].is-unit-complete')).toHaveLength(9);
    expect(root.querySelector('#sudoku-feedback-bar').classList.contains('is-complete')).toBe(true);

    cleanup?.();
  });
});

describe('Chess engine rules & resign guard', () => {
  beforeEach(() => {
    localStorage.clear();
    document.body.innerHTML = '<div id="modal-root"></div><div id="toast-root"></div>';
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('detects geometric pawn attacks on empty squares', () => {
    const empty = Array.from({ length: 8 }, () => Array(8).fill(null));
    empty[4][4] = { type: 'p', color: 'w' };
    expect(isSquareAttacked(empty, 3, 3, 'w')).toBe(true);
    expect(isSquareAttacked(empty, 3, 5, 'w')).toBe(true);
    expect(isSquareAttacked(empty, 3, 4, 'w')).toBe(false);
  });

  it('allows kingside & queenside castling when clear and unattacked, and blocks when attacked or rook moved', () => {
    const state = createInitialChessState();
    state.board[7][5] = null;
    state.board[7][6] = null;
    state.board[7][1] = null;
    state.board[7][2] = null;
    state.board[7][3] = null;
    expect(getLegalMoves(state, 7, 4).some((m) => m.r === 7 && m.c === 6 && m.castle === 'K')).toBe(true);
    expect(getLegalMoves(state, 7, 4).some((m) => m.r === 7 && m.c === 2 && m.castle === 'Q')).toBe(true);

    // Put black rook attacking f1 (transit square) -> kingside castling blocked
    state.board[6][5] = null;
    state.board[1][5] = null;
    state.board[0][5] = { type: 'r', color: 'b' };
    expect(getLegalMoves(state, 7, 4).some((m) => m.castle === 'K')).toBe(false);

    // Put white king in check on e1 -> both castling sides blocked
    state.board[0][5] = null;
    state.board[6][4] = null;
    state.board[1][4] = null;
    state.board[0][4] = { type: 'r', color: 'b' };
    expect(getLegalMoves(state, 7, 4).some((m) => m.castle)).toBe(false);

    // Clear check, move a1 rook via applyMove -> queenside castling revoked, kingside preserved
    state.board[0][4] = null;
    const afterRookMove = applyMove(state, 7, 0, 7, 1);
    expect(afterRookMove.castling.wQ).toBe(false);
    expect(afterRookMove.castling.wK).toBe(true);
    const backRook = applyMove({ ...afterRookMove, turn: 'w' }, 7, 1, 7, 0);
    expect(getLegalMoves(backRook, 7, 4).some((m) => m.castle === 'Q')).toBe(false);
  });

  it('executes kingside and queenside castling moving both king and rook and revokes rights', () => {
    const state = createInitialChessState();
    state.board[7][5] = null;
    state.board[7][6] = null;
    const nextK = applyMove(state, 7, 4, 7, 6);
    expect(nextK.board[7][6]).toEqual({ type: 'k', color: 'w' });
    expect(nextK.board[7][5]).toEqual({ type: 'r', color: 'w' });
    expect(nextK.castling.wK).toBe(false);
    expect(nextK.castling.wQ).toBe(false);

    const stateQ = createInitialChessState();
    stateQ.board[7][1] = null;
    stateQ.board[7][2] = null;
    stateQ.board[7][3] = null;
    const nextQ = applyMove(stateQ, 7, 4, 7, 2);
    expect(nextQ.board[7][2]).toEqual({ type: 'k', color: 'w' });
    expect(nextQ.board[7][3]).toEqual({ type: 'r', color: 'w' });
    expect(nextQ.board[7][0]).toBeNull();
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

  it('records a loss (not a win) when resigning during the bot turn delay in vs AI mode', () => {
    vi.useFakeTimers();
    const root = document.createElement('div');
    const chessGame = GAMES_CATALOG.find((g) => g.id === 'chess');
    const cleanup = mountChessGame(root, { game: chessGame });

    // Human moves e2 -> e4, making it Black AI's turn (during 450ms delay)
    root.querySelector('[data-sq-r="6"][data-sq-c="4"]').click();
    root.querySelector('[data-sq-r="4"][data-sq-c="4"]').click();

    // Resign immediately during Black AI's turn
    root.querySelector('#chess-resign').click();
    document.querySelector('[data-confirm-action]').click();

    const history = getHistory();
    expect(history).toHaveLength(1);
    expect(history[0].result).toBe('loss');
    cleanup();
  });
});
