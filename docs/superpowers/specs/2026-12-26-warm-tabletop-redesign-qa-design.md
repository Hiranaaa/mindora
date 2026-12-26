# MINDORA — Warm Tabletop Club Redesign, Custom Artwork & QA Hardening

**Date:** 2026-12-26  
**Scope:** Project (Full visual & UX redesign, custom illustrated artwork & avatars, comprehensive gameplay/system QA bug fixes, and automated test suite)  
**Target Repo:** `/home/antigravity/Hiranaaa/mindora`

---

## 1. Intent & Why

MINDORA already has 21 playable browser games and a clean zero-account Vanilla JS + Vite architecture, but users perceive the current interface as visually flat, generic, and "too AI-generated," while gameplay testing reveals real functional and usability bugs.

Specifically:
1. **Visual sterility ("terlalu AI"):** Cool blue-gray SaaS surfaces (`#F7F8FC`), generic purple/navy accents, repetitive uppercase section eyebrows, a SaaS-style 3-word marketing hero (`Play. Train. Compete.`), and 21 uniform geometric-primitive SVG thumbnails + abstract geometric avatars make the platform feel automated rather than lovingly crafted for players.
2. **Usability friction:** Cards are crowded with badges yet titles/bodies aren't clickable; the desktop header duplicates Profile links; the Home page delays getting into games behind SaaS marketing sections and a misleading "Join a Table by Code" widget for local AI bots; and in-game arenas look like clinical forms rather than inviting physical boards.
3. **Gameplay & system defects:** Unchecked Sudoku puzzle uniqueness causes unfair false-mistake losses; Tic-Tac-Toe allows double-moves during bot delay; Checkers softlocks when White is blocked; Shape Rotation has an incorrect answer key; keyboard shortcuts shown in UI are unimplemented; streaks never reset on missed days; leaderboard timeframes ignore the player's own period XP; and custom room settings are ignored when games launch.

**Goal:** Redesign MINDORA into a warm, tactile, human-crafted **Warm Tabletop Club** with bespoke editorial illustrations and expressive character avatars, effortless 1-click gameplay discovery, honest local-play framing, and rock-solid QA-verified game mechanics backed by automated tests.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
1. **Warm Tabletop Club Visual System:** Replace cool SaaS styling with warm paper/ivory surfaces, deep charcoal ink, clubhouse forest felt green, terracotta, warm ochre, and editorial serif + clean humanist sans typography (`Fraunces` + `DM Sans`).
2. **Custom Illustrated Artwork & Character Avatars:** Replace all 21 geometric placeholder game covers, all 12 abstract avatars, and key spot illustrations (victory & empty/404) with cohesive, warm, hand-crafted editorial tabletop artwork (compressed WebP assets with graceful fallback).
3. **Effortless Game-First UX:** Make Home an immediate game lounge (compact warm intro + rotating daily quick puzzle + *Continue Playing / Club Favorites* above the fold), make entire game cards clickable, streamline card metadata, remove duplicate navigation links, add a "Surprise Me" random game picker, and frame local bot play / Pass & Play honestly without confusing online-room promises.
4. **Physical-Feeling Game Arenas:** Upgrade visual warmth and tactile clarity on flagship boards (walnut/maple Chess board with Staunton-inspired pieces + promotion picker, warm editorial Sudoku grid, deep felt UNO table, crisp harmonious Ludo board) and accessible shape+color visual drills.
5. **QA Hardening & Automated Testing:** Fix all 11 identified gameplay/system bugs and add a fast automated test suite (`npm test`) plus desktop & mobile browser QA verification.

### Non-Goals
- Implementing real-time cross-device online multiplayer (Supabase Realtime / WebSocket backend). Local storage guest-first persistence remains the architecture.
- Migrating frameworks (staying on Vite 6 + Vanilla ES6 Modules + modular CSS).
- Removing any of the 21 games or removing/breaking existing hash routes (`#/...`).
- Adding user accounts, login walls, ads, or third-party analytics.

