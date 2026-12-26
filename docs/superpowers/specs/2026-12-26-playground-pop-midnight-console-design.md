# MINDORA Visual Redesign v2 — Playground Pop × Midnight Console

**Date:** 2026-12-26  
**Branch:** `feat/warm-tabletop-redesign-qa` (preserves all Phase 1 QA/engine/progression fixes & 43 Vitest tests)  
**Status:** Design Spec — Awaiting User Sign-Off

---

## 1. Problem & Goal

Phase 1 hardened all 21 MINDORA games, progression math, and shell reliability (43/43 tests green), but the visual layer ("Warm Tabletop Club") failed user review for three specific reasons:
1. **Visual inconsistency:** 12 AI-generated gouache game covers sat side-by-side with 9 flat thick-brown-outline SVGs and 12 kiddie-stroke animal avatars.
2. **AI-template fatigue:** Cream parchment (`#F6F1E7`), `Fraunces` editorial serif, forest green (`#1E4D3B`), and a tall `"Pull up a chair"` marketing hero looked like a recognizable AI template and pushed actual games below the fold.
3. **Single rigid mood:** No dark mode for longer or evening play sessions.

**v2 Goal:** Overhaul MINDORA's entire visual identity, layout, artwork pipeline, and micro-interactions into a **100%-consistent, game-first consumer arcade**:
- **Default Theme — Playground Pop (Light):** Crisp cool-snow daylight canvas, pure white tactile cards with physical pressed depth, vibrant Nintendo/Poki/NYT Games energy, search bar + Daily Warmup + games immediately visible above the fold.
- **Toggle Theme — Midnight Console (Dark):** Instant 1-click switch in the Navbar (and Settings) to a matte obsidian-slate console (`#0C1018` / `#141A26`) accented with warm console gold (`#F5A623`) and emerald (`#34D399`) — zero generic AI neon cyan-purple glassmorphism.
- **100% Unified Studio 3D Tactile Art Engine (36 WebP Assets):** Every single one of the **21 game covers**, **12 mascot avatars**, **2 spot illustrations**, and **1 Home multi-game hero diorama** is generated from **one single deterministic 2× HiDPI studio 3D rendering pipeline** (Playwright Chromium + Pillow Lanczos WebP). Zero hybrid styles, zero outline clash, zero broken/AI-garbled text.
- **Zero QA Regression:** All 11 gameplay/engine/shell/progression bug fixes and all 43 existing Vitest tests remain intact, plus new unit & browser QA tests covering dual-theme switching, navbar search, and all 36 assets.

---

## 2. Visual Design System & Dual-Theme Tokens

### 2.1 Typography
Replace `Fraunces` + `DM Sans` in `index.html` and `src/styles/tokens.css` with:
- **Display & Headings (`--font-display`):** `'Outfit', system-ui, -apple-system, sans-serif` (weights 600, 700, 800) — energetic, modern geometric gaming voice.
- **Body & Controls (`--font-body`):** `'Inter', system-ui, -apple-system, sans-serif` (weights 400, 500, 600, 700) — ultra-legible UI text with `font-variant-numeric: tabular-nums` for XP, timers, ranks, and puzzle grids.

### 2.2 Color Tokens (`:root` / `[data-theme="light"]` vs `[data-theme="dark"]`)

| Token | Playground Pop (`light`, default) | Midnight Console (`dark`) | Usage |
|---|---|---|---|
| `--bg-canvas` | `#F4F7FB` | `#0C1018` | Page background |
| `--bg-surface` | `#FFFFFF` | `#141A26` | Cards, panels, modals |
| `--bg-elevated` | `#F8FAFC` | `#1B2335` | Nested controls, pills, search input |
| `--bg-subtle` | `#EEF2F7` | `#101521` | Recesses, board trays, code pills |
| `--ink-primary` | `#0F172A` | `#F8FAFC` | Headings & primary copy (> 13:1) |
| `--ink-secondary` | `#475569` | `#94A3B8` | Subtitles, metadata (> 6.5:1) |
| `--ink-muted` | `#64748B` | `#64748B` | Minor captions |
| `--border-subtle` | `#E2E8F0` | `#232D42` | Card frames & hairlines |
| `--border-strong` | `#CBD5E1` | `#334155` | Hover borders, inputs |
| `--brand-primary` | `#2563EB` | `#F5A623` | Primary CTA, active tab, focus ring |
| `--brand-primary-hover` | `#1D4ED8` | `#E09112` | Primary hover |
| `--brand-on-primary` | `#FFFFFF` | `#0C1018` | Text on primary CTA |
| `--brand-accent` | `#FACC15` | `#34D399` | Tactile highlight CTA / XP emphasis |
| `--brand-accent-shadow` | `#CA8A04` | `#059669` | Tactile button bottom bevel |
| `--status-success` | `#16A34A` | `#34D399` | Wins, solved states |
| `--status-danger` | `#DC2626` | `#F87171` | Losses, reset actions |
| `--card-depth-shadow` | `0 4px 0 #E2E8F0` | `0 4px 0 #090C12` | Tactile card resting depth |
| `--card-hover-shadow` | `0 14px 28px rgba(15, 23, 42, 0.12)` | `0 16px 32px rgba(0, 0, 0, 0.48)` | Card hover elevation |

