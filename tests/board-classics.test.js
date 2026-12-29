import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  checkTicTacToeWinner,
  checkConnectFourWinner,
  getCheckersMovesForPiece,
  getAllCheckersMoves
} from '../src/games/memory/board-classics-engine.js';
import { mountTicTacToe, mountCheckers } from '../src/games/memory/board-classics.js';

describe('Board classics QA fixes', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
  });
  afterEach(() => vi.useRealTimers());

  it('detects Tic-Tac-Toe winning line and ignores double-click during bot turn', () => {
    expect(checkTicTacToeWinner(['X', 'X', 'X', null, null, null, null, null, null])).toEqual({
      winner: 'X',
      line: [0, 1, 2]
    });
    const root = document.createElement('div');
    const cleanup = mountTicTacToe(root, {
      game: { id: 'tic-tac-toe', title: 'Tic Tac Toe', category: 'board', xpBase: 25 }
    });
    root.querySelector('[data-ttt="0"]').click();
    // Rapid second click before bot moves must be ignored
    root.querySelector('[data-ttt="1"]').click();
    const xCount = [...root.querySelectorAll('[data-ttt]')].filter((b) => b.textContent.trim() === 'X').length;
    expect(xCount).toBe(1);
    cleanup();
  });

  it('supports Local 2P Pass-and-Play mode in Tic-Tac-Toe', () => {
    const root = document.createElement('div');
    const cleanup = mountTicTacToe(root, {
      game: { id: 'tic-tac-toe', title: 'Tic Tac Toe', category: 'board', xpBase: 25 }
    });
    root.querySelector('[data-ttt-mode="local"]').click();
    root.querySelector('[data-ttt="0"]').click();
    root.querySelector('[data-ttt="1"]').click();
    expect(root.querySelector('[data-ttt="0"]').textContent.trim()).toBe('X');
    expect(root.querySelector('[data-ttt="1"]').textContent.trim()).toBe('O');
    cleanup();
  });

  it('detects zero legal moves when Checkers White pieces are completely blocked', () => {
    const board = Array.from({ length: 8 }, () => Array(8).fill(null));
    board[2][1] = { color: 'w', king: false };
    board[1][0] = { color: 'b', king: false };
    board[1][2] = { color: 'b', king: false };
    board[0][3] = { color: 'b', king: false };
    expect(getAllCheckersMoves(board, 'w')).toHaveLength(0);
    expect(getCheckersMovesForPiece(board, 2, 1)).toHaveLength(0);
  });

  it('returns winning coordinates for Connect Four diagonal align', () => {
    const g = Array.from({ length: 6 }, () => Array(7).fill(0));
    g[5][0] = 1;
    g[4][1] = 1;
    g[3][2] = 1;
    g[2][3] = 1;
    const res = checkConnectFourWinner(g);
    expect(res.winner).toBe(1);
    expect(res.cells).toHaveLength(4);
  });

  it('mounts bespoke wooden Checkers board with captured trays, Local 2P toggle, and no Level 1-10 bar', () => {
    const root = document.createElement('div');
    const cleanup = mountCheckers(root, {
      game: { id: 'checkers', title: 'Checkers', category: 'board', xpBase: 50 }
    });
    expect(root.querySelector('[data-chk-mode="local"]')).not.toBeNull();
    expect(root.querySelector('.checkers-board')).not.toBeNull();
    expect(root.querySelector('.checkers-captured')).not.toBeNull();
    expect(root.querySelector('[data-game-level-select="checkers"]')).toBeNull();
    cleanup();
  });
});
