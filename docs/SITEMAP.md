# MINDORA — Sitemap & Information Architecture

> **Project:** MINDORA — Multiplayer Brain & Gaming Platform  
> **Tagline:** *"Play Smart. Think Fast. Connect Together."*  
> **Phase:** 1 — Audit & Information Architecture  
> **Tech Stack Target:** Semantic HTML5, Modular CSS3 (Design Tokens), Vanilla ES6 Modules, Vite, Custom Inline SVG / Lucide Icons

---

## 1. Workspace & Environment Audit

Before designing routes and module boundaries, the existing workspace (`c:\laragon\www\mindora`) and local toolchain were audited:

| Aspect | Observed State | Architecture Implication |
| :--- | :--- | :--- |
| **Workspace Contents** | Empty directory (0 pre-existing source, config, or public files) | Clean greenfield scaffold; structure will follow the exact modular `public/`, `docs/`, `src/` layout without legacy conflicts. |
| **Git** | `git version 2.54.0.windows.1` available | Ready for `.gitignore` and clean milestone commits per phase. |
| **Node.js & npm** | `v22.12.0` and `npm 10.9.0` installed under `C:\laragon\bin\nodejs\node-v22` (not exposed on default non-Laragon PowerShell `PATH`) | Phase 3+ Vite setup and dev/build commands will reference Laragon's Node binary path or run inside Laragon Terminal. |
| **Backend Status** | No Supabase project or database connected yet | `src/services/supabase.js` will define clean, typed-by-JSDoc service interfaces backed by realistic local state simulation (`mock-data.js` + `storage.js`), explicitly surfaced in UI as simulated multiplayer/local persistence until connected. |

### Target Modular Directory Map

```text
mindora/
├── index.html
├── package.json
├── vite.config.js
├── .env.example
├── .gitignore
├── public/
│   ├── favicon.svg
│   └── assets/
├── docs/
│   ├── SITEMAP.md
│   ├── USER-FLOW.md
│   ├── WIREFRAME.md
│   ├── DESIGN-SYSTEM.md
│   └── UI-UX-SPECIFICATION.md
└── src/
    ├── main.js
    ├── components/
    │   ├── navbar.js
    │   ├── bottom-navigation.js
    │   ├── game-card.js
    │   ├── game-art.js
    │   ├── modal.js
    │   └── toast.js
    ├── pages/
    │   ├── home.js
    │   ├── games.js
    │   ├── brain-training.js
    │   ├── multiplayer.js
    │   ├── leaderboard.js
    │   ├── profile.js
    │   ├── settings.js
    │   └── static-pages.js
    ├── games/
    │   ├── chess/
    │   ├── uno/
    │   ├── ludo/
    │   ├── sudoku/
    │   ├── math/
    │   ├── quiz/
    │   └── memory/
    ├── services/
    │   ├── guest.js
    │   ├── storage.js
    │   ├── mock-data.js
    │   └── supabase.js
    ├── styles/
    │   ├── tokens.css
    │   ├── reset.css
    │   ├── layout.css
    │   ├── components.css
    │   ├── pages.css
    │   ├── games.css
    │   └── responsive.css
    └── utils/
        ├── helpers.js
        ├── constants.js
        └── router.js
```

---

## 2. Navigation Architecture & Shell Modes

MINDORA uses **hash-based SPA routing (`#/route`)** so it runs cleanly on Vite dev, static hosting (Netlify, Vercel, GitHub Pages), and Laragon without server rewrite requirements.

The application renders inside one of **two distinct layout shells**:

1. **Hub Shell (Browse & Social Mode):**
   - **Desktop Top Navbar (`>= 1024px`)**:
     - Left: Geometric SVG Brand Mark + `MINDORA` wordmark (`#/`)
     - Center: 6 Main Navigation links — `Home`, `Games`, `Brain Training`, `Multiplayer`, `Leaderboard`, `Profile`
     - Right: **Guest Identity Pill** (SVG Avatar + Guest Username + compact Level/XP badge, linking to `#/profile`) + Settings icon button (`#/settings`)
   - **Tablet Header (`768px–1023px`)**:
     - Condensed top navigation + Guest Pill + horizontal scrollable nav pill row if needed so zero text wraps awkwardly.
   - **Mobile Bottom Navigation (`320px–767px`)**:
     - Slim top bar: Brand mark + `MINDORA` + compact Guest Pill + Leaderboard shortcut icon (`#/leaderboard`).
     - Fixed Bottom Navigation Bar (5 items, `>= 44x44px` touch targets):
       1. `Home` (`#/`)
       2. `Games` (`#/games`)
       3. `Brain` (`#/brain-training`)
       4. `Play` (`#/multiplayer`)
       5. `Profile` (`#/profile`)
     - *Note:* `Leaderboard` (`#/leaderboard`) and `Settings` (`#/settings`) are reachable via the mobile top bar, Home Quick Bento strip, Brain Training Hub, Multiplayer Hub, and Profile header — ensuring zero dead links and strict adherence to the max-5-item mobile bottom nav constraint.
   - **Minimal Footer**: `About`, `Help Center`, `Privacy Policy`, `Terms` + subtle Guest-First local storage indicator.

