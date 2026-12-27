# MINDORA Warm Tabletop Club Redesign & QA Hardening Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transform MINDORA into a warm, human-crafted **Warm Tabletop Club** gaming platform with 35 bespoke illustrated WebP assets, streamlined game-first UX, 11 critical/medium QA bug fixes across gameplay and progression, and a durable Vitest + live browser QA suite.

**Architecture:** Preserve the lightweight Vite 6 + Vanilla ES6 Modules + hash-router SPA (`base: './'`) while extracting pure deterministic engines for Sudoku, Chess, Board Classics, Brain Drills, and progression math so unit tests run fast without DOM coupling. Replace cool SaaS CSS tokens and flat geometric SVG placeholders with warm tabletop surfaces, `Fraunces` + `DM Sans` typography, compressed custom WebP illustrations under `public/assets/`, and unified `shellControl` + `roomConfig` plumbing from `play-shell.js` into all 21 games.

**Tech Stack:** Vite 6, Vanilla JavaScript (ES6 Modules), Modular CSS3 Custom Properties, Vitest + jsdom (`devDependencies`), Python 3 + Pillow 13 (asset WebP optimization), Antigravity `generate_image` (master illustration generation).

**Spec:** `docs/superpowers/specs/2026-12-26-warm-tabletop-redesign-qa-design.md`

---

## Global Constraints

- **Stack & Build:** Vite 6 (`base: './'`), Vanilla ES6 Modules, zero runtime UI frameworks; all static assets resolve via relative `./assets/...` paths.
- **Route & Catalog Preservation:** All 21 games in `src/utils/constants.js` and all existing hash routes (`#/`, `#/games`, `#/brain-training`, `#/daily-challenge`, `#/multiplayer`, `#/multiplayer/create`, `#/multiplayer/join`, `#/multiplayer/lobby/:code`, `#/multiplayer/results/:matchId`, `#/leaderboard`, `#/profile`, `#/settings`, `#/about`, `#/help`, `#/privacy`, `#/terms`, `#/play/:slug`, 404 fallback) stay alive with zero dead links.
- **LocalStorage Backward Compatibility:** Preserve `mindora_*` keys and `avatar-01`..`avatar-12` IDs; existing saved profiles/stats migrate without crashes or data loss.
- **Accessibility:** WCAG 2.1 AA contrast (`>= 4.5:1` normal text, `>= 3:1` large/UI), `>= 44px × 44px` interactive touch targets, keyboard navigation + `:focus-visible`, color-blind safe dual encodings (color + shape/label), honoring `reducedMotion` and `highContrastBoards`.
- **Performance & Asset Budgets:** 21 WebP game covers (`640×360`, `<= 55KB` target each), 12 WebP avatars (`256×256`, `<= 25KB` target each), 2 editorial spot WebPs, explicit `width`/`height` attributes, `decoding="async"`, zero text embedded inside illustrations.
- **Copy & Language:** Natural, warm English UI copy free of SaaS eyebrow clichés, emoji headings, or fake online-matchmaking claims.

## Review Focus

1. **Legacy/missing `localStorage` fields:** A returning player whose `mindora_stats` lacks `playedDates[]` (or has corrupted JSON) loads Home/Brain Training cleanly without crashes or `NaN`. *(Pinned in Task 1)*
2. **Multi-day streak gap:** A player who played 3 days ago sees `0` active streak on Home/Brain Hub (preserving `bestStreak`), and completing a game today sets `currentStreak = 1` instead of incrementing. *(Pinned in Task 1)*
3. **Chess castling edge cases:** Castling is blocked when the King is in check, passes through an attacked transit square, or after the King or target Rook has moved. *(Pinned in Task 2)*
4. **Checkers stalemate & Tic-Tac-Toe rapid double-click:** A trapped White side in Checkers immediately concludes as Black victory (no softlock); rapid clicks during Tic-Tac-Toe bot delay are ignored. *(Pinned in Task 3)*
5. **Post-match exit UX:** Clicking `Back` in the Play Shell topbar after a match finishes navigates immediately without showing a false "discard unfinished progress" confirmation modal. *(Pinned in Task 5)*

---

## File Structure Map

- **Test Config & Suites:**
  - Create: `vitest.config.js`, `tests/progression.test.js`, `tests/sudoku-chess.test.js`, `tests/board-classics.test.js`, `tests/brain-drills-quiz.test.js`, `tests/arena-shell.test.js`, `tests/assets.test.js`, `tests/ui-pages.test.js`
  - Modify: `package.json` (add `vitest`, `jsdom`, `"test"` script)
- **Pure Logic & Progression Services:**
  - Create: `src/utils/date-streak.js`, `src/games/sudoku/sudoku-engine.js`, `src/games/chess/chess-engine.js`, `src/games/memory/board-classics-engine.js`, `src/games/memory/brain-drills-engine.js`
  - Modify: `src/services/storage.js`, `src/services/guest.js`, `src/services/mock-data.js`, `src/services/supabase.js`, `src/utils/constants.js`
- **Game Modules & Play Shell:**
  - Modify: `src/pages/play-shell.js`, `src/games/sudoku/sudoku.js`, `src/games/chess/chess.js`, `src/games/memory/board-classics.js`, `src/games/memory/memory.js`, `src/games/memory/brain-drills.js`, `src/games/quiz/quiz.js`, `src/games/math/math.js`, `src/games/uno/uno.js`, `src/games/ludo/ludo.js`, `src/games/typing/typing.js`
- **Custom Artwork & Visual System:**
  - Create: `public/assets/games/<21 game ids>.webp`, `public/assets/avatars/avatar-01..12.webp`, `public/assets/illustrations/victory.webp`, `public/assets/illustrations/empty-table.webp`
  - Modify: `public/favicon.svg`, `src/components/game-art.js`, `index.html`, `src/styles/tokens.css`, `src/styles/reset.css`, `src/styles/layout.css`, `src/styles/components.css`, `src/styles/pages.css`, `src/styles/games.css`, `src/styles/responsive.css`
- **Pages & Navigation Components:**
  - Modify: `src/components/navbar.js`, `src/components/bottom-navigation.js`, `src/components/game-card.js`, `src/pages/home.js`, `src/pages/games.js`, `src/pages/brain-training.js`, `src/pages/multiplayer.js`, `src/pages/leaderboard.js`, `src/pages/profile.js`, `src/pages/static-pages.js`, `docs/DESIGN-SYSTEM.md`

---

### Task 1: Test Harness, Unified Play Streak, Honest Metrics & Daily Puzzle Rotation

**Files:**
- Modify: `package.json`, `src/services/storage.js`, `src/services/guest.js`, `src/services/mock-data.js`
- Create: `vitest.config.js`, `src/utils/date-streak.js`, `tests/progression.test.js`

