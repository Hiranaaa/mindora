# MINDORA — UI/UX Component Specification

> **Project:** MINDORA — Multiplayer Brain & Gaming Platform  
> **Phase:** 3 — Design System & Reusable Component Behavior  
> **Standard:** WCAG 2.1 AA (`>= 4.5:1` text contrast), Keyboard-Navigable, Tactile State Completeness, Zero Dead Controls.

---

## 1. Complete Component State Matrix

Every interactive component in `src/components/` and `src/styles/components.css` implements explicit visual and accessibility states:

| Component | Default | Hover | Active / Pressed | Focus-Visible | Disabled | Loading / Empty / Error |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Primary Tactile Button** | Solid `#253C78`, white ink, `border-bottom: 3px solid #182954`, radius `10px` | `#1E3163` fill | `translateY(2px)`, crisp bottom lip reduction | `2.5px solid #253C78` outer ring + `2px` offset | `#EEF1F7` fill, `#8A90A6` text, `cursor: not-allowed`, no lip | Spinner SVG (`16px`) + `aria-busy="true"` |
| **Secondary Button** | `#FFFFFF` fill, `1.5px solid #E2E6F0`, `border-bottom: 3px solid #D3D8E6` | `#EEF1F7` fill, `#C5CCE0` border | `translateY(2px)` | `2.5px solid #253C78` outline + `2px` offset | `opacity: 0.55`, non-interactive | Inline spinner option |
| **Ghost Button** | Transparent bg, `#20233A` or `#646980` text | `#EEF1F7` bg | `#E2E6F0` bg, `translateY(1px)` | `2.5px solid #253C78` outline | `opacity: 0.45` | — |
| **Danger Button** | `#C93B48` fill, white ink, `border-bottom: 3px solid #962630` | `#B3303C` fill | `translateY(2px)` | `2.5px solid #C93B48` outline | `opacity: 0.5` | — |
| **Game Card** | `#FFFFFF`, `1.5px solid #E2E6F0`, radius `16px`, custom SVG art header | Border `#C5CCE0`, `0 2px 0 rgba(32,35,58,0.05)` | Subtle `translateY(1px)` on card CTA | Ring around interactive links/buttons | — | **Skeleton Card** (`#EEF1F7` static/pulse geometry) |
| **Category Filter Pill** | `#FFFFFF`, `1.5px solid #E2E6F0`, `#646980` text, radius `999px` | `#EEF1F7`, `#20233A` text | `#253C78` solid fill, `#FFFFFF` text (`aria-pressed="true"`) | `2.5px solid #253C78` ring | `opacity: 0.5` | — |
| **Input / Search Field** | `#FFFFFF` or `#EEF1F7`, `1.5px solid #E2E6F0`, radius `10px`, min height `44px` | Border `#C5CCE0` | Border `#253C78`, `#FFFFFF` fill | `2.5px solid #253C78` ring | `#EEF1F7`, `opacity: 0.65` | **Error:** `1.5px solid #C93B48` + `#FDECEE` tint + error message slot (`role="alert"`) |
| **Dropdown Select** | Same surface as Input with crisp chevron SVG | Border `#C5CCE0` | Border `#253C78` | `2.5px solid #253C78` ring | `opacity: 0.65` | — |
| **Modal / Dialog** | `#FFFFFF`, `1.5px solid #E2E6F0`, radius `16px`, crisp backdrop `rgba(32,35,58,0.48)` | — | — | Focus trapped inside dialog; `Esc` closes | — | Supports Confirmation, Rules, Pause, Color Picker variants |
| **Toast Notification** | `#FFFFFF`, `1.5px solid #E2E6F0`, 4px left status bar, radius `12px` | Dismiss `[x]` hover `#EEF1F7` | — | `2.5px solid #253C78` on dismiss | — | Variants: `info` (Navy), `success` (Teal), `warning` (Yellow), `error` (Red); `aria-live="polite"` |

---

## 2. Core Component Specifications

### A. Navigation Shell (`navbar.js` & `bottom-navigation.js`)
- **Desktop Navbar (`>= 1024px`):** `72px` fixed-height sticky bar (`#FFFFFF`, `1px solid #E2E6F0` bottom rule).
  - Left: Brand anchor linking `#/` with custom geometric MINDORA emblem SVG + `Plus Jakarta Sans` weight `800` wordmark.
  - Center: 6 navigation links (`Home`, `Games`, `Brain Training`, `Multiplayer`, `Leaderboard`, `Profile`). Active item uses `--brand-navy-soft` fill + `--brand-navy` bold ink.
  - Right: **Guest Pill** (28px geometric SVG avatar + Guest username + `Lv.X` `tabular-nums` pill) + Settings icon button (`44x44px`).