### Anti-Goals (Failure Conditions)
- Output still looking like an AI SaaS template (cool purple-blue gradients, glassmorphism blur blobs, uppercase eyebrow spam, emoji headings, clipped or text-garbled AI illustrations).
- Sluggish image loading, cumulative layout shift (CLS), or broken relative paths under `vite.config.js` (`base: './'`).
- Regressions in mobile usability (`320px–767px` horizontal overflow, touch targets `<44px`, unreadable contrast `<4.5:1`).
- Shipping with unfixed fairness bugs (multi-solution Sudoku, broken streaks, wrong quiz/logic answers) or unverified routes.

---

## 3. Constraints

1. **Stack & Build:** Vite 6 (`base: './'`), Vanilla ES6 Modules, zero runtime UI frameworks. All static assets must resolve via relative `./assets/...` paths so `vite dev`, `vite preview`, and static hosting work identically.
2. **Route & Catalog Preservation:** All 21 games in `src/utils/constants.js` and all routes in `src/main.js` (`#/`, `#/games`, `#/brain-training`, `#/daily-challenge`, `#/multiplayer`, `#/multiplayer/create`, `#/multiplayer/join`, `#/multiplayer/lobby/:code`, `#/multiplayer/results/:matchId`, `#/leaderboard`, `#/profile`, `#/settings`, `#/about`, `#/help`, `#/privacy`, `#/terms`, `#/play/:slug`, 404 fallback) must continue working with zero dead links.
3. **LocalStorage Backward Compatibility:** Existing `mindora_*` storage keys and `avatar-01`..`avatar-12` identifiers must remain valid so returning users keep their profile, XP, stats, history, and achievements without migration errors.
4. **Accessibility:** WCAG 2.1 AA contrast (`>= 4.5:1` normal text, `>= 3:1` UI/large text), `>= 44px × 44px` interactive touch targets, full keyboard navigation + `:focus-visible` rings, color-blind safe visual cues (color always paired with shapes/labels), and working `reducedMotion` & `highContrastBoards` settings.
5. **Performance Budget:** Generated raster artwork must be resized and compressed to WebP (`640×360` for 16:9 covers targeting `<= 55KB` each; `256×256` for 1:1 avatars targeting `<= 25KB` each), declare explicit `width`/`height` attributes, and use `loading="lazy"` below the fold (eager for above-the-fold hero/top cards) so CLS remains zero.

---

## 4. Approaches Considered

| Approach | Summary | Trade-offs | Outcome |
| :--- | :--- | :--- | :--- |
| **A. Warm Tabletop Club + Custom Illustrations** | Warm editorial tabletop palette (`#F6F1E7` paper, forest felt, terracotta, walnut, brass), `Fraunces` + `DM Sans` typography, custom-illustrated WebP covers for all 21 games + 12 warm character avatars + spot art, game-first UX & full QA/test suite. | Largest scope (asset creation + design system + UX + QA), adds ~1MB total lazy-loaded WebP assets across the catalog, but achieves the strongest human-crafted visual appeal and completely breaks the AI-template look. | **Selected by user** |
| **B. Editorial Clean Refresh (100% Vector)** | Warmer colors, decluttered cards, simplified navigation, and hand-crafted detailed inline SVGs for all 21 games and 12 avatars (zero raster images) + full QA/test suite. | Ultra-light bundle and easy code-only maintenance, but flat vector artwork still has less warmth, texture, and visual richness than bespoke editorial illustrations. | Not selected |
| **C. Cozy Playful Arcade (Mobile-First)** | Bright, cheerful casual playground with mood-based grouping, chunky thumb-first controls, and playful storybook mascot art + full QA/test suite. | Very friendly for casual mobile players, but makes strategy classics like Chess and Sudoku feel overly toy-like. | Not selected |

---

## 5. Visual Identity & Custom Artwork Specification