2. **Focus-First Gameplay Shell (`#/play/:slug`):**
   - Hides the main navigation bar, mobile bottom navigation, and footer to eliminate visual noise and maximize board/grid viewport.
   - **Compact Top Bar (`56px` height):**
     - Left: `Back` button (triggers leave-confirmation modal if a match is in progress) + Game Title + Mode pill (`Solo` / `2v2` / `Simulated Online`)
     - Center/Right: Live `tabular-nums` Game Timer, `How to Play (?)` modal trigger, and `Settings` drawer/modal trigger.

---

## 3. Complete Visual Sitemap (Mermaid)

```mermaid
flowchart TD
    Root["MINDORA App Shell"] --> HubShell["Hub Shell (Browse and Social)"]
    Root --> PlayShell["Focus-First Gameplay Shell"]
    Root --> Overlays["Global Overlays and Feedback"]

    HubShell --> Home["Home (#/)"]
    HubShell --> Games["Games Library (#/games)"]
    HubShell --> Brain["Brain Training Hub (#/brain-training)"]
    HubShell --> Multi["Multiplayer Hub (#/multiplayer)"]
    HubShell --> Leader["Leaderboard (#/leaderboard)"]
    HubShell --> Profile["Guest Profile (#/profile)"]
    HubShell --> Support["Support and Utility Pages"]

    Home --> DailyDetail["Daily Challenge Detail (#/daily-challenge)"]
    Home --> QuickJoin["Quick Room Join Widget"]
    QuickJoin --> Lobby["Multiplayer Lobby (#/multiplayer/lobby/:code)"]

    Games --> GameFilter["Instant Search, Category, Difficulty and Mode Filters"]
    GameFilter --> GameInfoModal["Game Instructions and Mode Modal"]
    GameInfoModal --> PlayShell

    Brain --> DailyDetail
    Brain --> CognitiveStats["Streak Calendar and Cognitive Stats"]

    Multi --> QuickMatch["Play Online Quick Match (#/multiplayer/quick)"]
    Multi --> CreateRoom["Create Private Room (#/multiplayer/create)"]
    Multi --> JoinRoom["Join Room via 6-Char Code (#/multiplayer/join)"]
    QuickMatch --> Lobby
    CreateRoom --> Lobby
    JoinRoom --> Lobby
    Lobby --> PlayShell
    PlayShell --> MatchResult["Match Results Screen (#/multiplayer/results/:matchId)"]
    MatchResult --> Lobby
    MatchResult --> Multi

    Profile --> EditIdentity["Inline Username and SVG Avatar Picker"]
    Profile --> HistoryAch["Match History and Achievements"]
    Profile --> Settings["Settings (#/settings)"]

    Support --> About["About MINDORA (#/about)"]
    Support --> Help["Help Center (#/help)"]
    Support --> Privacy["Privacy Policy (#/privacy)"]
    Support --> Terms["Terms of Use (#/terms)"]
    Support --> NotFound["404 Page (#/404)"]

    PlayShell --> PlayChess["Chess (#/play/chess)"]
    PlayShell --> PlayUno["UNO 2v2 (#/play/uno-2v2)"]
    PlayShell --> PlaySudoku["Sudoku (#/play/sudoku)"]
    PlayShell --> PlayLudo["Ludo (#/play/ludo)"]
    PlayShell --> PlayMath["Math Challenge (#/play/math-challenge)"]
    PlayShell --> PlayQuiz["Quiz Battle (#/play/quiz-battle)"]
    PlayShell --> PlayCatalog["Catalog Interactive Modes (#/play/:gameId)"]

    Overlays --> ModalSystem["Modals (Rules, Pause, Color Picker, Confirm)"]
    Overlays --> ToastSystem["Toast Notifications (Copy Code, XP, Errors)"]
```

