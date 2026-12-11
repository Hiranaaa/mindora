# MINDORA — Design System & Visual Craft Rules

> **Project:** MINDORA — Multiplayer Brain & Gaming Platform  
> **Phase:** 3 — Design System & Tokens  
> **Aesthetic Direction:** **Tactile Editorial Gaming** — physical board-game clarity meets precision editorial typography. Crisp `1px–1.5px` borders, solid flat surfaces, tactile bottom-lip presses, custom geometric SVG art, zero blurry AI-slop gradients or glowing blobs.

---

## 1. Anti-AI Design Manifesto (Mandatory Enforcement)

1. **Crisp, Tactile & Intentional:** Physical game tiles and editorial cards rendered with razor-sharp borders (`1px–1.5px`), solid fills, and physical depression on press (`border-bottom` lip + `translateY(2px)`).
2. **Editorial Grid & Asymmetric Rhythm:** Layouts combine an asymmetric 2-column hero, structured Bento Grids, and curated horizontal/grid rows separated by `64px–96px` of breathing room on desktop.
3. **Custom Geometric SVG Art:** Every Game Card displays an authentic custom inline SVG illustration reflecting its actual gameplay mechanic — never a small icon centered inside a plain colored box.
4. **Optical Numeric Precision:** Timers, scores, XP counters, streak counts, leaderboard ranks, and 6-char room codes MUST apply `font-variant-numeric: tabular-nums` so numbers never jitter during updates.
5. **Hard Visual Prohibitions:**
   - NO saturated multi-stop gradients (purple-to-teal, purple-to-pink, etc.).
   - NO blurry drop shadows (`0 20px 50px rgba(...)`). Only crisp `1px–1.5px` borders and ultra-subtle crisp shadows (`0 2px 0` or `0 1px 2px rgba(32, 35, 58, 0.06)`).
   - NO emojis in headings, buttons, or category labels. Only consistent monoline inline SVGs (`stroke-width: 1.75` or `2`).
   - NO floating blur blobs, heavy glassmorphism, or decorative noise.
   - NO mixing more than 2 accent colors inside a single card or component.

---

## 2. Color System — The 80 / 15 / 5 Discipline

### 80% Canvas & Neutral Surfaces
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--bg-canvas` | `#F7F8FC` | Primary page canvas background |
| `--bg-surface` | `#FFFFFF` | Cards, modals, game boards, navbar |
| `--bg-subtle` | `#EEF1F7` | Inputs, secondary hover states, table zebra tint, calm callouts |
| `--border-crisp` | `#E2E6F0` | Standard `1.5px` card, divider, and input borders |
| `--border-hover` | `#C5CCE0` | Border state on hover / interactive elevation |

### 15% Ink & Brand Anchor
| Token | Hex | Contrast on `#FFFFFF` | Usage |
| :--- | :--- | :--- | :--- |
| `--ink-primary` | `#20233A` | `15.7 : 1` (AAA) | Headings, primary UI copy, game board coordinates |
| `--ink-secondary` | `#646980` | `5.45 : 1` (AA) | Body copy, subtitles, metadata, captions |
| `--brand-navy` | `#253C78` | `10.1 : 1` (AAA) | Primary CTAs, active nav anchors, selected states |
| `--brand-navy-hover` | `#1E3163` | `12.0 : 1` | Primary CTA hover surface |
| `--brand-navy-lip` | `#182954` | — | Tactile `3px` bottom press border on Primary CTA |
| `--brand-navy-soft` | `#EBF0FA` | — | Soft active nav pill, selected Sudoku cell tint |

### 5% Surgical Category Accents
*(Used strictly to encode category identity, gameplay status, or SVG geometry — never mixed indiscriminately.)*