- **Mobile Bottom Navigation (`320px–767px`):** `64px` fixed bar (`#FFFFFF`, `1.5px solid #E2E6F0` top border, safe-area inset aware).
  - Strictly **5 items**: `Home`, `Games`, `Brain`, `Play` (Multiplayer), `Profile`.
  - Every tab item enforces min-width `56px` and min-height `44px`. Active item displays solid `#253C78` icon stroke + bold label + top `2.5px` indicator notch.
  - Mobile Slim Top Bar (`56px`) provides immediate access to Brand, Leaderboard (`#/leaderboard` trophy icon `44x44px`), and compact Guest Pill (`#/profile`).

### B. Custom Geometric SVG Art System (`game-art.js`)
- Every single one of the **21 catalog titles** renders a dedicated `<svg viewBox="0 0 280 160" aria-hidden="true">` illustration engineered from clean primitives (`rect`, `circle`, `polygon`, `path`, `line`, `text` with `tabular-nums`):
  - **Board Games:** `chess`, `ludo`, `checkers`, `connect-four`, `tic-tac-toe`
  - **Card Games:** `uno`, `uno-2v2`
  - **Logic & Puzzle:** `sudoku`, `number-sequence`, `word-scramble`, `shape-rotation`, `spot-difference`
  - **Brain Training:** `math-challenge`, `iq-logic`, `memory-match`, `visual-search`, `attention-challenge`, `reaction-test`
  - **Multiplayer Mini Games:** `quiz-battle`, `memory-battle`, `typing-race`
- Strictly uses at most **2 accent colors** plus MINDORA canvas/navy neutrals per illustration.
- Includes **12 Geometric Guest Avatars** (`avatar-01` through `avatar-12`) + **State Illustrations** (Empty Search, 404 Missing Tile, Victory Emblem).

### C. Game Card (`game-card.js`)
- Anatomy:
  1. Top Art Frame (`aspect-ratio: 16 / 9`, crisp bottom divider `1px solid #E2E6F0`) housing `getGameArtSvg(game.id)`.
  2. Meta Row: Category Eyebrow (`0.75rem`, uppercase, category accent ink) + Mode Badge (`Solo`, `2P`, `2v2`, `Online`).
  3. Title (`H3`) + single crisp line description (`<= 58` chars for clean card balance).
  4. Footer Row: Difficulty Tag (`Easy` / `Medium` / `Hard`) + `Rules (?)` ghost icon button (`44x44px`) + `Play` tactile primary/secondary button (`>= 44px` height).
- **Zero decorative bloat:** No star ratings, no fake player counts, no glowing borders.

### D. Progression, Room & Lobby Components
- **Geometric Player Avatar:** Circular or `12px`-radius framed SVG badge with optional active-turn indicator ring (`2.5px solid #249FA0`).
- **Profile Card & XP Progress Bar:** Displays level, `tabular-nums` XP ratio (`340 / 500 XP`), solid track `#EEF1F7`, and solid `#253C78` or `#249FA0` fill bar (zero gradient shimmer).
- **Statistic Card:** Compact `#FFFFFF` tile with `1.5px solid #E2E6F0`, eyebrow label, oversized `tabular-nums` metric, and optional delta tag.
- **Achievement Badge:** Crisp geometric medal icon inside a rounded tile; locked badges render cleanly at muted `#EEF1F7` / `#8A90A6` with unlock requirement text.
- **Game Timer:** Monospaced/tabular badge (`04:18`, `tabular-nums`) with subtle warning state (`#FEF7E4` / `#9F6412`) or critical state (`#FDECEE` / `#C93B48`) in final countdown seconds.
- **Room Code Card:** Oversized spaced `tabular-nums` code (`M N D 4 8 2`), crisp dashed/solid `1.5px` frame, and one-click `Copy Code` button triggering a `success` toast.
- **Player Lobby Card:** Seat card with avatar, guest/bot/host label, team badge (where applicable), and explicit `Ready` (`#E8F8F8` + `#167273`) vs `Waiting` (`#EEF1F7` + `#646980`) pill.
- **Loading Skeleton, Empty State & Error State:** Reusable templates with accessible landmarks (`role="status"` / `role="alert"`) and recovery CTAs (`Reset Filters`, `Retry`, `Back to Hub`).

---

## 3. Accessibility & Responsive Guardrails

1. **Keyboard Navigation:** All interactive elements (`button`, `a`, `input`, `select`, custom board tiles) support `Tab` order, `Enter`/`Space` activation, and unmistakable `:focus-visible` (`2.5px solid #253C78`, `outline-offset: 2px`).
2. **Touch Targets:** Minimum `44px x 44px` interactive hit area on every mobile button, filter pill, rules icon, and bottom nav link.
3. **Color-Blind Safe Encoding:** Game mechanics (UNO colors, Sudoku errors, Quiz answers, Ready badges) ALWAYS pair color with text labels, icons, or geometric symbols — never color alone.
4. **Overflow Protection:** `overflow-x: clip` at shell boundaries, flexible grid tracks (`minmax(0, 1fr)`), and horizontal scroll containers confined intentionally inside filter pill strips or curated mobile shelves.