### 5.1 Warm Tabletop Club Design Tokens (`src/styles/tokens.css`)

- **Surfaces (~78% — warm tactile paper & linen):**
  - `--bg-canvas: #F6F1E7` (warm oatmeal paper)
  - `--bg-surface: #FFFDF9` (soft ivory card stock)
  - `--bg-subtle: #EDE5D6` (warm linen tint)
  - `--bg-inset: #E4DAC7` (recessed tray / muted fill)
  - `--border-crisp: #DCD1BD` (warm stone border)
  - `--border-hover: #B6A68C` (toasted walnut hover border)
- **Ink & Brand Anchor (~17%):**
  - `--ink-primary: #1F2421` (deep charcoal espresso; ~15:1 on ivory)
  - `--ink-secondary: #525850` (warm slate olive; ~6.9:1 on ivory)
  - `--ink-muted: #6A6F66` (muted moss; ~4.9:1 on ivory)
  - `--brand-primary: #1E4D3B` (clubhouse forest felt green; ~9.6:1 with `#FFFDF9`)
  - `--brand-primary-hover: #163B2D`
  - `--brand-primary-lip: #0F2A20` (tactile `3px` button press lip)
  - `--brand-primary-soft: #E3EFE9`
- **Category & Highlight Pigments (~5%, AA-verified pairings):**
  - Board Classics (Terracotta): `--accent-board: #B85233`, soft `#F9EAE4`, text `#8C381E`
  - Card Games (Crimson Berry): `--accent-card: #B83A4B`, soft `#FCEBEE`, text `#8E2534`
  - Logic & Puzzle (Indigo Ink): `--accent-logic: #394E7A`, soft `#E8EEF7`, text `#273A61`
  - Brain Training (Warm Ochre): `--accent-brain: #B87B14`, soft `#FBF2DF`, text `#7A4E06`
  - Arena & Versus (Pine Teal): `--accent-multi: #1D7268`, soft `#E3F3F0`, text `#13544D`
  - Streak / Highlight Brass: `--accent-gold: #E4B23C`, lip `#B3841D`, soft `#FCF4DC` (always paired with `#1F2421` ink, never white text)
- **Semantic Status:**
  - Success `#1B6E4F` / `#E4F4EC`, Warning `#8F560C` / `#FCF3DC`, Danger `#B8333E` (lip `#87212A`) / `#FBEAEC`.
- **High-Contrast Mode (`[data-contrast="high"]`):**
  - Deepens borders to `#7A6D5A`, raises secondary ink contrast to `#373C36`, and strengthens Chess/Sudoku/Ludo grid borders while maintaining the warm palette.

### 5.2 Typography (`index.html`, `src/styles/reset.css`)
- **Display & Card Titles:** `'Fraunces', Georgia, serif` (weights `600`, `700`, optical sizing) — warm, distinctive editorial personality that avoids sterile SaaS sameness.
- **UI Controls, Body & Numerals:** `'DM Sans', system-ui, -apple-system, sans-serif` (weights `500`, `600`, `700`) with `font-variant-numeric: tabular-nums` enforced on all clocks, scores, XP counters, ranks, and codes.
- **Copy Discipline (Builder Call):** Keep UI language in crisp, natural, friendly English (consistent with existing 21-game catalog, trivia/word banks, and docs) unless the user requests Indonesian localization. Remove robotic ALL-CAPS eyebrow labels on every sub-panel; use warm, plain-spoken headings and concise copy.

### 5.3 Custom Illustrated Artwork (`public/assets/` & `src/components/game-art.js`)
Unified art direction across every generated image: **warm mid-century / modern indie board-game gouache & risograph editorial illustration**, soft tactile paper grain, rich warm lighting, crisp silhouettes, **strictly zero embedded text/letters** inside generated artwork so there are never AI-garbled glyphs or typography clashes.