---

## 4. Detailed Route & Content Inventory

### L1 — Core Destinations

| Route | Page Title | Primary Sections & Functional Modules | State Requirements |
| :--- | :--- | :--- | :--- |
| `#/` | **Home** | 1. **Asymmetric 2-Col Hero:** Eyebrow (`GUEST-FIRST PLATFORM`), Headline (`Play. Train. Compete.`), copy, CTAs (`Play Now`, `Explore Games`), Interactive **Daily Brain Challenge** live preview card.<br>2. **Bento Grid:** Featured Game Spotlight (`Sudoku` / `Chess`), **Daily Challenge Streak** widget, **Quick Multiplayer Join** (6-char room code input).<br>3. **Curated Rows:** Popular Games, Brain Training Picks, Multiplayer Picks.<br>4. **Player Snapshot:** Compact Guest stats (`Level`, `XP`, `Wins`, latest unlocked Achievement). | First-visit Guest auto-creation; empty streak state; invalid room code feedback. |
| `#/games` | **Games Library** | 1. **Control Bar:** Instant search input, Category Filter Pills (`All`, `Board Games`, `Card Games`, `Logic & Puzzle`, `Brain Training`, `Multiplayer Mini Games`), Difficulty Filter (`All`, `Easy`, `Medium`, `Hard`), Mode Filter (`All`, `Solo`, `Multiplayer`).<br>2. **Responsive Game Grid:** 21 curated titles with Custom Geometric SVG Art (`game-art.js`), 1-line crisp description, mode/difficulty badges, `Info (?)` modal trigger, and `Play` CTA. | Instant client-side filtering; empty search state with `Reset Filters` button; URL query persistence (`#/games?category=logic`). |
| `#/brain-training` | **Brain Training Hub** | 1. **Daily Brain Challenge Banner:** Today's puzzle, timer target, XP bonus, `Start Daily` CTA.<br>2. **Training Modules Grid:** `Math Challenge`, `IQ & Logic Test`, `Memory Training`, `Focus & Attention`, `Reaction Speed`, `Spatial Reasoning`.<br>3. **Training Progress:** 7-day Streak mini calendar + Performance Statistics cards (`tabular-nums`).<br>4. **Cognitive Disclaimer:** Calm editorial note clarifying cognitive exercises are for entertainment/training, not clinical psychometrics. | Zero-sessions starter state; streak active/broken visual indicators. |
| `#/multiplayer` | **Multiplayer Hub** | 1. **3 Clear Action Cards:**<br>   - `Play Online`: Quick Match / Public queue with realistic simulated matchmaking.<br>   - `Play with Friends`: Create Private Room (select game, player count, copy code).<br>   - `Join Room`: 6-character uppercase alphanumeric input + validation.<br>2. **Active Simulated Rooms List:** Quick-join public demo rooms with live player counts & mode badges.<br>3. **Architecture Transparency Note:** Subtle badge indicating local simulation mode prior to Supabase Realtime integration. | Form validation (6-char code check), searching/matching state, room-not-found error state. |
| `#/multiplayer/lobby/:code` | **Multiplayer Lobby** | 1. **Room Code Card:** Large `tabular-nums` code (`MND-482` / `A7K9P2`), one-click `Copy Code` button + Toast confirmation.<br>2. **Player Roster Cards:** Up to 4 seats showing SVG avatar, username, Team badge (for UNO 2v2), Host crown icon, and `Ready` / `Waiting` status.<br>3. **Room Settings Panel:** Selected game, difficulty/variant, turn timer.<br>4. **Actions:** `Ready Up` toggle, `Add Bot / Simulate Friend` (for solo testing), `Start Game` (Host), `Leave Room`. | Waiting for players, all ready, host-start countdown, copy-success toast. |
| `#/multiplayer/results/:matchId` | **Match Results** | Winner podium/banner, team or individual final scores (`tabular-nums`), round statistics (accuracy, time, moves), XP earned + Level-up bar animation, `Rematch` and `Back to Hub` buttons. | Win / Loss / Draw variants; XP progress update saved to `localStorage`. |
| `#/leaderboard` | **Leaderboard** | 1. **Filter Bar:** Timeframe tabs (`Global`, `Weekly`, `Daily`) + `Per Game` dropdown selector.<br>2. **Top 3 Podium:** Restrained editorial cards for Rank #1–#3.<br>3. **Ranked Standings List:** Crisp rows with `tabular-nums` scores, Level, Win Rate, and **sticky/highlighted current Guest Player row** (`You`). | Empty state for unplayed game filter; current guest highlight even outside top 10. |
| `#/profile` | **Guest Profile** | 1. **Identity Card:** Inline username editor, instant SVG Geometric Avatar picker (12 curated geometric emblems), Guest ID badge.<br>2. **Local Storage Notice:** Clear callout explaining progress lives in browser `localStorage` and is not yet synced cross-device.<br>3. **Progression & Metrics:** Level badge, XP Progress Bar, Total Games, Wins, Win Rate, Best Streak.<br>4. **Activity & Badges:** Recent Game History list + Achievement Badges grid (locked vs unlocked). | First-time empty history state; username validation (2–18 chars); toast on save. |

