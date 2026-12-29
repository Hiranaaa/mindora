# MINDORA v4 Tactile Motion, Navigation Shell & PWA Plan

> **For agentic workers:** Executing inline via `superpowers:executing-plans` with TDD and Playwright visual QA verification.

**Goal:** Implement a cohesive, responsive motion system, Liquid Glass shell & Bottom Tab Bar, Command Palette with Elastic Search, Adaptive Quick View Bottom Sheet + Sticky Quick-Play Bar, Fly-to-Favorites tray, Touch Gestures (Swipe-to-Dismiss, Pull-to-Refresh, Scroll Snap), Skeleton Loading, and Cross-Browser PWA across MINDORA.

**Architecture:** Modular services (`src/services/favorites.js`, `src/services/pwa.js`), interactive shell utilities (`src/utils/motion.js`, `src/utils/gestures.js`, `src/utils/fx.js`), upgraded components (`src/components/command-palette.js`, `floating-shell.js`, `modal.js`, `toast.js`, `bottom-navigation.js`, `navbar.js`, `game-card.js`), and cross-browser `public/manifest.webmanifest` + `public/sw.js`.

**Tech Stack:** Vanilla ES Modules, Vite 6, CSS Scroll-Driven Animations + `IntersectionObserver` fallback, Native `<dialog>` top-layer modals/sheets, Web Animations API / CSS transitions, Vitest + jsdom, Playwright E2E visual verification.

**Spec:** `docs/superpowers/specs/2026-12-29-polish-motion-pwa-design.md`

## Global Constraints
- Preserve all 68 existing Vitest tests with 0 regressions (`#modal-root` testability, 5 desktop `.primary-nav__link` items, `[data-open-rules]`, `#navbar-search-form`, `#navbar-theme-toggle`).
- Never use volatile `navigator.install()` API; implement standard `manifest.webmanifest`, `sw.js`, and `beforeinstallprompt` + iOS fallback.
- Respect `prefers-reduced-motion` and `[data-reduced-motion="true"]` on every motion class, shimmer, parallax, counter, and marquee.
- Keep `overflow-x: clip` / 0 horizontal overflow on 390px mobile and ensure `/play/:slug` stays distraction-free (no FAB/floating pill overlapping game boards).

## Review Focus
- Native `<dialog>` inside `#modal-root` must fall back cleanly in `jsdom` (where `HTMLDialogElement.prototype.showModal` may be undefined) and clean `#modal-root.innerHTML` on `closeModal()`.
- Floating Pill, Floating Action Button, Toast Stack, and Mobile Floating Bottom Tab Bar must never collide vertically at 390×844 viewport.
- Marquee must have a keyboard-focusable Pause/Resume button whose accessible label toggles cleanly without `aria-pressed` mismatch (WCAG 2.2.2).
- Pull-to-Refresh must only activate when `window.scrollY <= 0` and provide a visible button fallback (WCAG 2.5.1) without interfering with vertical scroll or game boards.
- Service Worker registration must guard `'serviceWorker' in navigator` so tests and non-HTTPS environments never throw.

---

### Task 1: PWA Manifest, App Icons, Service Worker & Favorites/PWA Services (TDD)
- [ ] Write failing unit tests in `tests/shell-motion-pwa.test.js` for `favorites.js` (`getFavorites`, `toggleFavorite`, `isFavorite`, `resetAllLocalProgress` clears favorites), `scoreSearchMatch` elastic fuzzy matching, and `manifest.webmanifest` / `sw.js` existence & validity.
- [ ] Generate PNG PWA icons (`public/icons/icon-192.png`, `public/icons/icon-512.png`, `public/icons/icon-maskable-512.png`) matching `public/favicon.svg`, plus `public/manifest.webmanifest`, `public/sw.js`, and `<link rel="manifest">` + `<link rel="apple-touch-icon">` in `index.html`.
- [ ] Create `src/services/favorites.js`, `src/services/pwa.js`, and update `src/services/storage.js` + `src/services/i18n.js` (`EN` / `ID` strings for new UI).
- [ ] Run `npx vitest run tests/shell-motion-pwa.test.js` and verify PASS.

### Task 2: Motion Engine (`motion.js`), Fly-to-Tray (`fx.js`), Touch Gestures (`gestures.js`) & Swipe Toast
- [ ] Create `src/utils/motion.js`: global `#scroll-progress-bar` tracker, `.site-header.is-scrolled` sticky controller, `IntersectionObserver` scroll-reveal fallback for `.reveal-fade-up`, `.reveal-zoom-in`, `.reveal-blur-focus`, `.reveal-clip`, `.text-highlight`, `animateCounters()`, and interactive `[data-flip-card]` handler.
- [ ] Create `src/utils/gestures.js`: `attachPullToRefresh()` + `attachSwipeToDismiss()` (vertical swipe down for bottom sheets; horizontal swipe for toasts) with reduced-motion and scrollY guards.
- [ ] Upgrade `src/utils/fx.js` with `flyToTarget()` (`fly-to-cart` adapted -> fly-to-favorites dock badge) and integrate horizontal swipe-to-dismiss into `src/components/toast.js`.
- [ ] Add unit tests for `animateCounters()`, `flyToTarget()`, and `toast` swipe-to-dismiss into `tests/shell-motion-pwa.test.js` and run Vitest.