1. **21 Custom Game Covers (`public/assets/games/<game-id>.webp`, `640×360`, 16:9):**
   - Every single title in `GAMES_CATALOG` gets a unique, immediately recognizable scene (e.g., wooden chess pieces in warm morning light, wooden Ludo tabletop with dice & colored pawns, fanned colorful tabletop cards for UNO / 2v2 table for UNO 2v2, fountain pen & cream grid for Sudoku, brass stopwatch for Reaction Test, typewriter/racing ribbons for Typing Race, etc.).
2. **12 Expressive Character Avatars (`public/assets/avatars/avatar-01.webp` .. `avatar-12.webp`, `256×256`, 1:1):**
   - Warm illustrated tabletop club animal/character portraits preserving existing IDs (`avatar-01`..`avatar-12`) with charming display names (e.g., *Fox Tactician*, *Owl Scholar*, *Ginger Cat*, *Shiba Sprinter*, *Bear Keeper*, *Rabbit Solver*, *Penguin Ace*, *Red Panda*, *Zen Frog*, *Otter Builder*, *Stag Scout*, *Chill Capybara*).
3. **2 Editorial Spot Illustrations (`public/assets/illustrations/`):**
   - `victory.webp` (warm brass laurel trophy on tabletop, `320×320`)
   - `empty-table.webp` (cozy tabletop magnifying glass & puzzle pieces, `360×240`)
4. **Brand Mark (`public/favicon.svg` & `getBrandMarkSvg`):**
   - Refined geometric tabletop crest in forest green (`#1E4D3B`), cream (`#FFFDF9`), terracotta (`#B85233`), and warm brass (`#E4B23C`).
5. **Asset Production Pipeline & Graceful Rendering (`public/assets/` & `src/components/game-art.js`):**
   - **Production source (resolved):** All 35 master illustrations (`21 covers + 12 avatars + 2 spot art`) are generated directly during implementation using Antigravity's built-in `generate_image` tool with a locked art-direction prompt template (warm tabletop gouache/risograph, zero text), visually reviewed for cohesion, and resized/compressed to WebP via a deterministic Python `Pillow` build helper into `public/assets/`.
   - **Runtime fallback:** Preserve exported function signatures (`getGameArtSvg`, `getAvatarSvg`, `getEmptyStateSvg`, `getTrophyIllustrationSvg`) rendering `<img>` with `width`, `height`, `decoding="async"`, `loading` control, warm background placeholder, and a clean inline SVG `onerror` fallback strictly for defensive resilience (never shipped as an ungenerated placeholder).

---

## 6. Information Architecture, UX & Page Redesign

### 6.1 Navigation (`src/components/navbar.js`, `src/components/bottom-navigation.js`)
- **Desktop Top Bar (`>= 1024px`):**
  - Left: Brand mark + `MINDORA` (Fraunces bold).
  - Center (5 items, removing the duplicate `Profile` link): `Home` (`#/`), `Games` (`#/games`), `Brain Training` (`#/brain-training`), `Arena` (`#/multiplayer`), `Leaderboard` (`#/leaderboard`).
  - Right: Compact **Player Pill** (character avatar + username + `Lv.X`, linking to `#/profile`) + Settings icon button (`#/settings`).
- **Mobile (`320px–767px`):**
  - Slim top bar (`56px`): Brand mark + `MINDORA`, Leaderboard icon shortcut (`#/leaderboard`), compact Avatar Pill (`#/profile`), Settings icon (`#/settings`).
  - Bottom nav (5 items, `>= 44×44px`): `Home`, `Games`, `Brain`, `Arena`, `Profile`.