---

### L2 — Secondary, Detail & Static Pages

| Route | Page Title | Purpose & Core Elements |
| :--- | :--- | :--- |
| `#/daily-challenge` | **Daily Challenge Detail** | Full briefing for today's rotating challenge (e.g., Daily Sudoku / Daily Math Sprint), streak bonus breakdown, historical completion calendar, and direct `Start Challenge` CTA. |
| `#/settings` | **Settings** | Audio feedback toggle, Reduced Motion toggle, High-Contrast Game Board toggle, Gameplay Confirmations toggle, and **Reset Local Progress** (guarded by destructive confirmation modal). |
| `#/about` | **About MINDORA** | Editorial overview of MINDORA's tactile design philosophy, guest-first principle, and future Supabase Realtime multiplayer architecture. |
| `#/help` | **Help Center** | Searchable or grouped FAQ covering Guest sessions, `localStorage` caveats, private room codes, simulated matchmaking, and core game rules. |
| `#/privacy` | **Privacy Policy** | Transparent summary: zero accounts, zero passwords, zero third-party ad tracking; all profile & stats data remain in client `localStorage`. |
| `#/terms` | **Terms of Use** | Platform rules, cognitive training disclaimer (non-clinical), and fair-play guidelines. |
| `#/404` (fallback) | **Page Not Found** | Crisp geometric SVG puzzle illustration, plain-language explanation, and primary CTA back to `#/` and `#/games`. |

---

### L3 — Complete Game Catalog & Gameplay Screens (21 Required Titles)

Every single game in the 21-title catalog has a defined **Category**, **Accent Token**, **Mode**, and **Action Destination** so there are **zero dead links or decorative-only buttons**:

| # | Game Title | Category | Accent Token | Modes | Launch Route & Implementation Tier |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | **Chess** | Board Games | Brand Navy (`#253C78`) | Solo vs AI, Local 2P, Simulated Online | `#/play/chess` — **Full Focus-First Gameplay UI** (8x8 board, timers, captured pieces, move log, Resign/Offer Draw) |
| 2 | **Ludo** | Board Games | Yellow (`#F4C85C`) | Solo vs AI, 2–4P Local/Simulated | `#/play/ludo` — **Full Focus-First Gameplay UI** (Geometric cross board, 4-player quadrants, interactive dice, token movement) |
| 3 | **Checkers** | Board Games | Brand Navy (`#253C78`) | Solo vs AI, Local 2P | `#/play/checkers` — **Playable Interactive Board** (Lightweight ruleset or Quick Practice mode via `play` shell) |
| 4 | **Connect Four** | Board Games | Yellow (`#F4C85C`) | Solo vs AI, Local 2P | `#/play/connect-four` — **Playable Interactive Board** (7x6 drop grid) |
| 5 | **Tic Tac Toe** | Board Games | Brand Navy (`#253C78`) | Solo vs AI, Local 2P | `#/play/tic-tac-toe` — **Playable Interactive Board** (3x3 quick duel) |
| 6 | **UNO** | Card Games | Pink (`#F6A9BD`) | Solo vs Bots, Private Room | `#/play/uno` — **Playable Card Engine** (Shared UNO engine in 1v3 / FFA mode) |
| 7 | **UNO 2v2 Team Mode** | Card Games | Pink (`#F6A9BD`) | 2v2 Team (Bots / Room) | `#/play/uno-2v2` — **Full Focus-First Gameplay UI** (4 seats, 2 teams, draw/discard piles, hover-lift hand, UNO button, color picker modal) |
| 8 | **Sudoku** *(Required)* | Logic & Puzzle | Purple (`#7255D9`) | Solo | `#/play/sudoku` — **Full Focus-First Gameplay UI** (9x9 grid, 3x3 heavy borders, Notes, Hint, Undo/Redo, Erase, Pause, Mistake counter) |
| 9 | **Number Sequence** | Logic & Puzzle | Purple (`#7255D9`) | Solo | `#/play/number-sequence` — **Playable Logic Mini-Engine** (Pattern deduction rounds) |
| 10 | **Word Scramble** | Logic & Puzzle | Purple (`#7255D9`) | Solo | `#/play/word-scramble` — **Playable Logic Mini-Engine** (Timed anagram solver) |
| 11 | **Shape Rotation** | Logic & Puzzle | Purple (`#7255D9`) | Solo | `#/play/shape-rotation` — **Playable Spatial SVG Challenge** |
| 12 | **Spot the Difference** | Logic & Puzzle | Purple (`#7255D9`) | Solo | `#/play/spot-difference` — **Playable Geometric SVG Board Comparison** |
| 13 | **Math Challenge** | Brain Training | Purple (`#7255D9`) | Solo, Daily | `#/play/math-challenge` — **Full Focus-First Gameplay UI** (Large-type equation, 4 tactile options, countdown bar, streak & accuracy) |
| 14 | **IQ & Logic Test** | Brain Training | Purple (`#7255D9`) | Solo | `#/play/iq-logic` — **Playable Multi-Question Logic Assessment** (with non-clinical disclaimer) |
| 15 | **Memory Match** | Brain Training | Purple (`#7255D9`) | Solo | `#/play/memory-match` — **Playable Geometric Card Flip Grid** |
| 16 | **Visual Search** | Brain Training | Purple (`#7255D9`) | Solo | `#/play/visual-search` — **Playable Target-in-Matrix Speed Drill** |
| 17 | **Attention Challenge** | Brain Training | Purple (`#7255D9`) | Solo | `#/play/attention-challenge` — **Playable Stroop / Focus Filter Drill** |
| 18 | **Reaction Test** | Brain Training | Teal (`#249FA0`) | Solo | `#/play/reaction-test` — **Playable Millisecond Reflex Gauge** (`tabular-nums`) |
| 19 | **Quiz Battle** | Multiplayer Mini Games | Teal (`#249FA0`) | Online / Private / Bots | `#/play/quiz-battle` — **Full Focus-First Gameplay UI** (Timed prompt, 4 tactile answers, live scoreboard & ranking, result screen) |
| 20 | **Memory Battle** | Multiplayer Mini Games | Teal (`#249FA0`) | Online / Private / Bots | `#/play/memory-battle` — **Playable Head-to-Head Memory Duel** |
| 21 | **Typing Race** | Multiplayer Mini Games | Teal (`#249FA0`) | Online / Private / Bots | `#/play/typing-race` — **Playable WPM & Accuracy Sprint** (`tabular-nums`) |

> **Architectural Rule:** The 6 flagship Gameplay Interfaces specified in Section 6 (`Chess`, `UNO 2v2`, `Sudoku`, `Ludo`, `Math Challenge`, `Quiz Battle`) receive deep dedicated modules (`src/games/chess/`, `uno/`, `sudoku/`, `ludo/`, `math/`, `quiz/`). All remaining library titles link cleanly to lightweight playable mini-engines or shared mechanics inside `src/games/` (e.g., `memory/`, `board-classics/`, `brain-drills/`) plus a rich **Game Instructions Modal** so **every single card** in MINDORA is genuinely interactive.

---

## 5. Persistent Data & State Map (`localStorage`)

| Storage Key | Managed By | Stored Structure |
| :--- | :--- | :--- |
| `mindora_guest_profile` | `services/guest.js` | `{ id, username, avatarId, level, xp, createdAt }` |
| `mindora_stats` | `services/storage.js` | `{ totalGames, wins, losses, draws, currentStreak, bestStreak, lastPlayedDate, perGameStats }` |
| `mindora_history` | `services/storage.js` | Array of recent match records (`{ id, gameId, mode, score, result, xpEarned, durationMs, timestamp }`) |
| `mindora_achievements` | `services/storage.js` | Array of unlocked achievement IDs + unlock timestamps |
| `mindora_daily` | `services/storage.js` | `{ dateKey, completedIds, streakDays, weekGrid }` |
| `mindora_settings` | `services/storage.js` | `{ soundEnabled, reducedMotion, highContrastBoards, confirmExit }` |
| `mindora_active_room` | `services/supabase.js` | Ephemeral simulated room state (`roomCode`, `gameId`, `players`, `settings`, `status`) |