### 2.3 Game Arena Dual-Theme Adaptation (`src/styles/games.css`)
Every interactive board adapts cleanly in both Light and Dark themes (and respects `[data-contrast="high"]`):
- **Chess:** Light uses crisp Sky Ivory (`#EFF6FF`) & Periwinkle Slate (`#93C5FD`) with Sunburst highlight (`#FDE047`); Dark uses Steel Silver (`#CBD5E1`) & Matte Slate (`#475569`) with Warm Gold highlight (`#F5A623`).
- **UNO / UNO 2v2:** Light uses vivid Royal Ocean Felt gradient (`#0EA5E9` → `#2563EB`); Dark uses rich Emerald Velvet (`#14533D` → `#0B2E22`). Wild color picker retains explicit `--c` fills.
- **Sudoku / Ludo / Checkers / Connect Four / Tic-Tac-Toe / Brain Drills:** Surface panels, cells, highlight borders, and Reaction Test high-contrast states (`#1E293B` waiting → `#FACC15` / `#F5A623` go signal) maintain WCAG AA contrast in both themes.

### 2.4 Theme Persistence & Switching
- Extend `DEFAULT_SETTINGS` in `src/services/storage.js` with `theme: 'light'` (`'light' | 'dark'`).
- `applySettingsToDocument()` sets `document.documentElement.setAttribute('data-theme', settings.theme === 'dark' ? 'dark' : 'light')` and updates `<meta name="theme-color">` dynamically (`#F4F7FB` vs `#0C1018`).
- Add a clean **Theme Toggle button** (`#navbar-theme-toggle`) directly in `src/components/navbar.js` (Sun icon when dark, Moon icon when light, `aria-pressed`, keyboard focusable, accessible label) wired globally in `src/main.js` so switching works instantaneously on every route including active pages and updates both Settings switch state & header icon.
- Add a synchronized **Midnight Console (Dark Mode)** switch row at the top of `src/pages/settings.js`.

---

## 3. 100% Unified Studio 3D Tactile Art Pipeline (36 WebP Assets)

To permanently eliminate hybrid art inconsistency and quota bottlenecks, all 36 raster assets are produced by a single deterministic Python Playwright + Pillow build script (`scripts/generate_studio_assets.py`):
- **Rendering technique:** Every asset is authored as high-detail studio SVG/HTML scenes with multi-stop radial/linear 3D lighting, specular gloss highlights, ambient occlusion shadows (`feDropShadow`), 3D extruded bevel skirts on boards/tiles/keycaps/cards, crisp perspective geometry, and subtle ambient radial bokeh.
- **Supersampling & Compression:** Rendered in headless Chrome at **2× HiDPI** (`1280×720` for covers/hero, `512×512` for avatars, `480×320` / `256×256` for spot art), downsampled via Pillow `Image.Resampling.LANCZOS` and encoded as high-quality WebP (`quality=90`, `method=6`) well inside strict performance budgets (`≤ 80 KB` covers, `≤ 40 KB` avatars).
- **Dual-Theme Compatibility:** Every cover has a self-contained saturated studio backdrop with crisp specular lighting and dark/white contrast framing so it pops identically on both Playground Pop white cards and Midnight Console obsidian frames.