### 6.2 Home Page — Game-First Club Lounge (`src/pages/home.js`)
Replaces the SaaS marketing hero and room-code form on Home with immediate playability:
1. **Editorial Welcome + Interactive Daily Mini-Puzzle (2-col, compact above-the-fold):**
   - Left: Warm Fraunces headline (e.g., *"Pull up a chair. Play something sharp."*), concise 1-sentence subtitle, primary CTA `Browse All 21 Games`, secondary CTA `Surprise Me` (launches a random game), and 5 tactile category quick-filter chips linking to `#/games?category=...`.
   - Right: **Today's Quick Puzzle** card — interactive 3×3 Sudoku teaser whose puzzle seed rotates daily by `getTodayKey()` (instead of one static hardcoded puzzle), with immediate feedback and link to `#/daily-challenge`.
2. **Continue Playing / Club Favorites Shelf (first section immediately below hero):**
   - If the player has local `history`, shows a **Jump Back In** row (up to 4 unique recently played games) alongside **Club Favorites** (`Chess`, `Sudoku`, `UNO 2v2`, `Ludo`). If brand new, leads directly with **Club Favorites**.
3. **Curated Shelves:**
   - **Quick Brain Drills** (`Math Challenge`, `Memory Match`, `Reaction Test`, `Attention Challenge`)
   - **Tabletop & Versus** (`Quiz Battle`, `Typing Race`, `Checkers`, `Connect Four`)
4. **Compact Club Card (Player Progress Strip):**
   - Character avatar, name, level XP progress bar, 7-day streak strip (visually grounded and accurate), total games & win rate, and `Customize Profile` link.
   - Removes the misleading "Join a Table by Code" widget from Home (kept inside `#/multiplayer` with honest local-table framing).

### 6.3 Clean, Fully Clickable Game Cards (`src/components/game-card.js`)
- Entire card is clickable via a clean CSS stretched-link pattern on the title/cover link, while the `Rules (?)` icon button sits cleanly on top (`position: relative; z-index: 2`) without nested interactive elements.
- Streamlined anatomy (zero badge overload):
  1. 16:9 illustrated cover image with a single subtle frosted-paper corner pill for mode (`Solo`, `2-4P`, `2v2`, `vs AI`) and subtle zoom on hover (respecting `reducedMotion`).
  2. Category color dot + category label + difficulty indicator on one crisp metadata line.
  3. Fraunces game title (`H3`) + clean 1–2 line description.
  4. Compact footer: `+XP` pill + subtle `Play` cue + `44×44px` Rules (`?`) button.
- Responsive mobile card layout: Clean full-width vertical or balanced 132px-thumbnail horizontal cards with zero badge clipping or cramped text at `320px–390px`.

### 6.4 Games Library (`src/pages/games.js`)
- Clean toolbar with search input, difficulty & mode dropdowns, scrollable category filter pills with category pigment dots, live count badge, and a **`Surprise Me`** button that launches a random title matching current filters (or the full catalog).

### 6.5 Tabletop Arena & Pass-and-Play Scope (`src/pages/multiplayer.js`)
- Preserves all routes (`#/multiplayer`, `/create`, `/join`, `/lobby/:code`, `/results/:matchId`), reframing copy honestly as **Tabletop Arena (Local vs Smart AI & Pass-and-Play)** — transparent, zero false online-matchmaking illusions, and removing the artificial 1.8s "Searching for opponents..." stall.
- **Pass-and-Play (Local 2P) Scope (Agent Call):**
  - Open-information 1v1 tabletop games support **both `vs AI` and `Local 2P` (same-device Pass-and-Play)** via an in-game mode toggle: `Chess`, `Checkers`, `Connect Four`, `Tic Tac Toe`, and `Memory Battle` (labeled `vs AI · 2P`).
  - Hidden-hand or 3–4 seat arena titles remain cleanly and honestly **`vs AI`** (`UNO`, `UNO 2v2`, `Ludo`, `Quiz Battle`, `Typing Race`) to avoid awkward hidden-hand pass-the-device friction.