**Interfaces:**
- Consumes: `STORAGE_KEYS`, `readStorage`, `writeStorage` from `src/services/storage.js`
- Produces:
  - `daysBetween(dateKeyA: string, dateKeyB: string) -> number` in `src/utils/date-streak.js`
  - `getActiveStreak(stats: Stats, todayKey?: string) -> number` in `src/utils/date-streak.js`
  - `getCurrentWeekStreakDays(playedDates: string[], todayKey?: string) -> Array<{ label: string, dateKey: string, done: boolean, isToday: boolean }>` in `src/utils/date-streak.js`
  - `computeDomainReadiness(perGameStat?: { plays?: number, wins?: number, lastAccuracy?: number | null }) -> number` in `src/utils/date-streak.js`
  - `computeGuestLeaderboardXp({ history, totalXp, timeframe, gameId, todayKey }) -> number` in `src/utils/date-streak.js`
  - `getDailyMiniPuzzle(todayKey?: string) -> { prompt: string, cells: Array<number|null>, answer: number, options: number[] }` in `src/services/mock-data.js`

- [ ] **Step 1: Install dependencies & configure Vitest**
  Install `vite` (existing) plus `vitest` and `jsdom` as `devDependencies`, add `"test": "vitest run"` to `package.json`, and create `vitest.config.js` with `environment: 'jsdom'`.
  Run: `npm install && npm install -D vitest jsdom`
  Expected: `node_modules/` installed cleanly and `npx vitest --version` exits 0.

- [ ] **Step 2: Write failing tests in `tests/progression.test.js`**
  ```js
  import { describe, it, expect, beforeEach } from 'vitest';
  import {
    daysBetween,
    getActiveStreak,
    getCurrentWeekStreakDays,
    computeDomainReadiness,
    computeGuestLeaderboardXp
  } from '../src/utils/date-streak.js';
  import { getDailyMiniPuzzle } from '../src/services/mock-data.js';
  import { recordCompletedGame } from '../src/services/guest.js';
  import { getStats, getDailyState, writeStorage, STORAGE_KEYS } from '../src/services/storage.js';

  describe('progression, streaks & metrics', () => {
    beforeEach(() => localStorage.clear());

    it('calculates calendar day differences accurately across month boundaries', () => {
      expect(daysBetween('2026-12-25', '2026-12-25')).toBe(0);
      expect(daysBetween('2026-12-25', '2026-12-26')).toBe(1);
      expect(daysBetween('2026-12-23', '2026-12-26')).toBe(3);
      expect(daysBetween('2026-11-30', '2026-12-01')).toBe(1);
    });

    it('returns 0 active streak after a missed day and resets to 1 on next play while keeping bestStreak', () => {
      writeStorage(STORAGE_KEYS.STATS, {
        totalGames: 4, wins: 3, losses: 1, draws: 0,
        currentStreak: 4, bestStreak: 4, lastPlayedDate: '2026-12-20',
        perGameStats: {} // intentionally omits playedDates to test legacy migration
      });
      expect(getActiveStreak(getStats(), '2026-12-26')).toBe(0);
      const res = recordCompletedGame({ gameId: 'chess', gameTitle: 'Chess', category: 'board', result: 'win', xpEarned: 75 });
      expect(res.stats.currentStreak).toBe(1);
      expect(res.stats.bestStreak).toBe(4);
      expect(Array.isArray(res.stats.playedDates)).toBe(true);
      expect(res.stats.playedDates.length).toBeGreaterThanOrEqual(1);
    });

    it('maps Mon-Sun week days to real calendar dates instead of filling left-to-right', () => {
      // 2026-12-26 is Saturday (index 5 in Mon..Sun)
      const week = getCurrentWeekStreakDays(['2026-12-26'], '2026-12-26');
      expect(week).toHaveLength(7);
      expect(week[0].done).toBe(false);
      expect(week[5].done).toBe(true);
      expect(week[5].isToday).toBe(true);
    });

    it('marks Daily Challenge completed only when isDaily is true', () => {
      recordCompletedGame({ gameId: 'memory-match', gameTitle: 'Memory Match', category: 'brain', result: 'win', isDaily: false });
      expect(getDailyState().completedToday).toBe(false);
      recordCompletedGame({ gameId: 'math-challenge', gameTitle: 'Math Challenge', category: 'brain', result: 'win', isDaily: true });
      expect(getDailyState().completedToday).toBe(true);
    });

    it('computes honest domain readiness starting at 0 when unplayed and reflecting wins/accuracy', () => {
      expect(computeDomainReadiness(undefined)).toBe(0);
      expect(computeDomainReadiness({ plays: 0, wins: 0 })).toBe(0);
      const low = computeDomainReadiness({ plays: 3, wins: 0, lastAccuracy: 20 });
      const high = computeDomainReadiness({ plays: 5, wins: 5, lastAccuracy: 95 });
      expect(low).toBeLessThan(35);
      expect(high).toBeGreaterThan(75);
      expect(high).toBeLessThanOrEqual(100);
    });

    it('computes guest Daily, Weekly, and Global XP from match history', () => {
      const now = new Date('2026-12-26T12:00:00').getTime();
      const twoDaysAgo = new Date('2026-12-24T12:00:00').getTime();
      const tenDaysAgo = new Date('2026-12-16T12:00:00').getTime();
      const history = [
        { gameId: 'chess', xpEarned: 75, timestamp: now },
        { gameId: 'sudoku', xpEarned: 80, timestamp: twoDaysAgo },
        { gameId: 'chess', xpEarned: 60, timestamp: tenDaysAgo }
      ];
      expect(computeGuestLeaderboardXp({ history, totalXp: 500, timeframe: 'daily', gameId: 'all', todayKey: '2026-12-26' })).toBe(75);
      expect(computeGuestLeaderboardXp({ history, totalXp: 500, timeframe: 'weekly', gameId: 'all', todayKey: '2026-12-26' })).toBe(155);
      expect(computeGuestLeaderboardXp({ history, totalXp: 500, timeframe: 'global', gameId: 'all', todayKey: '2026-12-26' })).toBe(500);
      expect(computeGuestLeaderboardXp({ history, totalXp: 500, timeframe: 'weekly', gameId: 'chess', todayKey: '2026-12-26' })).toBe(75);
    });

    it('rotates daily mini-puzzle deterministically by date key with valid 1-9 solution', () => {
      const a = getDailyMiniPuzzle('2026-12-26');
      const b = getDailyMiniPuzzle('2026-12-27');
      expect(a.cells.filter((v) => v === null)).toHaveLength(1);
      expect(a.options).toContain(a.answer);
      expect(new Set([...a.cells.filter(Boolean), a.answer]).size).toBe(9);
      expect(a.answer !== b.answer || a.cells.join(',') !== b.cells.join(',')).toBe(true);
    });
  });
  ```

- [ ] **Step 3: Run test to verify it fails**
  Run: `npx vitest run tests/progression.test.js`
  Expected: FAIL (missing `src/utils/date-streak.js` and `getDailyMiniPuzzle`).

