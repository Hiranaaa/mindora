import { openCommandPalette } from './command-palette.js';
import { openFavoritesSheet } from './modal.js';
import { getFavorites } from '../services/favorites.js';
import { getLanguage, t } from '../services/i18n.js';
import { getHistory } from '../services/storage.js';
import { GAMES_CATALOG, getGameById } from '../utils/constants.js';
import { escapeHtml, iconSvg } from '../utils/helpers.js';
import { navigateTo } from '../utils/router.js';
import { playTone } from '../utils/sound.js';

export function renderFloatingShell({ isPlayShell = false } = {}) {
  const isId = getLanguage() === 'id';
  const progressBar = '<div id="scroll-progress-bar" class="scroll-progress-bar" aria-hidden="true"></div>';
  if (isPlayShell) {
    return progressBar;
  }

  const favCount = getFavorites().length;
  const lastEntry = getHistory()[0];
  const lastGame = lastEntry?.gameId ? getGameById(lastEntry.gameId) : null;

  return `
    ${progressBar}
    <div class="floating-pill liquid-glass" id="floating-resume-pill" role="region" aria-label="${escapeHtml(isId ? 'Bilah Cepat' : 'Quick Dock')}">
      <button type="button" class="floating-pill__btn" data-open-command="true" aria-label="Open Command Palette">
        ${iconSvg('search', 15)}
        <span>⌘K</span>
      </button>
      <span class="floating-pill__sep" aria-hidden="true"></span>
      <button
        type="button"
        class="floating-pill__btn"
        data-open-favorites="true"
        data-favorites-dock="true"
        aria-label="${escapeHtml(t('ui.favoritesTitle'))}"
      >
        ${iconSvg(favCount > 0 ? 'bookmarkFilled' : 'bookmark', 15)}
        <span class="tabular-nums" data-favorites-count>${favCount}</span>
      </button>
      ${lastGame ? `
        <span class="floating-pill__sep" aria-hidden="true"></span>
        <a href="${escapeHtml(lastGame.route)}" class="floating-pill__resume">
          ${iconSvg('play', 13)}
          <span>${escapeHtml(lastGame.title)}</span>
        </a>
      ` : ''}
    </div>

    <div class="floating-fab-wrap" id="floating-fab-wrap">
      <div id="mindora-fab-menu" class="floating-fab__menu liquid-glass" hidden role="menu">
        <button type="button" class="floating-fab__item" role="menuitem" data-fab-action="command">
          ${iconSvg('command', 15)}
          <span>${escapeHtml(isId ? 'Cari Cepat (⌘K)' : 'Quick Search (⌘K)')}</span>
        </button>
        <button type="button" class="floating-fab__item" role="menuitem" data-fab-action="favorites">
          ${iconSvg('bookmark', 15)}
          <span>${escapeHtml(t('ui.favoritesTitle'))} (<span data-favorites-count>${favCount}</span>)</span>
        </button>
        <button type="button" class="floating-fab__item" role="menuitem" data-fab-action="surprise">
          ${iconSvg('shuffle', 15)}
          <span>${escapeHtml(t('home.surpriseMe'))}</span>
        </button>
        <button type="button" class="floating-fab__item" role="menuitem" id="mindora-top-btn" data-fab-action="top" hidden>
          ${iconSvg('arrowUp', 15)}
          <span>${escapeHtml(t('ui.backToTop'))}</span>
        </button>
      </div>
      <button
        type="button"
        id="mindora-fab-btn"
        class="floating-fab liquid-glass"
        data-favorites-dock="true"
        aria-expanded="false"
        aria-controls="mindora-fab-menu"
        aria-label="${escapeHtml(isId ? 'Menu Aksi Cepat' : 'Quick Actions')}"
      >
        ${iconSvg('plus', 20)}
        <span class="floating-fab__count tabular-nums" data-favorites-count ${favCount === 0 ? 'hidden' : ''}>${favCount}</span>
      </button>
    </div>
  `;
}

export function updateFavoritesDockCount() {
  const count = getFavorites().length;
  document.querySelectorAll('[data-favorites-count]').forEach((el) => {
    el.textContent = String(count);
    if (el.classList.contains('floating-fab__count')) {
      el.hidden = count === 0;
    }
  });
}

export function mountFloatingShell(rootEl) {
  if (!rootEl) return () => {};

  const fabBtn = rootEl.querySelector('#mindora-fab-btn');
  const fabMenu = rootEl.querySelector('#mindora-fab-menu');

  const setFabOpen = (open) => {
    if (!fabMenu || !fabBtn) return;
    fabMenu.hidden = !open;
    fabBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    fabBtn.classList.toggle('is-open', open);
  };

  const onFabClick = () => {
    playTone('uiTap');
    setFabOpen(Boolean(fabMenu?.hidden));
  };

  const onMenuClick = (e) => {
    const item = e.target.closest?.('[data-fab-action]');
    if (!item) return;
    const act = item.getAttribute('data-fab-action');
    setFabOpen(false);
    playTone('uiTap');
    if (act === 'command') {
      openCommandPalette();
    } else if (act === 'favorites') {
      openFavoritesSheet();
    } else if (act === 'surprise') {
      const pick = GAMES_CATALOG[Math.floor(Math.random() * GAMES_CATALOG.length)];
      if (pick) navigateTo(pick.route.replace(/^#/, ''));
    } else if (act === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const onDocClick = (e) => {
    if (!fabMenu || fabMenu.hidden) return;
    if (!e.target.closest?.('#floating-fab-wrap')) {
      setFabOpen(false);
    }
  };

  const onFavChanged = () => updateFavoritesDockCount();

  fabBtn?.addEventListener('click', onFabClick);
  fabMenu?.addEventListener('click', onMenuClick);
  document.addEventListener('click', onDocClick);
  window.addEventListener('mindora:favorites-changed', onFavChanged);

  return () => {
    fabBtn?.removeEventListener('click', onFabClick);
    fabMenu?.removeEventListener('click', onMenuClick);
    document.removeEventListener('click', onDocClick);
    window.removeEventListener('mindora:favorites-changed', onFavChanged);
  };
}