### Task 3: Liquid Glass CSS, Motion Keyframes, Shimmer, Scroll Snap, Skeletons & Bottom Tab Bar
- [ ] Upgrade `src/styles/components.css`, `src/styles/layout.css`, `src/styles/pages.css`, and `src/styles/responsive.css` with:
  - `.liquid-glass`, `.btn--shimmer`, `.scroll-progress-bar`, `.reveal-*` keyframes & `@supports (animation-timeline: view())` progressive rules, `.hero-parallax-layer`, `.flip-card-3d`, `.text-highlight`, `.game-marquee`, `.snap-rail`, `.skeleton` shimmer wave.
  - Floating Liquid Glass Mobile `.bottom-nav` Tab Bar, `.floating-pill`, `.floating-fab`, `.command-dialog`, `.bottom-sheet`, `.sticky-play-bar`, `.pull-refresh-banner`, and `.fly-badge`.
- [ ] Upgrade `src/components/bottom-navigation.js`, `src/components/navbar.js` (desktop `⌘K` pill trigger + elastic autocomplete popover + Refresh / Favorites quick count), and `src/components/game-card.js` (Favorite star/bookmark button + Quick View hint + responsive artwork hover).

### Task 4: Adaptive Quick View Bottom Sheet (`modal.js`), Command Palette (`command-palette.js`) & Floating Shell (`floating-shell.js`)
- [ ] Upgrade `src/components/modal.js` to use native `<dialog>` with `jsdom` fallback (`overscroll-behavior: contain` CSS), `openBottomSheet()` with swipe-to-dismiss drag handle, and `openGameQuickView()` (`openGameRulesModal`) with Zoom-In preview, Level 1–10 status, Rules, Favorite (`flyToTarget`), and **`position: sticky; bottom: 0` Sticky Quick-Play Bar**.
- [ ] Create `src/components/command-palette.js` (`Ctrl/Cmd+K` native `<dialog>`, Elastic Search across 21 games + actions + favorites, keyboard `ArrowUp/ArrowDown/Enter` navigation, EN/ID support).
- [ ] Create `src/components/floating-shell.js` (Floating Pill with `⌘K` + Saved tray drawer + Continue Last Game; Floating Action Button speed dial; Global `#scroll-progress-bar`; Favorites Drawer bottom sheet) mounted in `src/main.js` on non-`/play/*` routes.

### Task 5: Upgrade Pages (`home.js`, `games.js`, `brain-training.js`, `multiplayer.js`, `leaderboard.js`, `settings.js`) & Wire App Shell
- [ ] Upgrade `src/pages/home.js` with Hero Clip Reveal + Text Highlight + Parallax Diorama + Shimmer Play CTA + Animated Counters + Interactive **Flip 3D** Play Pass card + **Marquee** highlight bar (with WCAG Pause button) + **Scroll Snap** rails + **Pull-to-Refresh** with brief **Skeleton Loading**.
- [ ] Upgrade `src/pages/games.js` with **Elastic Search** live suggestions + Scroll Snap categories + Skeleton shimmer transitions + Pull-to-Refresh + Quick Favorites filter tab.
- [ ] Upgrade `src/pages/brain-training.js`, `src/pages/multiplayer.js`, `src/pages/leaderboard.js` (Text Highlight, Counters, Progress Bars, Pull-to-Refresh button+gesture, Skeleton refresh) and `src/pages/settings.js` (PWA Install App card/action + Saved Favorites count).
- [ ] Wire `motion.js`, `command-palette.js`, `floating-shell.js`, `pwa.js` (`sw.js`), and Favorite button delegation into `src/main.js`.

### Task 6: Full Test Suite, Build, Playwright Visual/Functional QA & Push
- [ ] Run `npm test && npm run build` and fix any failing assertions.
- [ ] Run headless Playwright verification across Desktop (`1440×900`) and Mobile (`390×844`) in Light & Dark modes and `EN` & `ID` verifying:
  - Scroll progress bar, reveal animations, marquee + pause toggle, flip 3D card, counters, parallax, scroll snap rail, shimmer button.
  - Command Palette (`Ctrl/Cmd+K`) + Elastic Search -> Quick View / Launch.
  - Quick View Bottom Sheet + Sticky Quick-Play Bar + Favorite Fly-to-Tray + Swipe-to-Dismiss Toast.
  - Pull-to-Refresh button + Skeleton loading + Floating Pill + FAB + Bottom Tab Bar + `manifest.webmanifest` / `sw.js` check + 0 console/page errors + 0 horizontal overflow!
- [ ] Sync `mindora_live_preview.html` / artifacts if needed, commit cleanly, and push PR #2 (`feat/boards-levels-bilingual-feedback`) with verified `Vercel` deployment.