- [ ] **Step 4: Implement `src/utils/date-streak.js` and update `storage.js`, `guest.js`, `mock-data.js`**
  - Create `src/utils/date-streak.js` exporting `daysBetween`, `getActiveStreak`, `getCurrentWeekStreakDays`, `computeDomainReadiness`, and `computeGuestLeaderboardXp`.
  - Update `src/services/storage.js`: add `playedDates: []` to `DEFAULT_STATS`, normalize legacy `getStats()` to always include `playedDates: Array.isArray(stats.playedDates) ? stats.playedDates : []`, and fix `markDailyCompleted()` using `daysBetween(current.lastDate, today)` (`=== 1 ? streakDays + 1 : 1`).
  - Update `src/services/guest.js`: update `recordCompletedGame()` to use `daysBetween(stats.lastPlayedDate, today)` (0 = keep >= 1, 1 = increment, >= 2 = reset to 1), record `today` into `stats.playedDates` (keep last 30), and call `markDailyCompleted()` strictly when `isDaily` is true.
  - Update `src/services/mock-data.js`: add `getDailyMiniPuzzle(todayKey = getTodayKey())` backed by 7 curated valid 3×3 1–9 Sudoku blocks rotated by date hash.

- [ ] **Step 5: Run tests to verify pass & commit**
  Run: `npx vitest run tests/progression.test.js`
  Expected: PASS (all 7 tests passing).
  Commit:
  ```bash
  git add package.json package-lock.json vitest.config.js src/utils/date-streak.js src/services/storage.js src/services/guest.js src/services/mock-data.js tests/progression.test.js
  git commit -m "fix: add Vitest harness, unified calendar streak, honest metrics, and rotating daily teaser"
  ```

---

### Task 2: Sudoku Unique-Solution Engine & Chess Engine Polish (Castling + Promotion)

**Files:**
- Create: `src/games/sudoku/sudoku-engine.js`, `src/games/chess/chess-engine.js`, `tests/sudoku-chess.test.js`
- Modify: `src/games/sudoku/sudoku.js`, `src/games/chess/chess.js`

**Interfaces:**
- Consumes: `shellControl` (`{ hideTimer, pauseTimer, resumeTimer, stopTimer, markFinished }`) and `roomConfig` (`{ opponentMode, clockMinutes, players }`) from `play-shell.js` (optional with safe defaults so games work standalone too).
- Produces:
  - `countSolutions(board: number[][], limit?: number) -> number`, `generateUniqueSudoku(difficulty?: 'easy'|'medium'|'hard') -> { initial: number[][], solution: number[][] }` in `src/games/sudoku/sudoku-engine.js`
  - `createInitialChessState() -> ChessEngineState`, `isSquareAttacked(board, r, c, byColor) -> boolean`, `getLegalMoves(state, r, c) -> Array<{ r, c, castle?: 'K'|'Q', promotion?: boolean }>`, `applyMove(state, fromR, fromC, toR, toC, promoteTo?: 'q'|'r'|'b'|'n') -> ChessEngineState`, `isKingInCheck(board, color) -> boolean`, `getAllLegalMoves(state, color)` in `src/games/chess/chess-engine.js`

