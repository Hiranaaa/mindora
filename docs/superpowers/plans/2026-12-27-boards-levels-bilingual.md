# MINDORA v3 Boards, Levels, Bilingual & Feedback Implementation Plan

> **For agentic workers:** Executing inline via `superpowers:executing-plans` with strict TDD and visual QA verification.

**Goal:** Deliver tactile 3D game boards & UNO cards, a persistent Level 1–10 progression ladder (with free Easy/level switching) across all 21 games, full `EN` | `ID` bilingual UI and quiz/word/typing content, and immediate Sudoku right/wrong + Row/Col/Box completion reactions.

**Architecture:** Introduce two clean foundational services (`src/services/i18n.js` and `src/services/levels.js`) backed by `src/services/storage.js`, wire a global `EN | ID` switcher into the shell and pages, upgrade `src/styles/games.css` and all 21 game modules to consume active level specs & localized copy, and upgrade Sudoku with immediate visual/textual cell & unit completion reactions.

**Tech Stack:** Vanilla ES Modules, Vite 6, CSS custom properties + compositor-friendly keyframes (Modern Web Guidance), Vitest + jsdom, Playwright E2E visual verification.

**Spec:** `docs/superpowers/specs/2026-12-27-boards-levels-bilingual-design.md`

## Global Constraints
- Zero new runtime npm dependencies; keep bundle lightweight and offline-safe for single-file preview.
- Preserve all 46 existing Vitest tests with 0 regressions.
- Respect `prefers-reduced-motion` and `[data-reduced-motion="true"]` for all new shakes, flips, and completion waves (static high-contrast colors remain visible when reduced motion is active).
- Maintain ≥4.5:1 contrast across both Playground Pop (Light) and Midnight Console (Dark) modes, and 0 horizontal overflow down to 390px mobile.

## Review Focus
- Selecting a lower level (e.g. Level 1 Easy) after unlocking Level 5 must NOT overwrite `unlockedLevel = 5`.
- Switching language (`EN` ↔ `ID`) mid-game in Play Shell must persist to `localStorage` and re-render localized UI cleanly without crashing active timers.
- Typing a wrong digit in a currently selected Sudoku cell must visibly display crimson error feedback (never masked by yellow `.is-selected`).
- Completing a Row, Column, or 3×3 Box in Sudoku must only trigger when all 9 cells in that unit match the true solution (never on wrong digits).
- UNO SVG action cards (`Skip`, `Rev`, `+2`, `Wild`, `+4`) must remain legible and clickable on 390px mobile screens without horizontal overflow.

---

### Task 1: Storage, i18n (`EN` | `ID`), and Level 1–10 Services (TDD)
- [ ] Write failing unit tests in `tests/levels-i18n.test.js` covering `language` persistence, `t()` fallback & interpolation, `getGameLevelState`, `setGameLevel`, `advanceGameLevelOnWin` (cap 10, preserves `unlockedLevel` when replaying Lv.1), and `getLevelSpec`.
- [ ] Extend `src/services/storage.js` with `language` setting + `GAME_LEVELS` storage key & reset support.
- [ ] Create `src/services/i18n.js` and `src/services/levels.js`.
- [ ] Verify `tests/levels-i18n.test.js` passes and commit.

### Task 2: Global `EN | ID` Switcher & Bilingual Shell Pages
- [ ] Wire `EN | ID` toggle into `src/components/navbar.js`, `src/pages/play-shell.js`, `src/pages/settings.js`, and `src/main.js` (`[data-toggle-lang]`).
- [ ] Localize `src/components/game-card.js`, `src/components/bottom-navigation.js`, `src/components/modal.js`, `src/pages/home.js`, `src/pages/games.js`, `src/pages/brain-training.js`, `src/pages/multiplayer.js`, `src/pages/leaderboard.js`, `src/pages/profile.js`, `src/pages/static-pages.js`.
- [ ] Verify existing + updated `tests/ui-pages.test.js` pass and commit.

### Task 3: Tactile 3D Board & Card Visual Upgrade + Level Scaling (UNO, Chess, Checkers, Connect Four, Ludo, TTT, Memory)
- [ ] Upgrade `src/styles/games.css` with tactile 3D UNO felt table, glossy vector-symbol UNO cards, curved hand fan, sculpted Chess/Checkers/Connect Four/Ludo/TTT boards, true 3D Memory flip cards, and level-picker pill styling.
- [ ] Upgrade `src/games/uno/uno.js` with SVG Skip/Reverse/+2/Wild/+4 art, Level 1–10 AI smartness, level picker bar, `"Next Level →"` victory button, and `EN`/`ID` status strings.
- [ ] Upgrade `src/games/chess/chess-engine.js`, `chess.js`, `src/games/memory/board-classics.js`, `src/games/ludo/ludo.js`, and `src/games/memory/memory.js` with Level 1–10 AI/grid scaling, level picker bar, `"Next Level →"`, and bilingual labels.
- [ ] Verify all board tests pass and commit.

### Task 4: Sudoku Immediate Cell Reaction, Unit Completion Celebration & Level 1–10 Scaling (TDD)
- [ ] Write failing TDD tests in `tests/sudoku-chess.test.js` verifying: (1) placing correct digit sets `is-just-correct` + feedback banner, (2) placing wrong digit sets `is-just-wrong` + visible `.is-error` + wrong banner, (3) completing a full 9-cell row triggers `is-unit-complete` on all 9 cells in that row.
- [ ] Implement immediate cell feedback, Row/Column/Box completion detection & emerald wave animation, Level 1–10 clue scaling (44 → 22 clues) + Easy/Tier switcher + `"Next Level →"` + `EN`/`ID` labels in `src/games/sudoku/sudoku.js`, `sudoku-engine.js`, and `src/styles/games.css`.
- [ ] Verify all Sudoku tests pass and commit.

### Task 5: Bilingual Quizzes, Word Scramble, Brain Drills, Math & Typing Race + Level 1–10 Scaling
- [ ] Add complete Indonesian (`ID`) + English (`EN`) question/word/passage banks and Level 1–10 difficulty scaling to `src/games/quiz/quiz.js`, `src/games/memory/brain-drills-engine.js`, `src/games/memory/brain-drills.js`, `src/games/math/math.js`, and `src/games/typing/typing.js`.
- [ ] Expand `tests/brain-drills-quiz.test.js` to verify bilingual banks (`EN` & `ID`) and level scaling across drills & Quiz Battle.
- [ ] Verify all unit tests pass and commit.

### Task 6: Full QA/QC Regression, Visual Screenshot Audit, Live Preview Sync & Delivery
- [ ] Run full `npm test && npm run build`.
- [ ] Run Playwright E2E QA across all 21 games + `EN`/`ID` toggle + Sudoku feedback + Level progression + visual inspection of UNO, Chess, Connect Four, Ludo, Sudoku, Quiz (ID), and Mobile `390×844` screenshots.
- [ ] Rebuild & publish `mindora_live_preview.html` and `mindora_interactive_preview.html` via `write_to_file`, confirm zero defects.