### Asset Inventory (36 Total)
1. **21 Bespoke Game Covers (`public/assets/games/<id>.webp`, `640×360`):**
   - **Board (5):** `chess` (isometric plinth + sculpted white King & gold Knight), `ludo` (3D beveled 4-quadrant board + glossy domed pawns + tilted 3D die), `checkers` (angled wood/cobalt grid + ridged stacked crimson/ivory crowned kings), `connect-four` (standing 3D blue rack + glossy red/gold discs + glowing 4-in-a-row win), `tic-tac-toe` (tactile 3×3 tile pad + sculpted glowing coral `X` & emerald `O` with winning bar).
   - **Cards (2):** `uno` (fanned 3-card classic deck `7`, `+2`, `↺` with curved white ovals), `uno-2v2` (distinct split 4-card duo team hand with glowing `2v2` golden shield emblem).
   - **Logic (5):** `sudoku` (tilted molded 3×3 block with crisp numerals `1–9` & golden focus cell), `number-sequence` (floating glowing sequence cubes `2 → 4 → 8 → 16 → ?` on stepped track), `word-scramble` (sculpted 3D scrabble/arcade letter tiles `M I N D` mid-shuffle with motion arc), `shape-rotation` (3D isometric colorful polyomino blocks + curved rotation arrow badge), `spot-difference` (split dual mini-scenes with gleaming magnifying loupe highlighting the hidden difference).
   - **Brain (6):** `math-challenge` (`12 × 8 = 96` dark readout + extruded tactile `+`, `×`, `=` keys), `iq-logic` (3×3 geometric pattern matrix with glowing golden `?` cube), `memory-match` (fanned tactile flip cards revealing matched radiant star emblems + green check spark), `visual-search` (clean icon tile grid with golden spotlight ring locking onto the odd target), `attention-challenge` (layered vibrant Stroop color-word tiles `BLUE` / `GOLD` with focus reticle), `reaction-test` (glossy studio chronometer pad transitioning to sunburst gold + lightning bolt `186 ms`).
   - **Arena / Versus (3):** `quiz-battle` (glowing studio `?` buzzer orb + 4 colored answer bars with `B ✓`), `memory-battle` (twin opposing card trays with glowing `VS` bolt medallion), `typing-race` (sculpted mechanical `M I N D` keycaps + yellow progress bar + `84 WPM` readout clear of corner badges).
2. **12 Collectible 3D Mascot Avatars (`public/assets/avatars/avatar-01.webp` … `avatar-12.webp`, `256×256`):**
   - `avatar-01` **Fox Tactician** (warm orange gradient, cream cheeks, clever eyes, glossy catchlights)
   - `avatar-02` **Owl Scholar** (emerald gradient, feathered tufts, golden round spectacles)
   - `avatar-03` **Ginger Cat** (indigo gradient, rosy cheeks, tiny gold crown, whiskers)
   - `avatar-04` **Shiba Sprinter** (amber-coral gradient, athletic headband, happy grin)
   - `avatar-05` **Bear Keeper** (cobalt gradient, round plush ears, warm muzzle, cozy scarf)
   - `avatar-06` **Rabbit Solver** (rose-pink gradient, tall curved ears, bright eyes)
   - `avatar-07` **Penguin Ace** (cyan-sky gradient, glossy beak, red pilot scarf)
   - `avatar-08` **Red Panda** (terracotta-gold gradient, dark eye mask, striped cheek tufts)
   - `avatar-09` **Zen Frog** (mint-teal gradient, big expressive eyes, serene smile & leaf badge)
   - `avatar-10` **Otter Builder** (ocean-blue gradient, tiny whiskers, miniature hard-hat/visor)
   - `avatar-11` **Stag Scout** (forest-emerald gradient, sculpted golden antlers, noble look)
   - `avatar-12` **Chill Capybara** (sunlit-orange gradient, zen half-closed eyes, tiny yuzu citrus perched on head!)
3. **3 Supporting Studio Illustrations (`public/assets/illustrations/`):**
   - `hero-diorama.webp` (`640×380`) — Multi-game floating tabletop cluster (sculpted Chess King + fanned UNO cards + 3×3 Sudoku tile + 3D Ludo die) used in the Home top banner.
   - `victory.webp` (`256×256`) — Gleaming 3D gold trophy cup with floating confetti stars.
   - `empty-table.webp` (`480×320`) — Clean minimal tabletop tray with single dice & magnifying glass for empty search/history states.

---

## 4. Layout, Navigation & Micro-Interaction Overhaul

