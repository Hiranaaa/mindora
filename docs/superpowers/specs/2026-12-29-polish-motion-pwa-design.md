# MINDORA v4 Tactile Motion, Navigation Shell & PWA Design Spec

**Date:** 2026-12-29  
**Scope:** Curated motion system, Liquid Glass + Shimmer UI polish, Quick View Bottom Sheet + Fly-to-Tray Favorites, Command Palette + Elastic Search, Touch Gestures, and Cross-Browser Progressive Web App (PWA) adapted authentically for the MINDORA game platform.

---

## 1. Domain Adaptation (29 Requested Features -> MINDORA Game Platform)
All requested patterns are integrated cleanly within MINDORA's **Playground Pop (Light)** and **Midnight Console (Dark)** visual system, with e-commerce idioms naturally adapted to a game arcade platform:

| Requested Pattern | MINDORA Implementation |
| --- | --- |
| **Fade Up, Stagger, Zoom In, Blur to Focus, Clip Reveal, Parallax** | Modular compositor-first motion classes (`src/utils/motion.js` + `components.css`) using CSS Scroll-Driven Animations (`animation-timeline: view()`, `animation-range: entry`) with `IntersectionObserver` fallback and strict `@media (prefers-reduced-motion)` + `[data-reduced-motion="true"]` respect. Focus rings are never clipped by `clip-path`. |
| **Flip 3D** | Interactive 3D Play Pass / Daily Spotlight flip card on Home (`data-flip-card` with explicit keyboard/tap flip trigger) alongside existing 3D Memory Match cards. |
| **Text Highlight** | Animated marker highlight sweep (`.text-highlight`) on focal phrases in Home Hero and Hub headings. |
| **Counter & Progress Bar** | Live `requestAnimationFrame` stat counters (`[data-counter]`) for Home/Profile/Arena metrics; global hairline top scroll progress bar (`#scroll-progress-bar`) + animated XP/domain readiness progress bars. |
| **Liquid Glass & Shimmer Button** | `.liquid-glass` translucent frosted surfaces (light & dark tuned with >=4.5:1 text contrast) for Sticky Header, Bottom Tab Bar, Floating Pill, FAB menu, Command Palette, and Bottom Sheets. `.btn--shimmer` subtle light sweep on Hero & Quick View primary Launch CTAs. |
| **Sticky Header** | `.site-header` gets dynamic `.is-scrolled` glass elevation + top scroll progress hairline. |
| **Bottom Tab Bar & Bottom Navigation** | Unified mobile `.bottom-nav` upgraded into a floating liquid-glass Bottom Tab Bar capsule preserving all 5 primary routes (`Home`, `Games`, `Brain`, `Arena`, `Profile`) and `env(safe-area-inset-bottom)`. |
| **Floating Pill & Floating Action Button (FAB)** | Non-intrusive bottom-center/above-nav Floating Pill (`⌘K` Search + `Saved` count + Continue Last Game) and bottom-right Liquid Glass FAB speed-dial (`⌘K`, `Saved`, `Surprise Me`, `Top`) — both hidden inside `/play/:slug` so game boards remain unobstructed. |
| **Command Palette & Elastic Search** | Native `<dialog id="command-palette-dialog">` (`showModal()`, `closedby="any"` + outside pointer fallback, `overscroll-behavior: contain`) with springy **Elastic Search** fuzzy matching across all 21 games (EN/ID), routes, Theme/Language/Sound toggles, and PWA Install. Plus elastic live search suggestions in `#navbar-search-form` and `#library-search`. |
| **Quick View + Bottom Sheet + Sticky Add to Cart (→ Sticky Quick-Play Bar)** | Every Game Card (`[data-open-rules]` / Quick View button, marquee chip, or search quick view) opens an adaptive **Quick View Modal / Mobile Bottom Sheet** featuring Zoom-in Artwork, EN/ID description, Level 1–10 status, rules steps, Bookmark/Favorite toggle, and a `position: sticky; bottom: 0` **Sticky Quick-Play Bar** (`Play Now` shimmer CTA + Level badge). |
| **Fly to Cart (→ Fly-to-Favorites / Quick Tray)** | Saving/bookmarking a game triggers `flyToTarget()` floating badge arc directly into the Saved Favorites dock/pill badge, backed by `src/services/favorites.js` (`mindora_favorites`). |
| **Marquee** | Infinite smooth horizontal Featured Games & Drills highlight marquee on Home with hover/focus pause AND a visible WCAG 2.2.2 Pause/Resume `<button>`. |
| **Scroll Snap** | Native `scroll-snap-type: x proximity` horizontal game rails (`Jump Back In`, mobile featured/picks rails, category chips) and modal snap gallery. |
| **Swipe to Dismiss & Pull to Refresh & Skeleton Loading** | Drag/swipe-down dismissal on Mobile Bottom Sheets + horizontal swipe dismissal on Toasts (`src/components/toast.js`); Pull-to-Refresh gesture at `scrollY <= 0` on Hub pages paired with an accessible Refresh button (WCAG 2.5.1), displaying `.skeleton` shimmer placeholders briefly during refresh. |
| **Progressive Web App (PWA)** | Standard cross-browser `public/manifest.webmanifest`, generated `public/icons/*.png` + SVG icon, `public/sw.js` (network-first navigation, stale-while-revalidate assets, offline fallback), and `src/services/pwa.js` (`beforeinstallprompt` + iOS Safari instruction sheet; never uses volatile `navigator.install()`). |

---

## 2. Constraints & Compatibility
- **Zero runtime npm dependencies added**; preserves existing Vite 6 + Vanilla ES Modules architecture.
- **Zero regressions** across all 68 existing Vitest tests (retains `.primary-nav__link` count = 5, `#navbar-search-form`, `#navbar-theme-toggle`, `[data-open-rules]`, `#modal-root` test behavior even when using `<dialog>`).
- **Accessible by default:** `prefers-reduced-motion` + `[data-reduced-motion="true"]`, `overscroll-behavior: contain` on `<dialog>` and `dialog::backdrop`, >= 44px touch targets, WCAG 2.2.2 pause button on marquee, WCAG 2.5.1 button fallback for pull-to-refresh.
- **Responsive 320px–1440px:** Zero horizontal page overflow; FAB and Floating Pill avoid mobile Bottom Tab Bar and never mount inside `/play/:slug`.