- **Game-Specific Custom Table Configuration & Plumbing (Agent Call):**
  - `Create Table` locks seat counts to each game's real table size (`Chess`: 2, `Memory Battle`: 2, `Typing Race`: 3 lanes, `UNO 2v2` / `Ludo` / `Quiz Battle`: 4) and automatically fills any remaining empty lobby seats with AI bots when starting a match.
  - Controls adapt per game so there are zero dead settings:
    - `Chess`: Opponent mode (`vs AI` / `Local 2P`) + match clock preset (`3 min`, `5 min`, `10 min` per player).
    - `Quiz Battle`: Per-question timer (`10s`, `12s`, `15s`, `20s`).
    - `UNO 2v2`, `Ludo`, `Memory Battle`, `Typing Race`: AI pace / difficulty preset (`Relaxed`, `Standard`, `Snappy`) instead of unused turn timers.
  - `play-shell.js` resolves `roomCode` and passes `roomConfig` (`players`, `turnTimer`, `clockMinutes`, `aiPace`, `opponentMode`) into all 6 Arena games so lobby bot names, avatars, and chosen settings actually drive the match.

### 6.6 Tactile Physical Game Arenas (`src/styles/games.css` & Game Modules)
- **Chess:** Warm maple (`#F0DEC0`) & walnut (`#AE7D55`) squares, brass selection (`#E4B23C`), soft amber last-move tint, crimson check ring, refined high-contrast classic Staunton-inspired SVG pieces, and a Pawn Promotion chooser modal (`Queen`, `Rook`, `Bishop`, `Knight`).
- **Sudoku:** Warm cream paper board, crisp charcoal givens vs forest-green player digits, sage peer highlights, warm terracotta mistake state, tactile number pad.
- **UNO / UNO 2v2:** Deep clubhouse forest felt table (`#1E4D3B`), rich tabletop card pigments with clean diagonal/oval center emblems and high-contrast corner indices.
- **Ludo:** Warm ivory board with harmonious club pigments (Forest, Terracotta, Ochre, Indigo), clear star safe squares, distinct numbered/layered tokens.
- **Brain Drills & Board Classics:** Warm editorial cards, large `Fraunces` / `DM Sans` prompts, and color-blind safe dual-encoded symbols (shape + color).

---

## 7. Software Testing (QA) Bug Fixes & Automated Verification

### 7.1 Mandatory Bug Fixes

