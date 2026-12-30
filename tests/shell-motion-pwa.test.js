import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { resetAllLocalProgress } from '../src/services/storage.js';
import { getFavorites, isFavorite, toggleFavorite, clearFavorites } from '../src/services/favorites.js';
import { scoreSearchMatch, searchCatalogAndActions } from '../src/utils/search.js';
import { animateCounters } from '../src/utils/motion.js';
import { flyToTarget } from '../src/utils/fx.js';
import { showToast } from '../src/components/toast.js';
import { openBottomSheet, openGameQuickView } from '../src/components/modal.js';
import { renderCommandPaletteDialog, openCommandPalette, closeCommandPalette } from '../src/components/command-palette.js';
import { renderFloatingShell } from '../src/components/floating-shell.js';
import { renderHomePage } from '../src/pages/home.js';
import { bindFlipCards } from '../src/utils/motion.js';
import { GAMES_CATALOG } from '../src/utils/constants.js';

describe('MINDORA v4 Shell, Favorites, Search, Motion & PWA', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.setAttribute('data-reduced-motion', 'false');
    document.body.innerHTML = '<div id="app"></div><div id="modal-root"></div><div id="toast-root"></div>';
  });

  it('toggles Home Marquee pause state and Play Pass 3D flip card while hiding FAB/Pill in Play Shell', () => {
    const view = renderHomePage();
    const wrap = document.createElement('div');
    wrap.innerHTML = view.html;
    const cleanupHome = view.onMount(wrap);
    const cleanupFlip = bindFlipCards(wrap);

    const marquee = wrap.querySelector('#home-marquee');
    const marqueeBtn = wrap.querySelector('#home-marquee-toggle');
    expect(marquee.classList.contains('is-paused')).toBe(false);
    marqueeBtn.click();
    expect(marquee.classList.contains('is-paused')).toBe(true);

    const flipCard = wrap.querySelector('#home-playpass-flip');
    const flipBtn = flipCard.querySelector('[data-flip-trigger]');
    expect(flipCard.classList.contains('is-flipped')).toBe(false);
    flipBtn.click();
    expect(flipCard.classList.contains('is-flipped')).toBe(true);

    const playFloating = renderFloatingShell({ isPlayShell: true });
    expect(playFloating).toContain('scroll-progress-bar');
    expect(playFloating).not.toContain('floating-resume-pill');
    expect(playFloating).not.toContain('mindora-fab-btn');

    cleanupFlip();
    cleanupHome?.();
  });

  it('persists, toggles, and resets Favorites tray items cleanly', () => {
    expect(getFavorites()).toEqual([]);
    expect(isFavorite('chess')).toBe(false);

    const added = toggleFavorite('chess');
    expect(added.saved).toBe(true);
    expect(added.items).toEqual(['chess']);
    expect(isFavorite('chess')).toBe(true);

    toggleFavorite('sudoku');
    expect(getFavorites()).toEqual(['sudoku', 'chess']);

    const removed = toggleFavorite('chess');
    expect(removed.saved).toBe(false);
    expect(getFavorites()).toEqual(['sudoku']);

    resetAllLocalProgress();
    expect(getFavorites()).toEqual([]);

    toggleFavorite('uno');
    clearFavorites();
    expect(getFavorites()).toEqual([]);
  });

  it('matches elastic subsequence and partial queries accurately', () => {
    expect(scoreSearchMatch('chss', 'Chess')).toBeGreaterThan(0);
    expect(scoreSearchMatch('uno 2', 'UNO 2v2 Team Mode')).toBeGreaterThan(0);
    expect(scoreSearchMatch('zzzz', 'Chess')).toBe(0);

    const results = searchCatalogAndActions('sudk');
    expect(results.games.some((g) => g.id === 'sudoku')).toBe(true);
  });

  it('ships valid cross-browser PWA manifest, PNG icons, and service worker', () => {
    const manifestPath = path.resolve(process.cwd(), 'public/manifest.webmanifest');
    const swPath = path.resolve(process.cwd(), 'public/sw.js');
    expect(fs.existsSync(manifestPath)).toBe(true);
    expect(fs.existsSync(swPath)).toBe(true);

    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    expect(manifest.name).toContain('MINDORA');
    expect(manifest.display).toBe('standalone');
    expect(manifest.icons.length).toBeGreaterThanOrEqual(2);
    for (const icon of manifest.icons) {
      const iconFile = path.resolve(process.cwd(), 'public', icon.src.replace(/^\.\//, ''));
      expect(fs.existsSync(iconFile), `missing PWA icon ${iconFile}`).toBe(true);
    }

    const indexHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
    expect(indexHtml).toContain('manifest.webmanifest');

    const swSource = fs.readFileSync(swPath, 'utf8');
    expect(swSource).toContain('__MINDORA_CACHE_NAME__');
    expect(swSource).toContain('__MINDORA_CRITICAL_START__');
    expect(swSource).toContain('__MINDORA_PRECACHE_START__');
    expect(swSource).toContain('MINDORA_PRECACHE_ALL');
    expect(swSource).toContain('buildRangeResponse');
    expect(swSource).toContain('toCleanResponse');
  });

  it('animates or immediately resolves counters respecting reduced-motion', () => {
    document.documentElement.setAttribute('data-reduced-motion', 'true');
    const wrap = document.createElement('div');
    wrap.innerHTML = '<span data-counter="21">0</span><span data-counter="94.5" data-counter-decimals="1" data-counter-suffix="%">0%</span>';
    animateCounters(wrap);
    expect(wrap.querySelectorAll('[data-counter]')[0].textContent).toBe('21');
    expect(wrap.querySelectorAll('[data-counter]')[1].textContent).toBe('94.5%');
  });

  it('spawns fly-to-tray particle toward target or settles safely under reduced motion', () => {
    const src = document.createElement('button');
    const dst = document.createElement('div');
    document.body.append(src, dst);
    src.getBoundingClientRect = () => ({ left: 20, top: 20, width: 32, height: 32 });
    dst.getBoundingClientRect = () => ({ left: 240, top: 620, width: 100, height: 36 });

    vi.useFakeTimers();
    const res = flyToTarget(src, dst, { label: 'Chess' });
    expect(res).toBe(true);
    expect(document.querySelectorAll('.fly-to-tray-badge').length).toBeGreaterThanOrEqual(1);
    vi.advanceTimersByTime(700);
    expect(document.querySelectorAll('.fly-to-tray-badge')).toHaveLength(0);
    vi.useRealTimers();
  });

  it('allows horizontal swipe-to-dismiss on toast notifications', () => {
    vi.useFakeTimers();
    showToast({ message: 'Swipeable notification', type: 'info', duration: 0 });
    const toast = document.querySelector('#toast-root .toast');
    expect(toast).not.toBeNull();

    toast.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    const moveEvt = Object.assign(new Event('pointermove', { bubbles: true }), { clientX: 160, clientY: 10 });
    const downEvt = Object.assign(new Event('pointerdown', { bubbles: true }), { clientX: 10, clientY: 10 });
    const upEvt = Object.assign(new Event('pointerup', { bubbles: true }), { clientX: 160, clientY: 10 });
    toast.dispatchEvent(downEvt);
    window.dispatchEvent(moveEvt);
    window.dispatchEvent(upEvt);
    vi.advanceTimersByTime(250);
    expect(document.querySelector('#toast-root .toast')).toBeNull();
    vi.useRealTimers();
  });

  it('opens Game Quick View with Sticky Quick-Play Bar and Favorite toggle inside #modal-root', () => {
    const chess = GAMES_CATALOG.find((g) => g.id === 'chess');
    openGameQuickView(chess);
    const modalRoot = document.getElementById('modal-root');
    expect(modalRoot.textContent).toContain('Chess');
    expect(modalRoot.querySelector('.sticky-play-bar')).not.toBeNull();
    const favBtn = modalRoot.querySelector('[data-qv-favorite="chess"]');
    expect(favBtn).not.toBeNull();
    favBtn.click();
    expect(isFavorite('chess')).toBe(true);
  });

  it('opens Command Palette and runs elastic search filtering across games and quick actions', () => {
    renderCommandPaletteDialog();
    openCommandPalette();
    const dlg = document.getElementById('command-palette-dialog');
    expect(dlg).not.toBeNull();
    expect(dlg.hasAttribute('open')).toBe(true);

    const input = dlg.querySelector('#cmd-palette-input');
    input.value = 'uno';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(dlg.textContent).toContain('UNO 2v2');
    closeCommandPalette();
    expect(dlg.hasAttribute('open')).toBe(false);
  });

  it('opens bottom sheet variant cleanly', () => {
    openBottomSheet({
      title: 'Saved Games',
      bodyHtml: '<p>2 games</p>',
      stickyFooterHtml: '<a href="#/games" class="btn btn--primary">Browse</a>'
    });
    const sheet = document.querySelector('#modal-root .mindora-dialog--sheet');
    expect(sheet).not.toBeNull();
    expect(sheet.textContent).toContain('Saved Games');
  });
});