| Category / Role | Token | Hex | Text Pairing Rule |
| :--- | :--- | :--- | :--- |
| **Logic & Brain** | `--accent-purple` | `#7255D9` | `#FFFFFF` on solid `#7255D9`; `#7255D9` on `#FFFFFF` / `--accent-purple-soft` (`#F1EDFC`) |
| **Multiplayer & Speed** | `--accent-teal` | `#249FA0` | `#249FA0` for large icons/strokes; `--accent-teal-text` (`#167273`) for small AA text on `--accent-teal-soft` (`#E8F8F8`); `#31BFC0` (`--accent-teal-fill`) for graphic SVG fills & status dots |
| **Streak & Highlight** | `--accent-yellow` | `#F4C85C` | ALWAYS pair with `--ink-primary` (`#20233A`) text. NEVER place white text on yellow. Soft tint: `#FEF7E4` |
| **Card & Social** | `--accent-pink` | `#F6A9BD` | Pair with `#20233A` or `--accent-pink-text` (`#9E3B56`) on `--accent-pink-soft` (`#FDF0F4`) |

### Semantic Status Tokens
| State | Text / Border | Soft Fill |
| :--- | :--- | :--- |
| **Success** | `#187958` | `#E9F7F1` |
| **Warning** | `#9F6412` | `#FEF7E4` |
| **Danger** | `#C93B48` (Lip: `#962630`) | `#FDECEE` |

---

## 3. Typography Scale & Numeric Rules

- **Display & Headings:** `'Plus Jakarta Sans', system-ui, -apple-system, sans-serif`
- **Body & UI Controls:** `'Nunito', system-ui, -apple-system, sans-serif`

| Role | Size | Weight | Line Height | Tracking | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Hero H1** | `clamp(2.25rem, 4.5vw, 3.75rem)` | `800` | `1.08` | `-0.03em` | `Plus Jakarta Sans` |
| **Section H2** | `clamp(1.5rem, 2.5vw, 2rem)` | `700` | `1.2` | `-0.02em` | `Plus Jakarta Sans` |
| **Card Title H3** | `1.125rem` (`18px`) | `700` | `1.3` | `-0.01em` | `Plus Jakarta Sans` |
| **Body Copy** | `0.95rem`–`1rem` | `500` | `1.6` | `0` | Max line width `65ch` (`Nunito`) |
| **Eyebrow / Micro** | `0.75rem` (`12px`) | `700` | `1.2` | `0.08em` | Uppercase (`Nunito`) |
| **Dynamic Numerals** | Inherited | `700`–`800` | `1.1` | `0.02em` | `font-variant-numeric: tabular-nums` mandatory |

---

## 4. Spatial Scale, Radii & Tactile Elevation

### Spacing Rhythm (`4px / 8px` Base)
`--space-1: 4px`, `--space-2: 8px`, `--space-3: 12px`, `--space-4: 16px`, `--space-6: 24px`, `--space-8: 32px`, `--space-12: 48px`, `--space-16: 64px`, `--space-24: 96px`.
- Container Max Width: `1280px` (`--container-max: 1280px`)
- Desktop Section Gap: `64px` to `96px` (`--section-gap`)
- Mobile Touch Target Floor: `44px x 44px` minimum for every interactive button, pill, and icon control.

### Border Radius Discipline
| Component Tier | Token | Value |
| :--- | :--- | :--- |
| Outer Containers / Hero Spotlight / Bento Tiles | `--radius-xl` | `20px` |
| Standard Game Cards / Modals / Drawers | `--radius-lg` | `16px` |
| Buttons / Inputs / Dropdowns / Tabs | `--radius-md` | `10px` |
| Technical Tags / Keyboard Keycaps | `--radius-xs` | `6px` |
| Badges / Filter Pills / Avatars | `--radius-pill` | `999px` |

### Tactile Micro-Interactions
- Standard easing curve: `--ease-tactile: cubic-bezier(0.2, 0.8, 0.2, 1)` at `180ms` (`--duration-fast`).
- Primary tactile button rests with `border-bottom: 3px solid var(--brand-navy-lip)` and translates downward `translateY(2px)` on `:active`.
- Card hover elevates crisp border from `#E2E6F0` to `#C5CCE0` with a crisp `0 2px 0 rgba(32, 35, 58, 0.05)` hard edge — never soft blur clouds.
- All animations respect `@media (prefers-reduced-motion: reduce)` and user toggle `[data-reduced-motion="true"]`.