| # | Area / File | Defect Found in Audit | Required Fix |
| :-: | :--- | :--- | :--- |
| 1 | **Sudoku** (`src/games/sudoku/sudoku.js`) | Random clue removal does not verify unique solvability; valid player placements can trigger false mistakes. | Implement backtracking solver `countSolutions(board, 2)` during puzzle generation so clues are removed only while the puzzle retains strictly 1 unique solution for Easy (40 clues), Medium (33 clues), and Hard (27 clues). |
| 2 | **Tic-Tac-Toe** (`src/games/memory/board-classics.js`) | Player can click multiple squares during the 300ms bot delay and place 2+ X's before bot moves. | Add explicit `turn` (`'X' | 'O'`) state lock, block clicks when `turn !== 'X'`, and highlight the winning 3-cell line. |
| 3 | **Checkers** (`src/games/memory/board-classics.js`) | Never checks whether White has legal moves at turn start -> permanent softlock when blocked. | Check `getAllMoves(board, turn)` after every turn switch for both White and Black; declare opponent winner immediately when zero legal moves exist. Support multi-jump capture continuation when the capturing piece has another immediate jump. |
| 4 | **Shape Rotation & Question Series** (`src/games/memory/brain-drills.js`) | Q4 answer is geometrically wrong (`ans: 1` instead of `0` / `UP-RIGHT`); Q3 says "faces" instead of "unit cubes"; `[1]–[4]` keycaps shown without keyboard handler; tiny static banks. | Fix Q4 answer & Q3 wording; expand banks (`shape-rotation` >= 8, `number-sequence` >= 10, `iq-logic` >= 10, randomized 6-question draw per session); bind `1–4` `keydown` shortcuts in `mountQuestionSeries` and `mountAttentionChallenge` (with proper cleanup on unmount). |
| 5 | **Word Scramble, Spot Difference & Visual Search** (`src/games/memory/brain-drills.js`) | Static 5-word fixed list; static 3-board color-only Spot Difference (fails color-blindness & repeats identically); trivial black-and-white Unicode Visual Search. | Word Scramble: 25+ word bank sampled randomly (5 per session). Spot Difference: procedural 5-round generator varying **both shape/pattern AND color** on a 3×3 / 4×4 grid (accessible & fresh every play). Visual Search: SVG multi-shape + color tiles with progressive density across 6 rounds. |
| 6 | **Play Shell Timer & Exit Guard** (`src/pages/play-shell.js`) | Topbar timer runs independently of in-game timers, never pauses on Sudoku pause, never stops after match completion, and triggers leave-confirm dialog even after a game is already over. | Pass a `shellControl` object (`{ hideTimer, pauseTimer, resumeTimer, stopTimer, markFinished }`) to every game mounter. Hide topbar timer for games with dedicated clocks/timers (Chess, Sudoku, Math Challenge, Quiz Battle, Typing Race), stop timer + disable exit-confirm once `markFinished()` is called. |
| 7 | **Unified Play Streak & Calendar Continuity** (`src/services/guest.js`, `src/services/storage.js`, `src/pages/home.js`, `src/pages/brain-training.js`) | Two conflicting streaks (`stats.currentStreak` vs `daily.streakDays`) coalesced with `\|\|` cause sudden drops; streaks never reset after missed days; 7-day strip always lights left-to-right from Monday regardless of real dates. | **Agent Call — One Unified Play Streak:** Track calendar play dates in `mindora_stats.playedDates[]` (backward-compatible default `[]`). Any completed game updates `currentStreak` using a pure `daysBetween(lastDate, today)` helper (`0` days = keep, `1` day = increment, `>= 2` days = reset to `1`, preserving `bestStreak`). Display `0` active streak if `lastPlayedDate` is older than yesterday, and render the 7-day calendar strip against actual Mon–Sun dates of the current week. `mindora_daily.completedToday` strictly tracks today's Daily Challenge (`isDaily === true`) for the bonus XP badge (not conflated with every Brain drill). |
| 8 | **Brain Readiness Metrics** (`src/pages/brain-training.js`) | Starts at hardcoded 58%–71% with 0 plays and increases +4% even on losses. | Compute readiness purely from recorded `perGameStats` (wins, plays, accuracy): `0%` ("Not trained yet") when `plays === 0`, scaling honestly by win/accuracy performance and practice consistency up to `100%`. |
| 9 | **Leaderboard Timeframes & ARIA** (`src/pages/leaderboard.js`) | Switching Global/Weekly/Daily updates bot XP but freezes user XP at total global XP; tabs use `aria-pressed` inside `role="tablist"`. | Derive guest XP for `daily` (matches logged today) and `weekly` (last 7 days) from `mindora_history`, filtered by `gameId` when selected; update tab controls to proper `role="tab"` + `aria-selected`. |
| 10 | **Quiz Battle Rounds & Room Config Plumbing** (`src/games/quiz/quiz.js`, `src/pages/multiplayer.js`, `src/pages/play-shell.js`) | Quiz description promises 10 rounds while code slices 8; custom room settings and lobby bot seats are ignored by games. | Expand `QUIZ_BANK` to 20 curated questions and play 10 rounds per match. Resolve `roomCode` in `play-shell.js` and pass `roomConfig` (`players`, `turnTimer`, `clockMinutes`, `aiPace`, `opponentMode`) into all 6 Arena games (`UNO 2v2`, `Ludo`, `Quiz Battle`, `Chess`, `Memory Battle`, `Typing Race`) per Section 6.5. |
| 11 | **Chess Engine Polish** (`src/games/chess/chess.js`) | `isSquareAttacked` misses pawn attacks on empty squares; missing castling and pawn promotion choice. | Implement geometric pawn attack checks in `isSquareAttacked`, add Kingside & Queenside castling (tracking king/rook movement rights & attacked transit squares), and show a tactile Promotion modal (Q/R/B/N) for human promotions. |