### 4.1 Navbar (`src/components/navbar.js`)
- Brand mark: Crisp 4-tile vibrant 3D MINDORA icon (switches cleanly in dark mode to gilded obsidian hex crest via CSS custom properties / `<svg>` classes).
- **Inline Quick Search form** (`#navbar-search-form`) on desktop: typing and pressing Enter routes straight to `#/games?q=<query>` (and updates live if already on `#/games`).
- **5 Non-Duplicate Desktop Links:** `Home`, `Games`, `Brain Training`, `Arena`, `Leaderboard` (preserves existing QA contract & test assertions).
- Right controls: **Sun/Moon Theme Toggle** (`#navbar-theme-toggle`), **Player Pill** (avatar + username + Lv.), and **Settings** button.

### 4.2 Game-First Home Page (`src/pages/home.js`)
- **Compact Top Strip (2 columns desktop, 1 column mobile):**
  - Left: Vibrant Cobalt (Light) / Obsidian Spotlight (Dark) banner with punchy copy (`Pick a game. Play in one tap.`), `Quick Play Chess` sunburst button, `Surprise Me` (`#home-surprise-btn`), and `hero-diorama.webp`.
  - Right: Compact interactive **Today's 30-Sec Warmup** 3×3 Sudoku card (`#hero-mini-target`, `[data-mini-choice]`) with instant visual celebration & `Open Daily Challenge` link.
- **Interactive Category Shortcut Strip:** Clean pill tabs (`All 21`, `Board Classics`, `Card Tables`, `Logic Puzzles`, `Brain Drills`, `2P & Arena`) right above the game rows — clicking filters the featured shelf live OR lets you jump straight into the full Library!
- **Curated 4-Column Shelves:** `Jump Back In` (if played), `Featured Classics`, `Quick Brain Drills`, `Tabletop & Versus`, followed by the streamlined **Your Play Pass** progress & calendar streak card.

### 4.3 Tactile Cards & Micro-Animations (`src/styles/components.css`, `pages.css`)
- Cards feature crisp `16:10` / `16:9` art, resting physical depth (`0 4px 0 var(--border-subtle)`), smooth `translateY(-4px)` hover lift, `scale(1.04)` art zoom, and independent `z-index: 2` `?` Rules button (preserving stretched-link accessibility).
- Tactile primary/accent buttons compress smoothly on `:active` (`translateY(2px)` with collapsed bevel shadow).
- Fast, subtle staggered fade-in (`220ms`) on grid mounts and celebratory pop on Daily Warmup solve / victory modal — all cleanly disabled under `@media (prefers-reduced-motion: reduce)` and `[data-reduced-motion="true"]`.

### 4.4 Secondary Pages Harmonization
- `src/pages/games.js`: Reads `?q=` and `?category=` query params, updates live when using Navbar search, keeps Surprise Me (`#library-surprise-btn`).
- `src/pages/profile.js`: Refreshed 12-avatar collectible grid with crisp active ring and avatar name labels.
- `src/pages/brain-training.js`, `leaderboard.js`, `multiplayer.js`, `play-shell.js`, `static-pages.js`: Updated surfaces, dark-mode contrast, and clean MINDORA brand copy (replacing old "Warm Tabletop Club" copy).

---

## 5. Verification Plan

1. **Automated Unit & Asset Tests (`npm test`):**
   - All 43 existing Vitest tests remain GREEN with zero gameplay/progression regressions.
   - Extend `tests/assets.test.js` to validate all 36 WebP files (including `hero-diorama.webp`) + byte budgets.
   - Extend `tests/ui-pages.test.js` to verify Light/Dark theme persistence (`data-theme`), Navbar theme toggle (`#navbar-theme-toggle`), and Navbar search routing/Games `?q=` filtering.
2. **Production Build (`npm run build`):** Zero Vite warnings/errors.
3. **Headless Chrome Visual & Functional QA (BOTH Themes × Desktop + Mobile):**
   - Capture & visually inspect screenshots of **Playground Pop (Light)** AND **Midnight Console (Dark)** across Home, Games Library (all 21 covers visible!), Chess Arena, UNO 2v2 Arena, Profile (all 12 avatars visible!), and Mobile viewport (`390×844`) — verifying 0 console errors, 0 broken images, 0 text/badge overlap, and crisp contrast.
4. **Standalone Interactive Preview Artifact:**
   - Rebuild the self-contained `mindora_interactive_preview.html` artifact with all 36 base64-inlined WebPs so the user can open and play MINDORA v2 directly in their browser (including clicking the live Light ↔ Dark toggle!).
