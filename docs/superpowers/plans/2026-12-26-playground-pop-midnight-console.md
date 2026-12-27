# MINDORA v2 Visual Redesign — Playground Pop × Midnight Console Implementation Plan

> **For agentic workers:** Execute step-by-step with TDD / verification after each task. Preserve all 43 existing QA/engine/shell tests and commit atomic milestones cleanly on `feat/warm-tabletop-redesign-qa`.

**Goal:** Rebuild MINDORA's visual identity, layout, and all 36 visual assets into **Playground Pop** (bright, joyful Nintendo/Poki/NYT Games default) + **Midnight Console** (1-click Dark Mode obsidian-slate with warm gold & emerald accents), with 100% consistent 3D Tactile Studio artwork and smooth micro-interactions while preserving every Phase 1 QA fix.

**Architecture:**
- **Asset Engine (`scripts/generate_studio_assets.py`):** Renders 21 bespoke game covers (`1280×720` → `640×360` WebP), 12 collectible 3D mascot avatars (`512×512` → `256×256` WebP), and 3 studio illustrations (`hero-diorama.webp`, `victory.webp`, `empty-table.webp`) in one 100%-consistent 3D Tactile Diorama visual language via headless Chromium + Pillow Lanczos.
- **Dual-Theme Token Layer (`src/styles/tokens.css`):** `Outfit` + `Inter` typography, `[data-theme="light"]` (Playground Pop) and `[data-theme="dark"]` (Midnight Console) semantic variables, tactile button/card depth, subtle GPU-composited micro-animations disabled under `prefers-reduced-motion` / `[data-reduced-motion="true"]`.
- **Interactive Shell & Pages:** Instant Sun/Moon theme switch + inline quick search in `navbar.js`, ultra-clean Playground Pop `game-card.js` matching user-approved reference, game-first `home.js` with Hero Diorama + 30-Sec Warmup + live category tabs, `games.js` `?q=` filtering, `settings.js` Dark Mode switch, and harmonized dark-mode boards in `games.css`.

---

### Task 1: Generate & Visually Verify All 36 Studio 3D Tactile WebP Assets
- **Files:**
  - Create: `scripts/generate_studio_assets.py`
  - Overwrite/Create: `public/assets/games/*.webp` (21 files), `public/assets/avatars/avatar-01..12.webp` (12 files), `public/assets/illustrations/{hero-diorama,victory,empty-table}.webp` (3 files)
- **Verification:**
  - Every file is RIFF `WEBP`, exact dimensions, within byte budgets (`<= 80 KB` covers/hero, `<= 40 KB` avatars).
  - Render a contact sheet in headless Chrome showing all 21 covers + 12 avatars + 3 spot illustrations and inspect visually via `view_file` to guarantee zero overlaps, zero text clipping, and 100% uniform 3D Tactile quality.

### Task 2: Dual-Theme Design System & Game Board CSS
- **Files:**
  - Modify: `index.html` (load `Outfit` 600–800 & `Inter` 400–800; remove `Fraunces`/`DM Sans`; update `<meta name="theme-color">`, title/description)
  - Modify: `src/styles/tokens.css`, `src/styles/reset.css`, `src/styles/layout.css`, `src/styles/components.css`, `src/styles/pages.css`, `src/styles/games.css`, `src/styles/responsive.css`
- **Details:**
  - Implement full `[data-theme="light"]` Playground Pop & `[data-theme="dark"]` Midnight Console tokens.
  - Style tactile pressed-depth game cards (`0 4px 0 var(--border-subtle)`), hover zoom, smooth card stagger, pressed Sunburst/Cobalt/Gold buttons, clean pill mode badges, subtle top-left `?` rules trigger on cards.
  - Harmonize Chess, UNO/UNO 2v2, Sudoku, Ludo, Checkers, Connect Four, Tic-Tac-Toe, Memory, Quiz, Typing, and Brain Drills boards in both Light and Dark themes (and `[data-contrast="high"]`).

### Task 3: Theme Persistence, Navbar Search & Toggle, Game Art Registry, and Clean Tactile Game Card
- **Files:**
  - Modify: `src/services/storage.js` (`theme: 'light'` default, `applySettingsToDocument()` setting `data-theme` + `<meta name="theme-color">`)
  - Modify: `src/utils/helpers.js` (add `sun`, `moon`, `search`, `dice` icons if missing)
  - Modify: `src/components/game-art.js` (new vibrant 4-tile MINDORA brand mark with dark-mode variant + `getHeroDioramaSvg()`)
  - Modify: `src/components/navbar.js` (keep 5 non-duplicate desktop links + add desktop `#navbar-search-form` + Sun/Moon `#navbar-theme-toggle` button + updated footer copy)
  - Modify: `src/components/game-card.js` (exact user-approved clean Playground Pop card: `16:10` art + top-right mode pill + subtle top-left `?` rules button `[data-open-rules]` + clean 2-line footer with Title, Category, and `+XP` + stretched `.game-card__link`)
  - Modify: `src/main.js` (global click handler for `#navbar-theme-toggle` syncing document theme + navbar icon + Settings switch; submit handler for `#navbar-search-form` routing to `#/games?q=...`)
  - Modify: `src/pages/settings.js` (add synchronized Midnight Console Dark Mode switch row)

### Task 4: Overhaul Home, Games Library, Profile, and Secondary Pages
- **Files:**
  - Modify: `src/pages/home.js` (game-first compact top strip with Cobalt/Obsidian banner + `hero-diorama.webp` + Quick Play Chess + `#home-surprise-btn` + interactive 30-Sec Warmup; live category filter tabs right above 4-column game grids; streamlined Play Pass progress & streak card)
  - Modify: `src/pages/games.js` (support `?q=` URL parameter alongside `?category=`, clean 4-column grid, keep `#library-surprise-btn`)
  - Modify: `src/pages/profile.js` (12-mascot collectible avatar picker with names & clean selected ring)
  - Modify: `src/pages/brain-training.js`, `src/pages/leaderboard.js`, `src/pages/multiplayer.js`, `src/pages/play-shell.js`, `src/pages/static-pages.js` (clean copy harmonization + theme toggle access in Play Shell top bar + visual alignment)

### Task 5: Expand Unit & Asset Tests + Verify Production Build
- **Files:**
  - Modify: `tests/assets.test.js` (validate all 36 WebP files including `hero-diorama.webp`)
  - Modify: `tests/ui-pages.test.js` (add tests for theme persistence & toggle, navbar search form, clean card structure, Games `?q=` query filtering)
- **Verification:** `npm test` (all 47+ tests pass) and `npm run build` (clean zero-error Vite bundle).

### Task 6: Dual-Theme Visual Browser QA & Self-Contained Interactive Preview
- **Verification:**
  - Headless Chrome Playwright sweep of `dist/` on BOTH **Playground Pop (Light)** and **Midnight Console (Dark)** across Desktop (`1360×960`) and Mobile (`390×844`): Home, Games Library (all 21 covers), Chess, UNO 2v2, Profile (all 12 avatars), Settings, Brain Training, Leaderboard.
  - Visually inspect screenshots via `view_file` and fix any visual micro-defects.
  - Rebuild self-contained `mindora_interactive_preview.html` artifact with all 36 base64-inlined WebPs + verify 0 console errors & 100% loaded images on `file://` in both Light & Dark modes!