### 7.2 Automated Testing & Verification Strategy
- **Unit & Logic Test Suite (Agent Call: Vitest + jsdom via `npm test`):**
  - Extract pure testable logic where appropriate and cover:
    - Sudoku generator uniqueness guarantee across Easy/Medium/Hard (validating 1 unique solution per generated grid).
    - Chess legal moves, check/checkmate, castling legality & transit-square attack prevention, pawn promotion, and stalemate.
    - Checkers forced stalemate detection, captures, king promotion, and multi-jump.
    - Tic-Tac-Toe turn locking & win detection.
    - Unified streak calendar continuity (same day, next day, missed day reset, Mon–Sun calendar strip mapping) and separate Daily Challenge completion flag in `guest.js` & `storage.js`.
    - Leaderboard Daily/Weekly/Global XP calculation from match history.
    - Brain Readiness honest scoring (0% unplayed, reflects accuracy/wins).
    - Brain Drills question validation, daily mini-puzzle rotation, and procedural Spot Difference validity.
- **Build & Live Browser QA Verification:**
  - `npm run build` completes with zero errors and all `./assets/` resolve cleanly.
  - Live browser visual & interactive QA check at desktop (`1280×800`) and mobile (`390×844`) across Home, Games Library, Brain Training, Arena, Leaderboard, Profile, Settings, and flagship game plays (Chess, Sudoku, UNO 2v2, Ludo, Math Challenge, Quiz Battle) confirming zero console errors, zero broken images, zero horizontal overflow, and clean visual polish.

---

## 8. Left to the Builder

- Exact image generation prompts and Python/Pillow WebP optimization pipeline under `public/assets/`.
- Modular extraction of pure logic functions (e.g., `src/games/sudoku/sudoku-engine.js`, `src/games/chess/chess-engine.js`) to keep unit tests crisp and decoupled from DOM rendering.
- Micro-animation timing, hover lift curves, responsive breakpoint spacing refinements, and exact Staunton Chess SVG path coordinates.
- Exact copy refinements for the Warm Tabletop Club voice (keeping tone inviting, concise, and free of SaaS clichés).

---

## 9. Decisions Made by Agent (Confirm or Override)

1. **UI Language:** Keep English for UI copy and word/trivia banks (matching existing MINDORA content) unless the user prefers Indonesian.
2. **Artwork Coverage:** Generate custom WebP artwork for **all 21 games** + **12 character avatars** + **2 spot illustrations** using Antigravity's built-in `generate_image` tool + Pillow WebP compression so visual quality is cohesive across the entire catalog.
3. **Pass-and-Play (Local 2P) Scope:** Enable `vs AI` + `Local 2P` on the 5 open-board 1v1 games (`Chess`, `Checkers`, `Connect Four`, `Tic Tac Toe`, `Memory Battle`); label hidden-hand / 4-seat Arena games (`UNO`, `UNO 2v2`, `Ludo`, `Quiz Battle`, `Typing Race`) honestly as `vs AI`.
4. **Custom Table Controls:** Lock seat counts to each game's real size (auto-filling empty seats with AI on match start), show game-specific clock/pace settings (`Chess` 3/5/10-min clock, `Quiz Battle` per-question timer, AI pace on other Arena tables), and pass lobby bot rosters into all 6 Arena games.
5. **Unified Play Streak:** Consolidate into one honest daily Play Streak across Home, Brain Training, and Profile (backed by actual calendar dates in `playedDates[]`), while keeping Daily Challenge completion (`+120 Bonus XP`) tracked distinctly.
6. **Test Runner:** Add `vitest` and `jsdom` as `devDependencies` (zero production bundle impact) so `npm test` provides a durable, repeatable QA regression suite.