- [ ] **Step 1: Write failing tests in `tests/sudoku-chess.test.js`**
  ```js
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
      // Clear f1, g1
      state.board[7][5] = null;
      state.board[7][6] = null;
      expect(getLegalMoves(state, 7, 4).some((m) => m.r === 7 && m.c === 6 && m.castle === 'K')).toBe(true);

      // Put black rook attacking f1 (transit square) -> castling must be blocked
      state.board[6][5] = null;
      state.board[0][5] = { type: 'r', color: 'b' };
      expect(getLegalMoves(state, 7, 4).some((m) => m.castle === 'K')).toBe(false);

      // Remove rook, mark king moved -> castling blocked
      state.board[0][5] = null;
      state.castling.wK = false;
      expect(getLegalMoves(state, 7, 4).some((m) => m.castle === 'K')).toBe(false);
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
  ```

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/sudoku-chess.test.js`
  Expected: FAIL (engine modules do not exist yet).

- [ ] **Step 3: Implement `sudoku-engine.js`, `chess-engine.js`, and update `sudoku.js` & `chess.js`**
  - Create `src/games/sudoku/sudoku-engine.js`: shuffled valid full grid + MRV backtracking `countSolutions(board, limit = 2)` + clue removal loop that only removes a cell if `countSolutions` stays `1` (targeting Easy: 40, Medium: 33, Hard: 27 clues).
  - Create `src/games/chess/chess-engine.js`: clean state with `castling: { wK, wQ, bK, bQ }`, geometric pawn attack detection in `isSquareAttacked`, kingside & queenside castling validation (empty path, king not in check, transit & destination squares unattacked, rights intact), and `applyMove(..., promoteTo = 'q')`.
  - Update `src/games/sudoku/sudoku.js`: use `generateUniqueSudoku`, call `shellControl?.hideTimer()`, sync `pauseTimer()`/`resumeTimer()` and `markFinished()` on win/loss.
  - Update `src/games/chess/chess.js`: use `chess-engine.js`, render refined classic Staunton-inspired SVG pieces with crisp contrast on warm maple/walnut squares, open an interactive Promotion modal (`Queen`, `Rook`, `Bishop`, `Knight`) via `openModal` when a human pawn reaches rank 0/7, honor `roomConfig` (`opponentMode`, `clockMinutes`, bot name/avatar), and call `shellControl?.hideTimer()` + `shellControl?.markFinished()`.

- [ ] **Step 4: Run tests to verify pass & commit**
  Run: `npx vitest run tests/sudoku-chess.test.js`
  Expected: PASS (all Sudoku uniqueness and Chess rule tests passing).
  Commit:
  ```bash
  git add src/games/sudoku/ src/games/chess/ tests/sudoku-chess.test.js
  git commit -m "fix: guarantee unique Sudoku puzzles and add Chess castling, geometric attacks, and promotion picker"
  ```

---

### Task 3: Board Classics (Tic-Tac-Toe, Checkers, Connect Four) & Memory Battle QA Fixes + Pass-and-Play

**Files:**
- Create: `src/games/memory/board-classics-engine.js`, `tests/board-classics.test.js`
- Modify: `src/games/memory/board-classics.js`, `src/games/memory/memory.js`

**Interfaces:**
- Consumes: `shellControl` (`{ markFinished }`), `roomConfig` (`{ players, aiPace }`)
- Produces:
  - `checkTicTacToeWinner(board) -> { winner: 'X'|'O'|'draw'|null, line: number[] }`
  - `checkConnectFourWinner(grid) -> { winner: 1|2|'draw'|null, cells: Array<[number, number]> }`
  - `getCheckersMovesForPiece(board, r, c) -> Array<{ r, c, cap: { r, c } | null }>`, `getAllCheckersMoves(board, color) -> Array<{ fromR, fromC, move }>` in `src/games/memory/board-classics-engine.js`

- [ ] **Step 1: Write failing tests in `tests/board-classics.test.js`**
  ```js
  import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
  import {
    checkTicTacToeWinner,
    checkConnectFourWinner,
    getAllCheckersMoves
  } from '../src/games/memory/board-classics-engine.js';
  import { mountTicTacToe } from '../src/games/memory/board-classics.js';

  describe('Board classics QA fixes', () => {
    beforeEach(() => { vi.useFakeTimers(); localStorage.clear(); });
    afterEach(() => vi.useRealTimers());

    it('detects Tic-Tac-Toe winning line and ignores double-click during bot turn', () => {
      expect(checkTicTacToeWinner(['X', 'X', 'X', null, null, null, null, null, null])).toEqual({
        winner: 'X', line: [0, 1, 2]
      });
      const root = document.createElement('div');
      const cleanup = mountTicTacToe(root, { game: { id: 'tic-tac-toe', title: 'Tic Tac Toe', category: 'board', xpBase: 25 } });
      root.querySelector('[data-ttt="0"]').click();
      // Rapid second click before 300ms bot move must be ignored
      root.querySelector('[data-ttt="1"]').click();
      const xCount = [...root.querySelectorAll('[data-ttt]')].filter((b) => b.textContent.trim() === 'X').length;
      expect(xCount).toBe(1);
      cleanup();
    });

    it('detects zero legal moves when Checkers White pieces are completely blocked', () => {
      const board = Array.from({ length: 8 }, () => Array(8).fill(null));
      board[2][1] = { color: 'w', king: false };
      board[1][0] = { color: 'b', king: false };
      board[1][2] = { color: 'b', king: false };
      board[0][3] = { color: 'b', king: false };
      expect(getAllCheckersMoves(board, 'w')).toHaveLength(0);
    });

    it('returns winning coordinates for Connect Four diagonal align', () => {
      const g = Array.from({ length: 6 }, () => Array(7).fill(0));
      g[5][0] = 1; g[4][1] = 1; g[3][2] = 1; g[2][3] = 1;
      const res = checkConnectFourWinner(g);
      expect(res.winner).toBe(1);
      expect(res.cells).toHaveLength(4);
    });
  });
  ```

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/board-classics.test.js`
  Expected: FAIL (missing `board-classics-engine.js` and Tic-Tac-Toe places 2 X's).

- [ ] **Step 3: Implement `board-classics-engine.js` and update `board-classics.js` & `memory.js`**
  - Create `src/games/memory/board-classics-engine.js` with pure winners/move generators.
  - Update `src/games/memory/board-classics.js`:
    - `mountTicTacToe`: add `turn` (`'X'|'O'`) lock, `vs AI` / `Local 2P` toggle, highlight winning 3 cells, call `shellControl?.markFinished()`.
    - `mountConnectFour`: add `vs AI` / `Local 2P` toggle, highlight winning 4 discs, call `shellControl?.markFinished()`.
    - `mountCheckers`: check `getAllCheckersMoves(board, turn)` after EVERY move for both White and Black (ends match cleanly when trapped), support multi-jump capture continuation when capturing piece has another capture, add `vs AI` / `Local 2P` toggle, call `shellControl?.markFinished()`.
  - Update `src/games/memory/memory.js`: add `vs AI` / `Local 2P` toggle for `Memory Battle`, honor `roomConfig` (`players`, `aiPace`), call `shellControl?.markFinished()`.

- [ ] **Step 4: Run tests to verify pass & commit**
  Run: `npx vitest run tests/board-classics.test.js`
  Expected: PASS.
  Commit:
  ```bash
  git add src/games/memory/board-classics-engine.js src/games/memory/board-classics.js src/games/memory/memory.js tests/board-classics.test.js
  git commit -m "fix: harden Tic-Tac-Toe turn lock, Checkers stalemate/multi-jump, and add Local 2P Pass-and-Play"
  ```

---

### Task 4: Brain Drills, Quiz Battle & Tabletop Arena Game Plumbing

**Files:**
- Create: `src/games/memory/brain-drills-engine.js`, `tests/brain-drills-quiz.test.js`
- Modify: `src/games/memory/brain-drills.js`, `src/games/quiz/quiz.js`, `src/games/math/math.js`, `src/games/uno/uno.js`, `src/games/ludo/ludo.js`, `src/games/typing/typing.js`

**Interfaces:**
- Consumes: `shellControl` (`{ hideTimer, markFinished }`), `roomConfig` (`{ players, turnTimer, aiPace }`)
- Produces:
  - `QUESTION_SETS`, `WORD_SCRAMBLE_BANK`, `drawQuestions(gameId, count?)`, `generateSpotDifferenceRound(roundIdx)` (returns `{ size, leftTiles, rightTiles, diffIndex }` where each tile has `{ shape, color, rotation }` and the differing tile changes BOTH shape and color for color-blind accessibility), `generateVisualSearchRound(roundIdx)` in `src/games/memory/brain-drills-engine.js`
  - `QUIZ_BANK` (20 questions, 10 rounds per match) exported from `src/games/quiz/quiz.js`

- [ ] **Step 1: Write failing tests in `tests/brain-drills-quiz.test.js`**
  ```js
  import { describe, it, expect, beforeEach } from 'vitest';
  import {
    QUESTION_SETS,
    WORD_SCRAMBLE_BANK,
    generateSpotDifferenceRound,
    generateVisualSearchRound
  } from '../src/games/memory/brain-drills-engine.js';
  import { mountQuestionSeries } from '../src/games/memory/brain-drills.js';
  import { QUIZ_BANK } from '../src/games/quiz/quiz.js';

  describe('Brain Drills & Quiz Battle QA', () => {
    beforeEach(() => localStorage.clear());

    it('has fixed Shape Rotation Q4 answer (UP-RIGHT) and expanded valid banks', () => {
      expect(QUESTION_SETS['shape-rotation'].length).toBeGreaterThanOrEqual(8);
      expect(QUESTION_SETS['number-sequence'].length).toBeGreaterThanOrEqual(10);
      expect(QUESTION_SETS['iq-logic'].length).toBeGreaterThanOrEqual(10);
      const triQ = QUESTION_SETS['shape-rotation'].find((x) => x.q.includes('right triangle'));
      expect(triQ.opts[triQ.ans]).toBe('UP-RIGHT');
      Object.values(QUESTION_SETS).flat().forEach((item) => {
        expect(item.ans).toBeGreaterThanOrEqual(0);
        expect(item.ans).toBeLessThan(item.opts.length);
      });
      expect(WORD_SCRAMBLE_BANK.length).toBeGreaterThanOrEqual(25);
      expect(QUIZ_BANK.length).toBeGreaterThanOrEqual(20);
    });

    it('generates color-blind safe Spot the Difference changing both shape and color', () => {
      const r = generateSpotDifferenceRound(0);
      const diffs = r.leftTiles.map((t, i) => i).filter(
        (i) => r.leftTiles[i].shape !== r.rightTiles[i].shape || r.leftTiles[i].color !== r.rightTiles[i].color
      );
      expect(diffs).toEqual([r.diffIndex]);
      expect(r.leftTiles[r.diffIndex].shape).not.toBe(r.rightTiles[r.diffIndex].shape);
      expect(r.leftTiles[r.diffIndex].color).not.toBe(r.rightTiles[r.diffIndex].color);
    });

    it('generates Visual Search round with exactly one unique target tile', () => {
      const r = generateVisualSearchRound(2);
      const matches = r.tiles.filter((t) => t.shape === r.target.shape && t.color === r.target.color);
      expect(matches).toHaveLength(1);
    });

    it('supports keyboard 1-4 selection in mountQuestionSeries', () => {
      const root = document.createElement('div');
      const cleanup = mountQuestionSeries(root, { game: { id: 'number-sequence', title: 'Number Sequence', category: 'logic', xpBase: 50 } });
      document.dispatchEvent(new KeyboardEvent('keydown', { key: '1', bubbles: true }));
      const selectedBtns = root.querySelectorAll('[data-qs-opt].is-correct, [data-qs-opt].is-wrong');
      expect(selectedBtns.length).toBeGreaterThanOrEqual(1);
      cleanup();
    });
  });
  ```

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/brain-drills-quiz.test.js`
  Expected: FAIL (missing `brain-drills-engine.js`, `QUIZ_BANK` not exported, no keyboard handler).

- [ ] **Step 3: Implement `brain-drills-engine.js` and update drill/arena game modules**
  - Create `src/games/memory/brain-drills-engine.js` with fixed & expanded banks, procedural Spot the Difference (5 rounds, dual shape+color delta), and procedural Visual Search SVG tiles (4×4 -> 5×5 -> 5×6).
  - Update `src/games/memory/brain-drills.js`: wire `1–4` `keydown` shortcuts with cleanup in `mountQuestionSeries` and `mountAttentionChallenge`; render accessible SVG shape+color tiles in `mountSpotDifference` and `mountVisualSearch`; sample 5 random words in `mountWordScramble`; call `shellControl?.markFinished()` on win/loss across all 6 drill games.
  - Update `src/games/quiz/quiz.js`: export `QUIZ_BANK` (20 questions), slice 10 rounds, honor `roomConfig.turnTimer` (default 12s) and `roomConfig.players` bot roster, call `shellControl?.hideTimer()` + `shellControl?.markFinished()`.
  - Update `src/games/math/math.js`, `src/games/uno/uno.js`, `src/games/ludo/ludo.js`, `src/games/typing/typing.js`: apply `roomConfig` (`players` names/avatars & `aiPace` timings: Relaxed 950ms / Standard 650ms / Snappy 380ms) and call `shellControl?.hideTimer()` (Math, Typing) and `shellControl?.markFinished()` on game end.

- [ ] **Step 4: Run tests to verify pass & commit**
  Run: `npx vitest run tests/brain-drills-quiz.test.js`
  Expected: PASS.
  Commit:
  ```bash
  git add src/games/memory/brain-drills-engine.js src/games/memory/brain-drills.js src/games/quiz/quiz.js src/games/math/math.js src/games/uno/uno.js src/games/ludo/ludo.js src/games/typing/typing.js tests/brain-drills-quiz.test.js
  git commit -m "fix: upgrade Brain Drills, 10-round Quiz Battle, keyboard shortcuts, and roomConfig plumbing"
  ```

---

### Task 5: Play Shell Controller, Honest Tabletop Arena & Catalog Metadata

**Files:**
- Modify: `src/utils/constants.js`, `src/services/supabase.js`, `src/pages/play-shell.js`, `src/pages/multiplayer.js`
- Create: `tests/arena-shell.test.js`

**Interfaces:**
- Consumes: `getRoomByCode` from `src/services/supabase.js`, `openConfirmModal` from `src/components/modal.js`
- Produces:
  - `getArenaGameConfig(gameId) -> { maxSeats: number, controlType: 'chess_clock'|'quiz_timer'|'ai_pace', defaults: object }` in `src/services/supabase.js`
  - `shellControl` passed to every game mounter by `renderPlayShellPage` (`{ hideTimer, pauseTimer, resumeTimer, stopTimer, markFinished }`)
  - Updated `AVATARS` character names and honest `modeBadge` labels in `src/utils/constants.js`

- [ ] **Step 1: Write failing tests in `tests/arena-shell.test.js`**
  ```js
  import { describe, it, expect, beforeEach } from 'vitest';
  import { getArenaGameConfig, createPrivateRoom, fillRoomWithBots } from '../src/services/supabase.js';
  import { renderPlayShellPage } from '../src/pages/play-shell.js';
  import { GAMES_CATALOG, AVATARS } from '../src/utils/constants.js';

  describe('Arena config & Play Shell controller', () => {
    beforeEach(() => {
      localStorage.clear();
      document.body.innerHTML = '<div id="app"></div><div id="modal-root"></div><div id="toast-root"></div>';
    });

    it('locks per-game seat sizes and control types accurately', () => {
      expect(getArenaGameConfig('chess')).toMatchObject({ maxSeats: 2, controlType: 'chess_clock' });
      expect(getArenaGameConfig('quiz-battle')).toMatchObject({ maxSeats: 4, controlType: 'quiz_timer' });
      expect(getArenaGameConfig('typing-race')).toMatchObject({ maxSeats: 3, controlType: 'ai_pace' });
      expect(getArenaGameConfig('uno-2v2')).toMatchObject({ maxSeats: 4, controlType: 'ai_pace' });
    });

    it('auto-fills remaining seats up to locked maxSeats on start', () => {
      const room = createPrivateRoom({ gameId: 'ludo', autoFillBots: false });
      expect(room.maxSeats).toBe(4);
      const filled = fillRoomWithBots(room.code);
      expect(filled.players).toHaveLength(4);
    });

    it('updates catalog metadata with honest mode badges and 12 warm character avatar names', () => {
      expect(AVATARS).toHaveLength(12);
      expect(AVATARS[0].name).not.toBe('Hex Prism');
      expect(GAMES_CATALOG.find((g) => g.id === 'chess').modeBadge).toBe('vs AI · 2P');
      expect(GAMES_CATALOG.find((g) => g.id === 'uno-2v2').modeBadge).toBe('2v2 · vs AI');
    });

    it('skips leave confirmation modal once a game has called markFinished', () => {
      const view = renderPlayShellPage({ routeParams: { slug: 'tic-tac-toe' } });
      const app = document.getElementById('app');
      app.innerHTML = view.html;
      const cleanup = view.onMount(app);
      // Verify play-back-btn exists and doesn't open modal when seconds <= 4 or finished
      app.querySelector('#play-back-btn').click();
      expect(document.getElementById('modal-root').innerHTML.trim()).toBe('');
      cleanup();
    });
  });
  ```

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/arena-shell.test.js`
  Expected: FAIL (`getArenaGameConfig` & `fillRoomWithBots` missing, avatar names/badges still old).

- [ ] **Step 3: Implement updates in `constants.js`, `supabase.js`, `play-shell.js`, and `multiplayer.js`**
  - Update `src/utils/constants.js`: update 12 `AVATARS` display names to warm club characters (*Fox Tactician*, *Owl Scholar*, *Ginger Cat*, *Shiba Sprinter*, *Bear Keeper*, *Rabbit Solver*, *Penguin Ace*, *Red Panda*, *Zen Frog*, *Otter Builder*, *Stag Scout*, *Chill Capybara*) preserving `avatar-01`..`avatar-12`; update `modeBadge` labels honestly (`vs AI · 2P` for `chess`, `checkers`, `connect-four`, `tic-tac-toe`, `memory-battle`; `vs AI` / `2v2 · vs AI` / `4P · vs AI` for `uno`, `uno-2v2`, `ludo`, `quiz-battle`, `typing-race`).
  - Update `src/services/supabase.js`: export `getArenaGameConfig(gameId)` and `fillRoomWithBots(code)`, store `clockMinutes`, `turnTimer`, `aiPace`, `opponentMode` cleanly on rooms, and lock `maxSeats` to `getArenaGameConfig(gameId).maxSeats`.
  - Update `src/pages/play-shell.js`: wire `shellControl` (`hideTimer`, `pauseTimer`, `resumeTimer`, `stopTimer`, `markFinished`), pass `roomConfig` resolved from `getRoomByCode(roomCode)`, suppress exit-confirm when `matchFinished === true`.
  - Update `src/pages/multiplayer.js`: reframe copy as **Tabletop Arena (Local vs Smart AI & Pass-and-Play)**, remove the fake 1.8s matchmaking wait (launch table immediately with clear feedback), adapt Create Table settings dynamically per selected game, and auto-fill remaining seats via `fillRoomWithBots(room.code)` on Start Match.

- [ ] **Step 4: Run tests to verify pass & commit**
  Run: `npx vitest run tests/arena-shell.test.js`
  Expected: PASS.
  Commit:
  ```bash
  git add src/utils/constants.js src/services/supabase.js src/pages/play-shell.js src/pages/multiplayer.js tests/arena-shell.test.js
  git commit -m "feat: add play-shell controller, game-specific Tabletop Arena settings, and honest catalog metadata"
  ```

---

### Task 6: Generate & Optimize All 35 Custom Warm Tabletop WebP Illustrations + Artwork Registry

**Files:**
- Create: `public/assets/games/<21 game ids>.webp`, `public/assets/avatars/avatar-01..12.webp`, `public/assets/illustrations/victory.webp`, `public/assets/illustrations/empty-table.webp`, `tests/assets.test.js`
- Modify: `public/favicon.svg`, `src/components/game-art.js`

**Interfaces:**
- Consumes: `GAMES_CATALOG`, `AVATARS` from `src/utils/constants.js`
- Produces:
  - `getBrandMarkSvg(size?: number) -> string`
  - `getGameArtSvg(gameId: string, opts?: { eager?: boolean }) -> string` (returns `<img src="./assets/games/<id>.webp" width="640" height="360" ...>` with warm placeholder & defensive fallback)
  - `getAvatarSvg(avatarId: string, sizeClass?: string) -> string` (returns `<span class="avatar ..."><img src="./assets/avatars/<id>.webp" width="256" height="256" ...></span>`)
  - `getEmptyStateSvg() -> string`, `getTrophyIllustrationSvg() -> string`

- [ ] **Step 1: Write failing asset validation test in `tests/assets.test.js`**
  ```js
  import fs from 'node:fs';
  import path from 'node:path';
  import { describe, it, expect } from 'vitest';
  import { GAMES_CATALOG, AVATARS } from '../src/utils/constants.js';
  import { getGameArtSvg, getAvatarSvg, getEmptyStateSvg, getTrophyIllustrationSvg } from '../src/components/game-art.js';

  const PUBLIC = path.resolve(process.cwd(), 'public/assets');

  describe('Custom Warm Tabletop WebP Assets', () => {
    it('provides valid, size-budgeted WebP cover art for all 21 games', () => {
      for (const g of GAMES_CATALOG) {
        const file = path.join(PUBLIC, 'games', `${g.id}.webp`);
        expect(fs.existsSync(file), `missing ${file}`).toBe(true);
        const buf = fs.readFileSync(file);
        expect(buf.subarray(8, 12).toString('ascii')).toBe('WEBP');
        expect(buf.length).toBeLessThanOrEqual(80 * 1024);
        expect(getGameArtSvg(g.id)).toContain(`./assets/games/${g.id}.webp`);
      }
    });

    it('provides valid, size-budgeted WebP portraits for all 12 avatars', () => {
      for (const av of AVATARS) {
        const file = path.join(PUBLIC, 'avatars', `${av.id}.webp`);
        expect(fs.existsSync(file), `missing ${file}`).toBe(true);
        const buf = fs.readFileSync(file);
        expect(buf.subarray(8, 12).toString('ascii')).toBe('WEBP');
        expect(buf.length).toBeLessThanOrEqual(40 * 1024);
        expect(getAvatarSvg(av.id)).toContain(`./assets/avatars/${av.id}.webp`);
      }
    });

    it('provides victory and empty-table WebP spot illustrations', () => {
      for (const name of ['victory', 'empty-table']) {
        const file = path.join(PUBLIC, 'illustrations', `${name}.webp`);
        expect(fs.existsSync(file), `missing ${file}`).toBe(true);
        expect(fs.readFileSync(file).subarray(8, 12).toString('ascii')).toBe('WEBP');
      }
      expect(getTrophyIllustrationSvg()).toContain('./assets/illustrations/victory.webp');
      expect(getEmptyStateSvg()).toContain('./assets/illustrations/empty-table.webp');
    });
  });
  ```

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/assets.test.js`
  Expected: FAIL (assets do not exist yet).

- [ ] **Step 3: Generate all 35 bespoke illustrations via `generate_image` and compress to WebP via Python Pillow**
  - Lock a consistent warm editorial tabletop art direction prompt prefix across every call: *"Warm mid-century modern board-game box editorial gouache illustration on textured oatmeal cream paper, rich tactile ink and matte pigment palette (forest green, terracotta, warm ochre brass, walnut wood, soft ivory), cozy sunlit tabletop composition, clean crisp silhouette, strictly no text, no letters, no numbers, no watermark."*
  - Generate in parallel batches:
    - 21 game covers (`16:9`), resized to `640×360` WebP (quality 82, method 6) -> `public/assets/games/<game-id>.webp`
    - 12 animal/character club portraits (`1:1`), resized to `256×256` WebP (quality 82, method 6) -> `public/assets/avatars/avatar-01..12.webp`
    - 2 spot illustrations (`1:1` victory brass laurel cup -> `320×320`, `3:2` cozy tabletop puzzle/magnifier -> `360×240`) -> `public/assets/illustrations/`
  - Visually inspect a sample across covers & avatars to verify style cohesion and zero garbled text.

- [ ] **Step 4: Update `public/favicon.svg` and `src/components/game-art.js`**
  - Redesign `public/favicon.svg` and `getBrandMarkSvg` to the warm forest-green `#1E4D3B` + cream + terracotta + brass tabletop crest.
  - Update `src/components/game-art.js` so `getGameArtSvg`, `getAvatarSvg`, `getEmptyStateSvg`, and `getTrophyIllustrationSvg` render crisp `<img class="..." src="./assets/..." width="..." height="..." decoding="async" loading="...">` with defensive fallback handling.

- [ ] **Step 5: Run tests to verify pass & commit**
  Run: `npx vitest run tests/assets.test.js`
  Expected: PASS (all 35 WebPs valid & within budget).
  Commit:
  ```bash
  git add public/assets/ public/favicon.svg src/components/game-art.js tests/assets.test.js
  git commit -m "feat: add 35 custom Warm Tabletop Club WebP illustrations, character avatars, and brand crest"
  ```

---

### Task 7: Warm Tabletop Club Design System & Physical Arena Stylesheets

**Files:**
- Modify: `index.html`, `src/styles/tokens.css`, `src/styles/reset.css`, `src/styles/layout.css`, `src/styles/components.css`, `src/styles/pages.css`, `src/styles/games.css`, `src/styles/responsive.css`, `docs/DESIGN-SYSTEM.md`

**Interfaces:**
- Consumes: CSS token names referenced across pages/games (maintain compatibility aliases if any legacy variable like `--brand-navy` or `--accent-teal` is referenced inline, mapping them cleanly to the Warm Tabletop Club tokens so nothing renders unstyled).
- Produces: Complete Warm Tabletop Club CSS design system (`#F6F1E7` oatmeal paper, `#FFFDF9` ivory, `#1F2421` charcoal espresso, `#1E4D3B` forest felt green, warm category pigments, `Fraunces` + `DM Sans` fonts, stretched-link game card styles, warm maple/walnut Chess, editorial Sudoku, deep forest-felt UNO, warm ivory Ludo).

- [ ] **Step 1: Update `index.html` typography and metadata**
  Load Google Fonts `Fraunces` (opsz 9..144, wght 600;700) and `DM Sans` (wght 500;600;700), set `<meta name="theme-color" content="#F6F1E7" />`, and update title/description to Warm Tabletop Club tone.

- [ ] **Step 2: Rewrite `src/styles/tokens.css` and refine `reset.css`, `layout.css`, `components.css`, `pages.css`, `responsive.css`**
  - Define exact Warm Tabletop Club palette tokens from Spec Section 5.1 (plus safe aliases `--brand-navy: var(--brand-primary)`, `--accent-purple: var(--accent-logic)`, `--accent-teal: var(--accent-multi)`, `--accent-yellow: var(--accent-gold)`, `--accent-pink: var(--accent-card)` so any residual inline style stays cohesive).
  - Add `[data-contrast="high"]` warm high-contrast token overrides.
  - Style stretched-link clickable `.game-card` with subtle cover hover zoom, corner mode pill `.game-card__mode-pill`, category pigment dot `.category-dot`, independent `z-index: 2` rules button, and clean mobile cards at `320px–767px` with zero overflow.
  - Style the Home Club Lounge header, quick category chips, Jump Back In shelf, and warm Club Membership card.

- [ ] **Step 3: Upgrade `src/styles/games.css` for tactile physical game boards**
  - **Chess:** Maple `#F0DEC0` & Walnut `#AE7D55` squares, brass `#E4B23C` selected square, warm amber last-move tint, crimson check ring, warm walnut board frame.
  - **Sudoku:** Warm ivory `#FFFDF9` grid on oatmeal backdrop, deep charcoal givens vs `#1E4D3B` player digits, `#E3EFE9` sage same-digit tint, `#EDE5D6` warm peer tint, terracotta error tint.
  - **UNO / UNO 2v2:** Deep clubhouse forest felt `#1E4D3B` table with subtle stitched inner rail `#2A654E`, rich tabletop card pigments (`#B83A4B` red, `#2C4B7C` blue, `#247A59` green, `#E4B23C` yellow).
  - **Ludo:** Warm ivory `#FFFDF9` board with harmonious club yards (`#1E4D3B` Forest, `#B85233` Terracotta, `#E4B23C` Ochre, `#394E7A` Indigo).
  - **Tic-Tac-Toe / Connect Four / Memory / Spot the Difference / Visual Search:** Warm tabletop tiles, winning-line highlight classes, and responsive sizing.

- [ ] **Step 4: Sync `docs/DESIGN-SYSTEM.md` & verify production build**
  Update `docs/DESIGN-SYSTEM.md` to reflect the Warm Tabletop Club system.
  Run: `npm run build`
  Expected: Build succeeds with zero CSS syntax errors.
  Commit:
  ```bash
  git add index.html src/styles/ docs/DESIGN-SYSTEM.md
  git commit -m "style: implement Warm Tabletop Club design tokens, Fraunces/DM Sans typography, and physical game boards"
  ```

---

### Task 8: Page & Navigation UX Overhaul (Club Lounge Home, Clickable Cards, Library, Brain Hub, Leaderboard, Profile)

**Files:**
- Modify: `src/components/navbar.js`, `src/components/bottom-navigation.js`, `src/components/game-card.js`, `src/pages/home.js`, `src/pages/games.js`, `src/pages/brain-training.js`, `src/pages/leaderboard.js`, `src/pages/profile.js`, `src/pages/static-pages.js`
- Create: `tests/ui-pages.test.js`

**Interfaces:**
- Consumes: `getActiveStreak`, `getCurrentWeekStreakDays`, `computeDomainReadiness`, `computeGuestLeaderboardXp` (Task 1); `getDailyMiniPuzzle` (Task 1); `getGameArtSvg`, `getAvatarSvg` (Task 6).
- Produces: Decluttered, fully clickable UI across all hub pages with zero duplicate nav items, Surprise Me random launcher, honest metrics, and accessible tablists.

- [ ] **Step 1: Write failing DOM integration tests in `tests/ui-pages.test.js`**
  ```js
  import { describe, it, expect, beforeEach } from 'vitest';
  import { renderNavbar } from '../src/components/navbar.js';
  import { renderGameCard } from '../src/components/game-card.js';
  import { renderHomePage } from '../src/pages/home.js';
  import { renderGamesPage } from '../src/pages/games.js';
  import { renderBrainTrainingPage } from '../src/pages/brain-training.js';
  import { renderLeaderboardPage } from '../src/pages/leaderboard.js';
  import { GAMES_CATALOG } from '../src/utils/constants.js';

  describe('UI pages & navigation UX', () => {
    beforeEach(() => {
      localStorage.clear();
      document.body.innerHTML = '<div id="app"></div><div id="modal-root"></div><div id="toast-root"></div>';
    });

    it('renders 5 non-duplicate desktop nav links (no Profile duplicate) and Arena label', () => {
      const html = renderNavbar({ activeRoute: '/', profile: { username: 'Player-1', level: 1, avatarId: 'avatar-01' } });
      const wrap = document.createElement('div');
      wrap.innerHTML = html;
      const navLinks = [...wrap.querySelectorAll('.primary-nav__link')];
      expect(navLinks).toHaveLength(5);
      expect(navLinks.some((a) => a.getAttribute('href') === '#/profile')).toBe(false);
      expect(navLinks.some((a) => a.textContent.trim() === 'Arena')).toBe(true);
    });

    it('renders stretched-link clickable game cards with independent rules button', () => {
      const wrap = document.createElement('div');
      wrap.innerHTML = renderGameCard(GAMES_CATALOG[0]);
      expect(wrap.querySelector('.game-card__link')).not.toBeNull();
      expect(wrap.querySelector('[data-open-rules="chess"]')).not.toBeNull();
    });

    it('renders Home Club Lounge without room-code form and with Surprise Me button', () => {
      const view = renderHomePage();
      const wrap = document.createElement('div');
      wrap.innerHTML = view.html;
      expect(wrap.querySelector('#home-quick-join-form')).toBeNull();
      expect(wrap.querySelector('#home-surprise-btn')).not.toBeNull();
    });

    it('renders Games Library with Surprise Me button', () => {
      const view = renderGamesPage();
      const wrap = document.createElement('div');
      wrap.innerHTML = view.html;
      expect(wrap.querySelector('#library-surprise-btn')).not.toBeNull();
    });

    it('shows honest 0% readiness on Brain Training Hub for a fresh user', () => {
      const view = renderBrainTrainingPage();
      expect(view.html).toContain('0%');
    });

    it('uses proper role="tab" and aria-selected on Leaderboard timeframe tabs', () => {
      const view = renderLeaderboardPage();
      const wrap = document.createElement('div');
      wrap.innerHTML = view.html;
      const tabs = [...wrap.querySelectorAll('[role="tab"]')];
      expect(tabs).toHaveLength(3);
      expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    });
  });
  ```

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/ui-pages.test.js`
  Expected: FAIL (6 nav links, old card structure, room-code form on Home, 58%–71% readiness, missing `role="tab"`).

- [ ] **Step 3: Implement navigation, cards, and page updates**
  - Update `src/components/navbar.js` & `src/components/bottom-navigation.js`: 5 center desktop links (`Home`, `Games`, `Brain Training`, `Arena`, `Leaderboard`), right-hand illustrated Player Pill -> `#/profile`, Settings icon -> `#/settings`; mobile bottom nav uses `Arena`.
  - Update `src/components/game-card.js`: stretched-link `.game-card__link` on title, 16:9 illustrated cover with single corner mode pill, category color dot + difficulty, concise description, footer with `+XP`, subtle `Play` cue, and independent `Rules (?)` button.
  - Rewrite `src/pages/home.js`: compact Warm Tabletop Club editorial welcome + `Browse All 21 Games` + `Surprise Me` (`#home-surprise-btn`) + category quick-chips + rotating `getDailyMiniPuzzle()` card; immediate *Jump Back In* (when history exists) + *Club Favorites* (`Chess`, `Sudoku`, `UNO 2v2`, `Ludo`); curated *Quick Brain Drills* & *Tabletop & Versus* shelves; compact *Club Card* with real-week `getCurrentWeekStreakDays()` strip and `getActiveStreak()` count.
  - Update `src/pages/games.js`: add `#library-surprise-btn`, category color dots on pills, clean toolbar & empty state.
  - Update `src/pages/brain-training.js`: use `computeDomainReadiness`, `getActiveStreak`, `getCurrentWeekStreakDays`, and clear Daily Challenge completion badge.
  - Update `src/pages/leaderboard.js`: use `computeGuestLeaderboardXp` for Daily/Weekly/Global + per-game, proper `role="tab"` + `aria-selected`, warm podium cards.
  - Update `src/pages/profile.js` & `src/pages/static-pages.js`: warm character avatar picker, unified streak & updated transparent local-play copy.

- [ ] **Step 4: Run tests to verify pass & commit**
  Run: `npx vitest run tests/ui-pages.test.js`
  Expected: PASS.
  Commit:
  ```bash
  git add src/components/navbar.js src/components/bottom-navigation.js src/components/game-card.js src/pages/home.js src/pages/games.js src/pages/brain-training.js src/pages/leaderboard.js src/pages/profile.js src/pages/static-pages.js tests/ui-pages.test.js
  git commit -m "feat: overhaul navigation, clickable game cards, Club Lounge Home, and honest Brain/Leaderboard pages"
  ```

---

### Task 9: Full Automated QA Suite, Production Build & Live Desktop/Mobile Browser Verification

**Files:**
- Verify entire repository (no unintended untracked files, clean build, live QA verification).

**Interfaces:**
- Consumes: All 8 preceding tasks.
- Produces: Verified green `npm test`, verified green `npm run build`, live desktop (`1280×800`) + mobile (`390×844`) browser QA report confirming zero console errors, zero broken images, zero horizontal overflow, and visually appealing Warm Tabletop Club UI.

- [ ] **Step 1: Run the complete automated test suite & production build**
  Run: `npm test && npm run build`
  Expected: Every test file passes (0 failures) and `vite build` succeeds cleanly with all 35 WebP assets present in `dist/assets/`.

- [ ] **Step 2: Launch Vite preview server as a daemon & run live browser QA sweep**
  Start `npm run preview -- --port 4173 --host 127.0.0.1` (`IsDaemon: true`), then delegate to the `browser` subagent to inspect desktop (`1280×800`) and mobile (`390×844`) across:
  - Home (`#/`), Games Library (`#/games`), Brain Training (`#/brain-training`), Tabletop Arena (`#/multiplayer` & `/create`), Leaderboard (`#/leaderboard`), Profile (`#/profile`), Settings (`#/settings`)
  - Playable checks on `Chess`, `Sudoku`, `UNO 2v2`, `Ludo`, `Math Challenge`, `Quiz Battle`, and `Spot the Difference`
  Verify: zero console/page errors, `naturalWidth > 0` on every `<img>`, zero horizontal overflow (`scrollWidth <= innerWidth`), visual warmth & polish of artwork and boards.

- [ ] **Step 3: Fix any visual or functional issues caught during live browser QA**
  Apply any polish fixes discovered in Step 2, re-run `npm test && npm run build`, re-verify in browser, and commit cleanly.
