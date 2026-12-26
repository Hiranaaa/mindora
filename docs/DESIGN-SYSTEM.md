# MINDORA Design System — Warm Tabletop Club

MINDORA uses a tactile, human-crafted **Warm Tabletop Club** visual language built on warm archival paper, clubhouse forest green felt, handcrafted wood tones, editorial serif headings, and bespoke illustrated WebP artwork.

## Color Architecture (78 / 17 / 5 Discipline)

### 78% Paper, Ivory & Linen Surfaces
- `--bg-canvas`: `#F6F1E7` (Warm oatmeal paper)
- `--bg-surface`: `#FFFDF9` (Soft ivory card stock)
- `--bg-subtle`: `#EDE5D6` (Warm linen surface)
- `--bg-inset`: `#E4DAC7` (Recessed tray tint)
- `--border-crisp`: `#DCD1BD` (Warm stone divider)
- `--border-hover`: `#B6A68C` (Toasted walnut hover)

### 17% Espresso Ink & Clubhouse Forest Green
- `--ink-primary`: `#1F2421` (Deep charcoal espresso, ~15:1 on ivory)
- `--ink-secondary`: `#525850` (Warm slate olive, ~6.9:1 on ivory)
- `--ink-muted`: `#6A6F66` (Muted moss, ~4.9:1 on ivory)
- `--brand-primary`: `#1E4D3B` (Clubhouse forest felt green, ~9.6:1 with `#FFFDF9`)
- `--brand-primary-hover`: `#163B2D`
- `--brand-primary-lip`: `#0F2A20`
- `--brand-primary-soft`: `#E3EFE9`

### 5% Category & Highlight Pigments (WCAG AA)
- **Board Classics (Terracotta):** `--accent-board: #B85233` (`soft #F9EAE4`, `text #8C381E`)
- **Card Games (Crimson Berry):** `--accent-card: #B83A4B` (`soft #FCEBEE`, `text #8E2534`)
- **Logic & Puzzle (Indigo Ink):** `--accent-logic: #394E7A` (`soft #E8EEF7`, `text #273A61`)
- **Brain Training (Warm Ochre):** `--accent-brain: #B87B14` (`soft #FBF2DF`, `text #7A4E06`)
- **Arena & Versus (Pine Teal):** `--accent-multi: #1D7268` (`soft #E3F3F0`, `text #13544D`)
- **Highlight Brass:** `--accent-gold: #E4B23C` (always paired with `#1F2421` ink)

### Warm High-Contrast Mode (`[data-contrast="high"]`)
Deepens stone borders to `#7A6D5A`, sharpens secondary ink to `#373C36`, and strengthens Chess, Sudoku, and Ludo board grid lines while preserving warm paper ergonomics.

## Typography
- **Display & Card Titles:** `Fraunces` (optical sizing `9..144`, weights `600`, `700`)
- **UI Controls, Body & Tabular Numerals:** `DM Sans` (weights `500`, `600`, `700`) with `font-variant-numeric: tabular-nums` on timers, scores, XP, and codes.

## Artwork & Physical Arenas
- **Custom WebP Assets (`public/assets/`):** 21 bespoke 16:9 game covers (`640×360`, <= 80KB), 12 expressive animal club portraits (`256×256`, <= 40KB), and 2 editorial spot illustrations (`victory.webp`, `empty-table.webp`), referenced via relative `./assets/...` paths.
- **Physical Boards:** Maple (`#F0DEC0`) & walnut (`#AE7D55`) Chess with Staunton SVGs, warm ivory editorial Sudoku, deep forest-felt (`#1E4D3B`) UNO tabletop, warm club Ludo (`#1E4D3B`, `#B85233`, `#E4B23C`, `#394E7A`), and walnut Connect Four.
