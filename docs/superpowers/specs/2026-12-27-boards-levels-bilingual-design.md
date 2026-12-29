# MINDORA v3 Gameplay Upgrade Design Spec
**Scope:** Tactile 3D Game Boards & UNO Card Overhaul, Progressive Level 1–10 Ladder (with Free Level/Tier Selection), Full Bilingual Support (`EN` / `ID`), and Sudoku Immediate Cell & Unit Completion Feedback.

## 1. User Goals & Motivation
1. **Higher Visual Craft Inside Games**: Game boards and cards (especially UNO/UNO 2v2, Chess, Checkers, Connect Four, Ludo, Tic Tac Toe, Memory) should match the studio quality of the home cards — glossy layered cards with real UNO vector symbols, rich felt/wooden board bezels, 3D specular tokens/discs, and responsive hover/drop/flip feel.
2. **Progressive Challenge with Freedom**: Every game starts approachable at **Level 1 (Easy / Mudah)** and automatically unlocks the next level (**Lv.1 → Lv.10 Master**) on victory with genuinely harder AI, tighter timers, or deeper puzzles — while letting players freely switch back to Level 1 (Easy) or any unlocked level/tier anytime.
3. **Full Bilingual (`EN` | `ID`) Experience**: One-click language toggle in Navbar, Play Shell, and Settings translating all trivia quizzes, word scrambles, Stroop colors, logic/spatial prompts, typing passages, and core UI labels/rules into natural English or Bahasa Indonesia.
4. **Immediate Sudoku Right/Wrong & Row/Col/Box Feedback**: Placing a digit into a Sudoku cell must immediately react visually (emerald pop + status cue on right; crimson shake + persistent visible error override even while selected on wrong) and celebrate completing any full 9-cell Row, Column, or 3×3 Box.

## 2. Core Systems Architecture
### A. Storage & Persistence (`src/services/storage.js`)
- Extend `DEFAULT_SETTINGS` with `language: 'en'` (`'en' | 'id'`), syncing `<html lang="en|id">` on boot and toggle.
- Add `STORAGE_KEYS.GAME_LEVELS = 'mindora_game_levels'` mapping `{ [gameId]: { unlockedLevel: 1..10, currentLevel: 1..10, winsAtLevel: {} } }`. Resetting local progress clears game levels cleanly.

### B. Full Bilingual i18n (`src/services/i18n.js`)
- Lightweight zero-dependency `t(key, params)` + `getLanguage()` + `toggleLanguage()` + `setLanguage(lang)` + localized game metadata helpers (`getLocalizedGameTitle/Desc/Rules/Category/Mode`).
- Supports `en` and `id` across all shell navigation, pages, buttons, level badges, modals, feedback messages, and game HUDs.

### C. Progressive Level 1–10 Service (`src/services/levels.js`)
- Tiers:
  - **Lv.1–2**: `easy` (Easy / Mudah) — forgiving AI, relaxed timers, generous clues.
  - **Lv.3–5**: `medium` (Medium / Menengah) — balanced tactical AI, standard timers.
  - **Lv.6–8**: `hard` (Hard / Sulit) — sharp minimax/heuristics, brisk pace, tighter grids.
  - **Lv.9–10**: `master` (Master) — maximum AI strength, expert puzzles, 2.0× XP bonus.
- Functions: `getGameLevelState(gameId)`, `setGameLevel(gameId, level)`, `advanceGameLevelOnWin(gameId, level)`, `getLevelSpec(level)`, `renderLevelBar(gameId, { activeLevel, unlockedLevel, onSelectId })`.
- Players can always select any level `1..unlockedLevel` OR quick-pick **Easy (Lv.1)** anytime; winning `currentLevel` unlocks `Math.min(10, currentLevel + 1)` and shows a prominent **"Next Level (Lv.N) →"** CTA on the victory screen.

### D. Tactile Board & Card Visual Overhaul (`src/styles/games.css` + game modules)
- **UNO / UNO 2v2**: Deep emerald-teal casino felt mat (Light) / obsidian velvet mat (Dark) with radial spotlight, animated center direction ring (`↻`/`↺`), 3D stacked draw deck thickness, angled active-aura discard pile, glossy sculpted UNO cards with diagonal white oval + crisp custom SVG symbols (**Skip `⊘`**, **Reverse `⇄`**, **`+2` twin cards**, **4-quadrant Wild**, **Wild `+4` 4-card fan**), curved tactile fan hand with playable glow lift.
- **Chess / Checkers / Connect Four / Ludo / Tic Tac Toe / Memory**: Tactile multi-layered frames, `filter: drop-shadow` pieces, 3D beveled Connect Four rack & glossy discs with drop bounce, crown-engraved Checkers kings, 3D dome Ludo tokens & sculpted die, true 3D `rotateY(180deg)` Memory card flips. All motion respects `prefers-reduced-motion` and `[data-reduced-motion="true"]` per Modern Web Guidance.

### E. Sudoku Cell & Unit Completion Reaction (`src/games/sudoku/sudoku.js`)
- Track `lastAction: { row, col, outcome: 'correct' | 'wrong', completedUnits: Set<'r,c'> }` on each digit placement.
- **Correct**: Emerald pop animation (`is-just-correct`) + verified tint (`is-verified-user`) + live banner (`✓ Correct!` / `✓ Benar!`).
- **Wrong**: Horizontal shake (`is-just-wrong`) + `.sudoku-cell.is-error.is-selected` explicitly keeps crimson red background & danger border so errors are never hidden by selection yellow + live banner (`✕ Wrong digit · Mistakes X/3` / `✕ Angka salah · Kesalahan X/3`).
- **Completed Row / Column / 3×3 Box**: Detect when all 9 cells in the placed digit's row, column, or 3×3 box match `state.solution` -> animate all cells in completed unit(s) with synchronized emerald wave (`is-unit-complete`) + toast cue (`Row Complete!` / `Baris Lengkap!`, etc.).

## 3. Verification Strategy
- New Vitest suites (`tests/levels-i18n.test.js` + expanded `tests/sudoku-chess.test.js`, `tests/brain-drills-quiz.test.js`) verifying Level 1–10 unlock/clamp/free-select, `EN`/`ID` switching & persistence, bilingual question banks, and Sudoku correct/wrong/row-complete reactions.
- Full Playwright E2E visual + functional audit across all 21 games in both `EN` & `ID`, Light & Dark, Desktop & 390px Mobile, plus updated `mindora_live_preview.html`.
