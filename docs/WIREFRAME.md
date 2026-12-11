# MINDORA — Low-Fidelity Wireframes (18 Core Screens)

> **Project:** MINDORA — Multiplayer Brain & Gaming Platform  
> **Phase:** 2 — Structural Wireframes & Spatial Hierarchy  
> **Breakpoints Referenced:** Desktop (`1440px`, max container `1280px`), Tablet (`768px–1023px`), Mobile (`375px`, `320px–767px` range)  
> **Design Ethos:** Tactile Editorial Gaming — crisp `1px–1.5px` borders, solid flat surfaces, asymmetric editorial pacing, custom geometric SVG thumbnails, `tabular-nums` for all changing numbers, zero blurry glows or decorative blobs.

---

## Wireframe Index (18 Core Screens)

1. [Home — Desktop (1440px)](#1-home--desktop-1440px)
2. [Home — Mobile (375px)](#2-home--mobile-375px)
3. [Games Library — Desktop (1440px)](#3-games-library--desktop-1440px)
4. [Games Library — Mobile (375px)](#4-games-library--mobile-375px)
5. [Brain Training Hub](#5-brain-training-hub)
6. [Multiplayer Hub](#6-multiplayer-hub)
7. [Create Private Room](#7-create-private-room)
8. [Join Room (Code Entry)](#8-join-room-code-entry)
9. [Multiplayer Lobby](#9-multiplayer-lobby)
10. [Guest Profile](#10-guest-profile)
11. [Leaderboard](#11-leaderboard)
12. [Gameplay — Chess](#12-gameplay--chess)
13. [Gameplay — UNO 2v2 Team Mode](#13-gameplay--uno-2v2-team-mode)
14. [Gameplay — Sudoku](#14-gameplay--sudoku)
15. [Gameplay — Ludo](#15-gameplay--ludo)
16. [Gameplay — Math Challenge](#16-gameplay--math-challenge)
17. [Gameplay — Quiz Battle](#17-gameplay--quiz-battle)
18. [Game & Match Result Screen](#18-game--match-result-screen)
19. [Supplemental Reference: Global Overlays & Edge States](#19-supplemental-reference-global-overlays--edge-states)

---

## 1. Home — Desktop (1440px)

**Layout Goal:** Asymmetric editorial balance (hero split + Bento Grid + curated rows) with generous `80px` vertical whitespace between sections. Zero monotonous 3-column card walls.

```text
+---------------------------------------------------------------------------------------------------+
| [SVG] MINDORA      Home   Games   Brain Training   Multiplayer   Leaderboard   Profile   [Avatar] |
|                                                                                      Player-4821  |
|                                                                                      Lv.2  180 XP |
+---------------------------------------------------------------------------------------------------+
  (64px top padding)
  +---------------------------------------------------+  +-----------------------------------------+
  | EYEBROW: GUEST-FIRST BRAIN & GAME PLATFORM        |  | [DAILY BRAIN CHALLENGE]     +120 XP TAG |
  |                                                   |  |                                         |
  | Play. Train.                                      |  |  Today: Mini Sudoku 3x3 / Logic Sprint  |
  | Compete.                                          |  |  +---+---+---+                          |
  |                                                   |  |  | 4 |   | 2 |  Interactive live tile   |
  | Board classics, sharp logic puzzles, and instant  |  |  +---+---+---+  user can click directly |
  | multiplayer rooms. Start playing immediately as a |  |  |   | 5 |   |  to launch challenge     |
  | guest with zero sign-up required.                 |  |  +---+---+---+                          |
  |                                                   |  |  | 8 | 1 |   |  Streak: 3 Days (tab.)   |
  | [ Play Now ]   [ Explore Games ]                  |  |  +---+---+---+                          |
  +---------------------------------------------------+  |  [ Start Daily Challenge -> ]           |
                                                         +-----------------------------------------+
  (80px section gap)
  BENTO GRID (12-column asymmetric layout)
  +---------------------------------------------------+  +-----------------------------------------+
  | FEATURED SPOTLIGHT (Span 6, Height 2 Rows)        |  | DAILY STREAK (Span 6, Row 1)            |
  |                                                   |  | [M] [T] [W] [T] [F] [S] [S]   3d Streak |
  | [ Custom Geometric SVG Art: 9x9 Sudoku Grid ]     |  | 28m avg focus • View Brain Hub ->       |
  |                                                   |  +-----------------------------------------+
  | LOGIC & PUZZLE • SOLO                             |  +-----------------------------------------+
  | Sudoku — Classic 9x9 Precision                    |  | QUICK MULTIPLAYER JOIN (Span 6, Row 2)  |
  | Clean pencil notes, hints, and zero distractions. |  | Enter 6-char room code:                 |
  | [ Play Sudoku ]                    [ ? Rules ]    |  | [ M N D 4 8 2 ]         [ Join Room ]   |
  +---------------------------------------------------+  | Or: Create Private Room ->              |
                                                         +-----------------------------------------+
  (80px section gap)
  CURATED ROW 1: POPULAR GAMES                                                          View All ->
  +----------------------+ +----------------------+ +----------------------+ +----------------------+
  | [SVG Art: Chess]     | | [SVG Art: UNO Cards] | | [SVG Art: Ludo Cross]| | [SVG Art: Quiz Grid] |
  | BOARD • 1-2P         | | CARD • 2v2 TEAM      | | BOARD • 2-4P         | | MULTIPLAYER • 4P     |
  | Chess                | | UNO 2v2 Team Mode    | | Ludo                 | | Quiz Battle          |
  | Classic 8x8 duel.    | | Partner strategy.    | | Geometric race.      | | 10s speed trivia.    |
  | [ Play ]        [?]  | | [ Play ]        [?]  | | [ Play ]        [?]  | | [ Play ]        [?]  |
  +----------------------+ +----------------------+ +----------------------+ +----------------------+

  (64px section gap)
  CURATED ROW 2: BRAIN TRAINING PICKS (3 asymmetric/wide-aspect tiles)                  View All ->
  +-----------------------------------+ +-----------------------------------+ +-----------------------+
  | [SVG Art: Equation Tiles]         | | [SVG Art: Memory Matrix]          | | [SVG Art: Pulse Ring] |
  | Math Challenge     [ Play ]       | | Memory Match       [ Play ]       | | Reaction Test [Play]  |
  +-----------------------------------+ +-----------------------------------+ +-----------------------+

  (80px section gap)
  PLAYER SNAPSHOT CARD (Full 1280px max width)
  +-------------------------------------------------------------------------------------------------+
  | [SVG Avatar]  Player-4821 (Guest)        Games: 14   Win Rate: 64%   XP: [======---] 180 / 300  |
  |               Latest Badge: First Check  [ Open Profile & Customize -> ]                        |
  +-------------------------------------------------------------------------------------------------+

  (64px section gap)
  FOOTER
  +-------------------------------------------------------------------------------------------------+
  | MINDORA — Play Smart. Think Fast. Connect Together.      About   Help Center   Privacy   Terms  |
  +-------------------------------------------------------------------------------------------------+
```

---

## 2. Home — Mobile (375px)

**Layout Goal:** Zero horizontal overflow, `>= 44x44px` tap targets, vertical priority stack, fixed 5-item bottom bar, horizontal snap-scroll curated shelves with next-card peek.

```text
+---------------------------------------+
| [SVG] MINDORA      [Trophy] [Lv.2 Av] |  <- 56px compact top bar
+---------------------------------------+
| GUEST-FIRST BRAIN & GAME PLATFORM     |
|                                       |
| Play. Train. Compete.                 |
|                                       |
| Board classics, sharp logic puzzles,  |
| and instant multiplayer rooms.        |
|                                       |
| [        Play Now (48px)           ]  |
| [      Explore Games (48px)        ]  |
|                                       |
| +-----------------------------------+ |
| | DAILY CHALLENGE        +120 XP    | |
| | Mini Logic Sprint • Streak: 3d    | |
| | [  Start Daily Challenge ->     ] | |
| +-----------------------------------+ |
|                                       |
| +-----------------------------------+ |
| | FEATURED: SUDOKU                  | |
| | [ Geometric 9x9 SVG Art ]         | |
| | [ Play Sudoku ]             [ ? ] | |
| +-----------------------------------+ |
|                                       |
| +-----------------------------------+ |
| | QUICK ROOM JOIN                   | |
| | [ A 7 K 9 P 2   ]  [ Join (44px) ]| |
| +-----------------------------------+ |
|                                       |
| POPULAR GAMES             View All -> |
| +-----------------+ +---------------+ |
| | [SVG: Chess]    | | [SVG: UNO]    | |  <- horizontal snap scroll
| | Chess           | | UNO 2v2       | |     with partial card peek
| | [ Play (44px) ] | | [ Play ]      | |
| +-----------------+ +---------------+ |
|                                       |
| +-----------------------------------+ |
| | Player-4821 • Lv.2 • 64% Win Rate | |
| | [======------]  Open Profile ->   |
| +-----------------------------------+ |
|                                       |
| About • Help • Privacy • Terms        |
| (76px bottom clearance)               |
+---------------------------------------+
| [Home]  [Games] [Brain] [Play] [Prof] |  <- 64px fixed Bottom Nav (5 items)
+---------------------------------------+
```

---

## 3. Games Library — Desktop (1440px)

**Layout Goal:** Fast scanability across all 21 titles with instant search, pill filters, difficulty/mode controls, custom geometric SVG art, and intentional Empty State.

```text
+---------------------------------------------------------------------------------------------------+
| [SVG] MINDORA      Home   Games*  Brain Training   Multiplayer   Leaderboard   Profile   [Guest]  |
+---------------------------------------------------------------------------------------------------+
| GAMES LIBRARY                                                                         21 Titles   |
| Filter by category, difficulty, or mode — every game launches instantly in guest mode.            |
|                                                                                                   |
| +-----------------------------------------------------------------------------------------------+ |
| | [ Search games (e.g. Sudoku, Chess, UNO)...           ]  Diff: [All v]    Mode: [All v]       | |
| |                                                                                               | |
| | (All 21)  (Board Games 5)  (Card Games 2)  (Logic & Puzzle 5)  (Brain Training 6)  (Multi 3)  | |
| +-----------------------------------------------------------------------------------------------+ |
|                                                                                                   |
| GRID (3 columns on <=1199px, 4 columns on >=1200px; 24px gap)                                     |
| +----------------------+ +----------------------+ +----------------------+ +----------------------+ |
| | [SVG: Chess Grid]    | | [SVG: Ludo Cross]    | | [SVG: Checkers]      | | [SVG: Connect 4]     | |
| | BOARD • MEDIUM       | | BOARD • EASY         | | BOARD • EASY         | | BOARD • EASY         | |
| | Chess                | | Ludo                 | | Checkers             | | Connect Four         | |
| | Outthink on 64 sqs.  | | 4-corner dice race.  | | Diagonal jump duel.  | | Drop 4 in a row.     | |
| | [Solo/2P]            | | [Solo/4P]            | | [Solo/2P]            | | [Solo/2P]            | |
| | [ Play ]        [?]  | | [ Play ]        [?]  | | [ Play ]        [?]  | | [ Play ]        [?]  | |
| +----------------------+ +----------------------+ +----------------------+ +----------------------+ |
| +----------------------+ +----------------------+ +----------------------+ +----------------------+ |
| | [SVG: UNO 2v2 Fan]   | | [SVG: Sudoku 9x9]    | | [SVG: Math Tiles]    | | [SVG: Quiz Options]  | |
| | CARD • 2v2 TEAM      | | LOGIC • MEDIUM       | | BRAIN • ADAPTIVE     | | MULTI • SPEED        | |
| | UNO 2v2 Team Mode    | | Sudoku               | | Math Challenge       | | Quiz Battle          | |
| | Coordinate & empty.  | | Classic 9x9 grid.    | | Rapid arithmetic.    | | Live trivia sprint.  | |
| | [ Play ]        [?]  | | [ Play ]        [?]  | | [ Play ]        [?]  | | [ Play ]        [?]  | |
| +----------------------+ +----------------------+ +----------------------+ +----------------------+ |
|  ... (All 21 required games populated cleanly with consistent SVG geometry)                        |
+---------------------------------------------------------------------------------------------------+
```

**Empty Search State:**
```text
+---------------------------------------------------------------------------------------------------+
|                     [ Custom Geometric SVG: Empty Magnifier & Puzzle Grid ]                       |
|                            No games found matching "Monopoli"                                     |
|                 Try clearing your filters or searching by mechanic (e.g. "card").                 |
|                                   [ Reset All Filters ]                                           |
+---------------------------------------------------------------------------------------------------+
```

---

## 4. Games Library — Mobile (375px)

**Layout Goal:** Compact sticky filter bar with horizontal pill scroll + 2-column balanced game cards (`12px` gap) with `>= 44px` tap targets.

```text
+---------------------------------------+
| [SVG] MINDORA      [Trophy] [Lv.2 Av] |
+---------------------------------------+
| GAMES LIBRARY (21)                    |
| +-----------------------------------+ |
| | [Q] Search games...    [Filters]  | |  <- [Filters] opens Difficulty/Mode sheet
| +-----------------------------------+ |
| (All) (Board) (Card) (Logic) (Brain)  |  <- horizontal swipe pills
|                                       |
| +----------------+ +----------------+ |
| | [SVG: Chess]   | | [SVG: Sudoku]  | |
| | BOARD          | | LOGIC          | |
| | Chess          | | Sudoku         | |
| | Solo / 2P      | | Solo           | |
| | [Play]   [ ? ] | | [Play]   [ ? ] | |  <- 44px touch height on actions
| +----------------+ +----------------+ |
| +----------------+ +----------------+ |
| | [SVG: UNO 2v2] | | [SVG: Ludo]    | |
| | CARD • 2v2     | | BOARD • 4P     | |
| | UNO 2v2        | | Ludo           | |
| | [Play]   [ ? ] | | [Play]   [ ? ] | |
| +----------------+ +----------------+ |
| ...                                   |
+---------------------------------------+
| [Home]  [Games*] [Brain] [Play] [Prof]|
+---------------------------------------+
```

---

## 5. Brain Training Hub

**Layout Goal:** Emphasize cognitive progression, Daily Challenge spotlight, 7-day streak consistency, domain performance bars (`tabular-nums`), and non-clinical cognitive disclaimer.

```text
+---------------------------------------------------------------------------------------------------+
| [SVG] MINDORA      Home   Games   Brain Training*  Multiplayer   Leaderboard   Profile   [Guest]  |
+---------------------------------------------------------------------------------------------------+
| BRAIN TRAINING HUB                                                                                |
| Focused 2-minute drills for arithmetic, logic, memory, spatial reasoning, and reaction speed.     |
|                                                                                                   |
| +-------------------------------------------------------+  +------------------------------------+ |
| | DAILY BRAIN CHALLENGE                    2x XP BONUS  |  | TRAINING STREAK (tabular-nums)     | |
| |                                                       |  |  3 Days Active    Best: 7 Days     | |
| | Today's Sequence:                                     |  |  [M] [T] [W] [T] [F] [S] [S]       | |
| | 1. Math Sprint (60s)  ->  2. Memory Matrix            |  |   ✓   ✓   ✓   ○   •   •   •        | |
| |                                                       |  |                                    | |
| | [ Start Daily Challenge ]   [ View Daily Detail -> ]  |  |  Sessions Today: 1   Avg Acc: 91%  | |
| +-------------------------------------------------------+  +------------------------------------+ |
|                                                                                                   |
| COGNITIVE MODULES (3-col Desktop / 2-col Tablet / 1-col Mobile)                                   |
| +----------------------------+ +----------------------------+ +---------------------------------+ |
| | [SVG Art: Math] CALCULATION| | [SVG Art: Logic] REASONING | | [SVG Art: Grid] MEMORY          | |
| | Math Challenge             | | IQ & Logic Test            | | Memory Match                    | |
| | Best: 1,420 pts • Acc: 94% | | Best: 118 idx • 12 Qs      | | Best: 14 moves                  | |
| | [ Train Now ]              | | [ Train Now ]              | | [ Train Now ]                   | |
| +----------------------------+ +----------------------------+ +---------------------------------+ |
| +----------------------------+ +----------------------------+ +---------------------------------+ |
| | [SVG Art: Focus] ATTENTION | | [SVG Art: Reflex] SPEED    | | [SVG Art: Cubes] SPATIAL        | |
| | Attention Challenge        | | Reaction Test              | | Shape Rotation                  | |
| | Best: 89% accuracy         | | Best: 214 ms (tab.)        | | Best: 9/10 rounds               | |
| | [ Train Now ]              | | [ Train Now ]              | | [ Train Now ]                   | |
| +----------------------------+ +----------------------------+ +---------------------------------+ |
|                                                                                                   |
| PERFORMANCE OVERVIEW                                                                              |
| +-----------------------------------------------------------------------------------------------+ |
| | Calculation [============----] 78%  | Logic [=========-------] 62%  | Speed [=============--] 84%|
| | Memory      [===========-----] 70%  | Focus [==========------] 65%                            |
| +-----------------------------------------------------------------------------------------------+ |
|                                                                                                   |
| [i] Note: MINDORA IQ & cognitive drills are designed for skill practice and entertainment,        |
|     not as validated clinical or medical psychometric assessments.                                |
+---------------------------------------------------------------------------------------------------+
```

---

## 6. Multiplayer Hub

**Layout Goal:** Three unambiguous pathways (`Play Online`, `Play with Friends`, `Join Room`), plus quick-join simulated public lobbies and clear simulation-status transparency.

```text
+---------------------------------------------------------------------------------------------------+
| [SVG] MINDORA      Home   Games   Brain Training   Multiplayer*  Leaderboard   Profile   [Guest]  |
+---------------------------------------------------------------------------------------------------+
| MULTIPLAYER HUB                                  [ Status: Local Simulation / Realtime-Ready ]    |
| Challenge friends in private rooms or queue into quick public matches with zero sign-up.          |
|                                                                                                   |
| +-------------------------------+ +-------------------------------+ +---------------------------+ |
| | 01 / PLAY ONLINE              | | 02 / PLAY WITH FRIENDS        | | 03 / JOIN ROOM            | |
| | [SVG: Matchmaking Nodes]      | | [SVG: Private Key & Cards]    | | [SVG: 6-Slot Code Tile]   | |
| |                               | |                               | |                           | |
| | Quick Match                   | | Create Private Room           | | Enter 6-Char Room Code    | |
| | Auto-pair into open public    | | Pick game, teams & turn rules | | [ _ _ _ _ _ _ ]           | |
| | tables for rapid battles.     | | then share a 6-char code.     | |                           | |
| | Game: [ Quiz Battle v ]       | |                               | |                           | |
| | [ Find Match ]                | | [ Create Private Room -> ]    | | [ Join Room ]             | |
| +-------------------------------+ +-------------------------------+ +---------------------------+ |
|                                                                                                   |
| OPEN PUBLIC TABLES (Simulated Demo Rooms)                                                         |
| +-----------------------------------------------------------------------------------------------+ |
| | UNO 2v2 Team Mode   • Host: Maya-904   • Seats: 3/4   • Code: UNO2V2    [ Join Seat ]         | |
| | Quiz Battle (Speed) • Host: Kian-112   • Seats: 2/4   • Code: QUIZ99    [ Join Seat ]         | |
| | Chess (10m Rapid)   • Host: Aria-771   • Seats: 1/2   • Code: CHSS10    [ Join Seat ]         | |
| +-----------------------------------------------------------------------------------------------+ |
+---------------------------------------------------------------------------------------------------+
```

**Matchmaking Searching Overlay/Banner (when `Find Match` clicked):**
```text
+-------------------------------------------------------------------+
| Searching for opponents in Quiz Battle...     Elapsed: 00:04      |
| [===-------]  Pairing seats (2/4 found)            [ Cancel ]     |
+-------------------------------------------------------------------+
```

---

## 7. Create Private Room

**Layout Goal:** Two-step left/right configurator: choose game on the left, configure rules on the right, and launch straight into Lobby with generated code.

```text
+---------------------------------------------------------------------------------------------------+
| <- Back to Multiplayer Hub                                                                        |
| CREATE PRIVATE ROOM                                                                               |
| Configure your match rules and share the generated 6-character code with friends.                 |
|                                                                                                   |
| +----------------------------------------------------+  +---------------------------------------+ |
| | 1. SELECT GAME                                     |  | 2. ROOM CONFIGURATION                 | |
| | +---------------------+  +---------------------+   |  |                                       | |
| | | [SVG] UNO 2v2  (*)  |  | [SVG] Quiz Battle   |   |  | Selected: UNO 2v2 Team Mode           | |
| | | 4 Players • Teams   |  | 2-4 Players • Speed |   |  |                                       | |
| | +---------------------+  +---------------------+   |  | Player Seats:  [ 4 Players (2v2) v ]  | |
| | +---------------------+  +---------------------+   |  | Turn Timer:    [ 30 Seconds      v ]  | |
| | | [SVG] Chess         |  | [SVG] Ludo          |   |  | Visibility:    (x) Private Code Only  | |
| | | 2 Players • Rapid   |  | 2-4 Players • Board |   |  |                ( ) List in Public Hub | |
| | +---------------------+  +---------------------+   |  | Bot Fill:      [x] Allow simulated    | |
| | +---------------------+  +---------------------+   |  |                    bots for empty seats | |
| | | [SVG] Memory Battle |  | [SVG] Typing Race   |   |  |                                       | |
| | | 2-4 Players         |  | 2-4 Players         |   |  | ------------------------------------- | |
| | +---------------------+  +---------------------+   |  | [ Create Room & Generate Code -> ]    | |
| +----------------------------------------------------+  +---------------------------------------+ |
+---------------------------------------------------------------------------------------------------+
```

---

## 8. Join Room (Code Entry)

**Layout Goal:** Clean single-focus code input with instant uppercase formatting (`tabular-nums`), explicit validation errors, and clickable demo codes for effortless verification.

```text
+---------------------------------------------------------------------------------------------------+
| <- Back to Multiplayer Hub                                                                        |
|                                                                                                   |
|                     +-------------------------------------------------------+                     |
|                     | JOIN PRIVATE ROOM                                     |                     |
|                     | Enter the 6-character code shared by your room host.  |                     |
|                     |                                                       |                     |
|                     |   [  M   N   D   4   8   2  ]                         |                     |
|                     |   (6-char uppercase monospace/tabular input)          |                     |
|                     |                                                       |                     |
|                     |   [!] Error state example:                            |                     |
|                     |   Room "XYZ999" was not found. Check the code again.  |                     |
|                     |                                                       |                     |
|                     |   [          Join Room Lobby ->          ]            |                     |
|                     |                                                       |                     |
|                     |   --------------------------------------------------  |                     |
|                     |   Quick Test Demo Codes:                              |                     |
|                     |   [ MND482 (UNO 2v2) ] [ QUIZ99 ] [ CHSS10 ]          |                     |
|                     +-------------------------------------------------------+                     |
+---------------------------------------------------------------------------------------------------+
```

---

## 9. Multiplayer Lobby

**Layout Goal:** Unmistakable room code card with instant Copy + Toast feedback, clear player/team seat status, simulated bot control, and explicit Start Match trigger.

```text
+---------------------------------------------------------------------------------------------------+
| <- Leave Room                 UNO 2v2 TEAM MODE • LOBBY                     [Waiting: 3/4 Ready]  |
+---------------------------------------------------------------------------------------------------+
| +-----------------------------------------------------------------------------------------------+ |
| | ROOM CODE (tabular-nums)                                                                      | |
| |   M N D 4 8 2           [ Copy Code ]   (Shows Toast: "Room code MND482 copied")              | |
| | Share this code with friends. Simulated peers can also fill empty seats for instant testing.  | |
| +-----------------------------------------------------------------------------------------------+ |
|                                                                                                   |
| PLAYERS & TEAMS (2-col on Desktop)                        MATCH SETTINGS                          |
| +-----------------------------------------------------+  +--------------------------------------+ |
| | TEAM A                                              |  | Game:       UNO 2v2 Team Mode        | |
| | +-------------------------------------------------+ |  | Turn Limit: 30s per turn             | |
| | | [Av] Player-4821 (You • Host)        [ READY ]  | |  | Target:     First to 0 cards         | |
| | +-------------------------------------------------+ |  | Mode:       Simulated Local Room     | |
| | +-------------------------------------------------+ |  |                                      | |
| | | [Av] Sora-309 (Partner Bot)          [ READY ]  | |  | ------------------------------------ | |
| | +-------------------------------------------------+ |  | [ Toggle Ready (Ready ✓) ]           | |
| |                                                     |  | [ + Fill Empty Seats (Bots) ]        | |
| | TEAM B                                              |  | [ Start Match -> ]                   | |
| | +-------------------------------------------------+ |  | (Enabled once >=1 seat per side rdy) | |
| | | [Av] Kai-714 (Opponent Bot)          [ READY ]  | |  +--------------------------------------+ |
| | +-------------------------------------------------+ |                                           |
| | +-------------------------------------------------+ |                                           |
| | | [ + Empty Seat ]   [ Add Simulated Player ]     | |                                           |
| | +-------------------------------------------------+ |                                           |
| +-----------------------------------------------------+                                           |
+---------------------------------------------------------------------------------------------------+
```

---

## 10. Guest Profile

**Layout Goal:** Instant no-login identity editing (username + SVG avatar picker), honest `localStorage` persistence notice, clean metric tiles, history log, and achievement gallery.

```text
+---------------------------------------------------------------------------------------------------+
| [SVG] MINDORA      Home   Games   Brain Training   Multiplayer   Leaderboard   Profile*  [Guest]  |
+---------------------------------------------------------------------------------------------------+
| [i] Guest Mode Notice: Progress is saved locally in this browser. Clearing browser site data or   |
|     switching devices will reset local progress until cloud sync is enabled.                      |
|                                                                                                   |
| +-----------------------------------------------------------------------------------------------+ |
| | [ Large SVG Avatar ]   Username: [ Player-4821      ]  [ Save ]     ID: #GST-4821   [Settings]| |
| |                        Level 3 • Tactician                          XP: [========----] 340/500| |
| | Choose Avatar:  (o)[Av1] ( )[Av2] ( )[Av3] ( )[Av4] ( )[Av5] ( )[Av6] ( )[Av7] ( )[Av8]       | |
| +-----------------------------------------------------------------------------------------------+ |
|                                                                                                   |
| CAREER STATS (4 crisp cards, tabular-nums)                                                        |
| +--------------------+ +--------------------+ +--------------------+ +--------------------------+ |
| | TOTAL GAMES        | | WINS               | | WIN RATE           | | BEST STREAK              | |
| | 28                 | | 19                 | | 67.8%              | | 6 Days                   | |
| +--------------------+ +--------------------+ +--------------------+ +--------------------------+ |
|                                                                                                   |
| +---------------------------------------------+  +----------------------------------------------+ |
| | RECENT GAME HISTORY                         |  | ACHIEVEMENTS (4 / 12 Unlocked)               | |
| | • Sudoku (Medium)  • Win   • +65 XP  • 12m  |  | [✓] First Step       [✓] Check & Mate        | |
| | • UNO 2v2          • Win   • +80 XP  • 1h   |  | [✓] 3-Day Streak     [✓] UNO Tactician       | |
| | • Quiz Battle      • #2    • +40 XP  • 3h   |  | [ ] Sudoku Master    [ ] 100% Math Sprint    | |
| | • Math Challenge   • 1,240 • +55 XP  • 1d   |  | [ ] Room Host        [ ] Century Club        | |
| +---------------------------------------------+  +----------------------------------------------+ |
+---------------------------------------------------------------------------------------------------+
```

---

## 11. Leaderboard

**Layout Goal:** Editorial Top 3 podium (flat, sharp borders, no tacky trophy gradients), filterable timeframe & per-game dropdown, and pinned Guest Rank card.

```text
+---------------------------------------------------------------------------------------------------+
| [SVG] MINDORA      Home   Games   Brain Training   Multiplayer   Leaderboard*  Profile   [Guest]  |
+---------------------------------------------------------------------------------------------------+
| LEADERBOARD                                                                                       |
| Compare top XP earners across Global, Weekly, and Daily rankings or filter by individual game.    |
|                                                                                                   |
| [ Global ]  [ Weekly ]  [ Daily ]                          Filter by Game: [ All Games         v ]|
|                                                                                                   |
| TOP 3 PODIUM (Asymmetric elevation)                                                               |
|       +-------------------------+   +-----------------------------+   +-------------------------+ |
|       | #2  [Av] Nadia-902      |   | #1  [Av] Kenji-108  (Navy)  |   | #3  [Av]Tariq-514       | |
|       | Lv.12 • 4,820 XP        |   | Lv.15 • 5,940 XP            |   | Lv.11 • 4,310 XP        | |
|       | Win Rate: 76%           |   | Win Rate: 82%               |   | Win Rate: 71%           | |
|       +-------------------------+   +-----------------------------+   +-------------------------+ |
|                                                                                                   |
| YOUR CURRENT POSITION (Highlighted Guest Row)                                                     |
| +-----------------------------------------------------------------------------------------------+ |
| | #24   [Av] Player-4821 (You)         Lv.3            67.8% Win Rate           340 XP          | |
| +-----------------------------------------------------------------------------------------------+ |
|                                                                                                   |
| STANDINGS (tabular-nums)                                                                          |
| +-----------------------------------------------------------------------------------------------+ |
| | #4   [Av] Elena-330                  Lv.10           69.2%                    3,920 XP        | |
| | #5   [Av] Raka-881                   Lv.9            65.0%                    3,610 XP        | |
| | #6   [Av] Mira-204                   Lv.9            63.4%                    3,490 XP        | |
| | ...                                                                                           | |
| +-----------------------------------------------------------------------------------------------+ |
+---------------------------------------------------------------------------------------------------+
```

---

## 12. Gameplay — Chess

**Layout Goal:** Focus-first 56px top bar, high-contrast 8x8 board with crisp coordinates, dual player clocks (`tabular-nums`), captured pieces tray, and algebraic move log.

```text
+---------------------------------------------------------------------------------------------------+
| <- Back    Chess • Solo vs Tactician Bot          [ Turn: White ]         [ ? Rules ] [Settings]  |
+---------------------------------------------------------------------------------------------------+
|                                                                                                   |
|  +-------------------------------------------+   +----------------------------------------------+ |
|  | [Av] Mindora Bot (Black)   [P][N]   09:42 |   | MOVE HISTORY (tabular-nums)                  | |
|  +-------------------------------------------+   |  1.  e4       e5                             | |
|  8 | r | n | b | q | k | b | n | r |             |  2.  Nf3      Nc6                            | |
|  7 | p | p | p | p |   | p | p | p |             |  3.  Bb5      a6                             | |
|  6 |   |   |   |   |   |   |   |   |             |  4.  Ba4      Nf6                            | |
|  5 |   |   |   |   | p |   |   |   |             |  5.  O-O      ...                            | |
|  4 |   |   |   |   | P |   |   |   |             |                                              | |
|  3 |   |   |   |   |   | N |   |   |             |  STATUS: White to move                       | |
|  2 | P | P | P | P |   | P | P | P |             |  ------------------------------------------  | |
|  1 | R | N | B | Q | K | B |   | R |             |  [ Undo Move ]   [ Offer Draw ]  [ Resign ]  | |
|      a   b   c   d   e   f   g   h               |  [ New Match ]                               | |
|  +-------------------------------------------+   +----------------------------------------------+ |
|  | [Av] Player-4821 (White)   [p]      09:55 |                                                    |
|  +-------------------------------------------+                                                    |
+---------------------------------------------------------------------------------------------------+
```

*Mobile adaptation:* Opponent bar -> Square `100vw - 24px` board -> Player bar -> Compact collapsible Move Strip + Action bar (`Undo`, `Draw`, `Resign`).

---

## 13. Gameplay — UNO 2v2 Team Mode

**Layout Goal:** Spatial tabletop clarity for 4 seats (2 teams), central draw/discard deck with active color pill, player hand with hover-lift cards, prominent UNO callout, and Wild Color modal.

```text
+---------------------------------------------------------------------------------------------------+
| <- Back    UNO 2v2 Team Mode     [ Team A: 1 — Team B: 0 ]    [Active: Blue]    [ ? ]  [Settings] |
+---------------------------------------------------------------------------------------------------+
|                                  +-------------------------------+                                |
|                                  | [Av] Sora-309 (Team A Ally)   |                                |
|                                  | Cards: 4      [ ][ ][ ][ ]    |                                |
|                                  +-------------------------------+                                |
|                                                                                                   |
|  +-----------------------+       +-------------------------------+       +----------------------+ |
|  | [Av] Kai-714 (Team B) |       |  +---------+     +---------+  |       | [Av] Leo-220 (Team B)| |
|  | Cards: 5              |       |  |  DRAW   |     | DISCARD |  |       | Cards: 3             | |
|  | [Status: Waiting]     |       |  |  DECK   |  -> |  [ 7 ]  |  |       | [* ACTIVE TURN *]    | |
|  +-----------------------+       |  |  (38)   |     |  BLUE   |  |       +----------------------+ |
|                                  |  +---------+     +---------+  |                                |
|                                  |  Direction: Clockwise (↻)     |                                |
|                                  +-------------------------------+                                |
|                                                                                                   |
|  +----------------------------------------------------------------------------------------------+ |
|  | YOUR HAND (Team A • Player-4821)                                           [   U N O !   ]   | |
|  |   +-------+  +-------+  +-------+  +-------+  +-------+  +-------+                           | |
|  |   | Blue  |  | Blue  |  | +2    |  | Wild  |  | Red   |  | Skip  |  <- Playable cards lift   | |
|  |   |   4   |  |  Rev  |  | Blue  |  |  [*]  |  |   9   |  | Green |     slightly on hover     | |
|  |   +-------+  +-------+  +-------+  +-------+  +-------+  +-------+                           | |
|  +----------------------------------------------------------------------------------------------+ |
+---------------------------------------------------------------------------------------------------+
```

**Wild Color Picker Modal (triggered when Wild / Wild+4 is played):**
```text
+-----------------------------------+
| CHOOSE ACTIVE COLOR               |
|  +-------------+ +-------------+  |
|  |  RED (R)    | |  BLUE (B)   |  |
|  +-------------+ +-------------+  |
|  +-------------+ +-------------+  |
|  |  YELLOW (Y) | |  GREEN (G)  |  |
|  +-------------+ +-------------+  |
+-----------------------------------+
```

---

## 14. Gameplay — Sudoku

**Layout Goal:** Precision 9x9 grid with thicker 3x3 subgrid borders, cell/row/col/matching-digit highlights, pencil-mark Notes mode, 1–9 keypad with remaining counts, and Pause cover.

```text
+---------------------------------------------------------------------------------------------------+
| <- Back    Sudoku • [Easy | Medium* | Hard]    Mistakes: 1/3    04:18 (tab.)   [Pause] [?] [Set]  |
+---------------------------------------------------------------------------------------------------+
|                                                                                                   |
|  +===================================+   +------------------------------------------------------+ |
|  || 5 | 3 | . || . | 7 | . || . | . ||   | UTILITIES                                            | |
|  || 6 | . | . || 1 | 9 | 5 || . | . ||   |  [ Undo ]   [ Redo ]   [ Erase ]   [ Notes: OFF ]    | |
|  || . | 9 | 8 || . | . | . || . | 6 ||   |  [ Hint (2 left) ]                                  | |
|  +===================================+   |                                                      | |
|  || 8 | . | . || . | 6 | . || . | . ||   | NUMBER PAD (Remaining count per digit in sub-label)  | |
|  || 4 | . | . || 8 |[5]| 3 || . | . ||   |  +-------+   +-------+   +-------+                  | |
|  || 7 | . | . || . | 2 | . || . | . ||   |  |   1   |   |   2   |   |   3   |                  | |
|  +===================================+   |  | (6)   |   | (7)   |   | (5)   |                  | |
|  || . | 6 | . || . | . | . || 2 | 8 ||   |  +-------+   +-------+   +-------+                  | |
|  || . | . | . || 4 | 1 | 9 || . | . ||   |  |   4   |   |   5   |   |   6   |                  | |
|  || . | . | . || . | 8 | . || . | 7 ||   |  | (5)   |   | (4)   |   | (6)   |                  | |
|  +===================================+   |  +-------+   +-------+   +-------+                  | |
|  (2.5px #20233A borders per 3x3 block;   |  |   7   |   |   8   |   |   9   |                  | |
|   matching digits e.g. '5' highlighted)  |  | (5)   |   | (4)   |   | (6)   |                  | |
|                                          |  +-------+   +-------+   +-------+                  | |
|                                          |  [ Restart Puzzle ]                                  | |
|                                          +------------------------------------------------------+ |
+---------------------------------------------------------------------------------------------------+
```

---

## 15. Gameplay — Ludo

**Layout Goal:** Clean geometric 15x15 Ludo board with 4 flat-colored corner yards, clear star safe cells, 4-player status dock, and tactile interactive dice tray.

```text
+---------------------------------------------------------------------------------------------------+
| <- Back    Ludo • 4 Players                      [ Turn: Player-4821 (Navy) ]    [ ? ] [Settings] |
+---------------------------------------------------------------------------------------------------+
|                                                                                                   |
|  +-------------+-------+-------------+   +------------------------------------------------------+ |
|  |             | . | . |             |   | PLAYERS                                              | |
|  |  NAVY YARD  | . | . | TEAL YARD   |   | * [Av] Player-4821 (You)    Navy   • 1/4 Home        | |
|  |  (●)(●)     | * | . |     (●)(●)  |   |   [Av] Sora-309 (Bot)       Teal   • 0/4 Home        | |
|  |  (●)(●)     | . | . |     (●)(●)  |   |   [Av] Kai-714 (Bot)        Yellow • 2/4 Home        | |
|  +-------------+-------+-------------+   |   [Av] Leo-220 (Bot)        Pink   • 0/4 Home        | |
|  | . | * | . |  HOME   | . | . | . | |   +------------------------------------------------------+ |
|  | . | . | . |  GOAL   | . | . | . | |                                                          | |
|  | . | . | . |  ▲ ◄ ▼  | . | * | . | |   +------------------------------------------------------+ |
|  +-------------+-------+-------------+   | DICE & TURN LOG                                      | |
|  |             | . | . |             |   |      +---------+                                     | |
|  |  PINK YARD  | . | * | YELLOW YARD |   |      |  •   •  |    [ Roll Dice ]                    | |
|  |  (●)(●)     | . | . |     (●)(●)  |   |      |    •    |    Rolled 5 — tap glowing token!    | |
|  |  (●)(●)     | . | . |     (●)(●)  |   |      |  •   •  |                                     | |
|  +-------------+-------+-------------+   |      +---------+                                     | |
|                                          +------------------------------------------------------+ |
+---------------------------------------------------------------------------------------------------+
```

---

## 16. Gameplay — Math Challenge

**Layout Goal:** Distraction-free high-legibility arithmetic arena with tabular countdown bar, large equation typography, 2x2 tactile choices (`1–4` hotkeys), and real-time streak/accuracy HUD.

```text
+---------------------------------------------------------------------------------------------------+
| <- Back    Math Challenge • Sprint Mode          [ Difficulty: Medium ]          [ ? ] [Settings] |
+---------------------------------------------------------------------------------------------------+
|                                                                                                   |
|                     +-------------------------------------------------------+                     |
|                     | SCORE: 1,240    STREAK: x4    ACC: 94%    TIME: 00:38 |                     |
|                     | [==========================------------]  (Countdown) |                     |
|                     +-------------------------------------------------------+                     |
|                                                                                                   |
|                     +-------------------------------------------------------+                     |
|                     | QUESTION 14                                           |                     |
|                     |                                                       |                     |
|                     |                  48 x 7 - 19 = ?                      |                     |
|                     |                                                       |                     |
|                     +-------------------------------------------------------+                     |
|                                                                                                   |
|                     +-------------------------+   +-------------------------+                     |
|                     | [1]        317          |   | [2]        327          |                     |
|                     +-------------------------+   +-------------------------+                     |
|                     +-------------------------+   +-------------------------+                     |
|                     | [3]        297          |   | [4]        307          |                     |
|                     +-------------------------+   +-------------------------+                     |
|                                                                                                   |
+---------------------------------------------------------------------------------------------------+
```

---

## 17. Gameplay — Quiz Battle

**Layout Goal:** Clear question stage with 4 tactile answer buttons, timed countdown ring/bar, simulated opponent pick badges after lock-in, and live dynamic leaderboard sidebar.

```text
+---------------------------------------------------------------------------------------------------+
| <- Back    Quiz Battle • Round 4 / 10            [ Timer: 07s (tabular) ]        [ ? ] [Settings] |
+---------------------------------------------------------------------------------------------------+
|                                                                                                   |
|  +-----------------------------------------------+   +------------------------------------------+ |
|  | CATEGORY: LOGIC & SCIENCE                     |   | LIVE SCOREBOARD                          | |
|  | [====================-----------] 07s         |   |                                          | |
|  |                                               |   | 1. [Av] Player-4821 (You)       680 pts  | |
|  | Which geometric shape always has interior     |   | 2. [Av] Nadia-902 (Sim)         610 pts  | |
|  | angles summing to exactly 360 degrees?        |   | 3. [Av] Kian-112 (Sim)          540 pts  | |
|  |                                               |   | 4. [Av] Mira-204 (Sim)          420 pts  | |
|  +-----------------------------------------------+   +------------------------------------------+ |
|                                                                                                   |
|  +-----------------------------------------------+   +------------------------------------------+ |
|  | [A] Pentagon                                  |   | ROUND STATUS                             | |
|  +-----------------------------------------------+   | Lock in fast for up to +150 speed bonus. | |
|  | [B] Quadrilateral (Selected ✓)       [Av][Av] |   | Simulated players answer in real time.   | |
|  +-----------------------------------------------+   +------------------------------------------+ |
|  | [C] Hexagon                                   |                                                |
|  +-----------------------------------------------+                                                |
|  | [D] Triangle                                  |                                                |
|  +-----------------------------------------------+                                                |
+---------------------------------------------------------------------------------------------------+
```

---

## 18. Game & Match Result Screen

**Layout Goal:** Adaptive completion card serving both Solo/Brain Training outcomes and Multiplayer Match standings, showing clear XP gain, level bar, stats, and frictionless replay/exit paths.

```text
+---------------------------------------------------------------------------------------------------+
| <- Back to Hub                      MATCH COMPLETE                                   [ Leaderboard]|
+---------------------------------------------------------------------------------------------------+
|                                                                                                   |
|                     +-------------------------------------------------------+                     |
|                     |           [ Geometric Trophy / Emblem SVG ]           |                     |
|                     |                                                       |                     |
|                     |               VICTORY — TEAM A WINS!                  |                     |
|                     |         UNO 2v2 Team Mode • Match #MND-904            |                     |
|                     |                                                       |                     |
|                     |  +--------------+ +--------------+ +---------------+  |                     |
|                     |  | FINAL SCORE  | | ROUNDS / TIME| | XP EARNED     |  |                     |
|                     |  |    500 pts   | |    06:12     | |    +85 XP     |  |                     |
|                     |  +--------------+ +--------------+ +---------------+  |                     |
|                     |                                                       |                     |
|                     |  LEVEL PROGRESS: Lv.3 -> [=============---] 425/500   |                     |
|                     |                                                       |                     |
|                     |  MATCH STANDINGS (Shown for Multiplayer; hidden Solo) |                     |
|                     |  #1 [Av] Player-4821 & Sora-309 (Team A)   500 pts    |                     |
|                     |  #2 [Av] Kai-714 & Leo-220 (Team B)        180 pts    |                     |
|                     |                                                       |                     |
|                     |  [ Rematch / Play Again ]     [ Back to Hub ]         |                     |
|                     +-------------------------------------------------------+                     |
+---------------------------------------------------------------------------------------------------+
```

---

## 19. Supplemental Reference: Global Overlays & Edge States

To guarantee zero dead buttons and consistent visual craft across all 18 screens:

| Component / Overlay | Structural Anatomy | Trigger Points |
| :--- | :--- | :--- |
| **Game Instructions Modal (`?`)** | Title + Mode Badge -> 3-step visual rules summary -> Keyboard shortcuts (if any) -> `[ Close ]` / `[ Play Now ]`. | Any Game Card `?` button + Gameplay Top Bar `?`. |
| **Pause Overlay (Sudoku / Timed)** | Blurred/opaque `#FFFFFF` card over concealed puzzle board -> Elapsed time + Mistakes (`tabular-nums`) -> `[ Resume ]`, `[ Restart ]`, `[ Quit ]`. | Gameplay Top Bar `Pause` button or `Esc` / `P` key. |
| **Destructive Confirmation Modal** | Warning icon (solid geometric) -> Plain explanation (`Leave match?` / `Reset local progress?`) -> `[ Cancel ]` + `[ Confirm ]` (Danger red). | Back button during active match; Reset button in Settings. |
| **Toast Notification Stack** | Top-right (Desktop) / Top-center above nav (Mobile), `1.5px` crisp border + 4px left accent bar -> Message + optional Undo/Close -> auto-dismiss `3200ms`. | Copy Room Code, Save Profile, Achievement Unlocked, Invalid Code. |
| **Loading Skeleton** | Flat `#EEF1F7` geometric pulse blocks matching exact Card/Row geometry (zero flashy rainbow shimmer). | Simulated matchmaking queue, initial route hydration. |
