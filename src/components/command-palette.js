import { getGameArtSvg } from './game-art.js';
import { openGameQuickView } from './modal.js';
import { showToast } from './toast.js';
import { t, toggleLanguage } from '../services/i18n.js';
import { promptPwaInstall } from '../services/pwa.js';
import { getSettings, saveSettings, toggleTheme } from '../services/storage.js';
import { GAMES_CATALOG, getGameById } from '../utils/constants.js';
import { escapeHtml, iconSvg } from '../utils/helpers.js';
import { navigateTo } from '../utils/router.js';
import { highlightQueryMatch, searchCatalogAndActions } from '../utils/search.js';
import { playTone } from '../utils/sound.js';

let activeIndex = 0;
let currentResults = [];
let globalBound = false;
let onCommandCallback = null;

function renderHighlighted(text, query) {
  return highlightQueryMatch(text, query)
    .map((part) => (part.match ? `<mark class="elastic-mark">${escapeHtml(part.text)}</mark>` : escapeHtml(part.text)))
    .join('');
}

export function renderCommandPaletteDialog() {
  let dlg = document.getElementById('command-palette-dialog');
  if (dlg) return dlg;

  dlg = document.createElement('dialog');
  dlg.id = 'command-palette-dialog';
  dlg.className = 'mindora-dialog mindora-dialog--command liquid-glass';
  dlg.setAttribute('aria-labelledby', 'cmd-palette-title');
  dlg.setAttribute('closedby', 'any');

  dlg.innerHTML = `
    <div class="cmd-palette__head">
      <h1 id="cmd-palette-title" class="sr-only">${escapeHtml(t('ui.commandTitle'))}</h1>
      <span class="cmd-palette__icon">${iconSvg('search', 18)}</span>
      <input
        id="cmd-palette-input"
        type="search"
        class="cmd-palette__input"
        placeholder="${escapeHtml(t('ui.commandPlaceholder'))}"
        aria-label="${escapeHtml(t('ui.commandPlaceholder'))}"
        autocomplete="off"
      />
      <button type="button" class="btn btn--ghost btn--icon btn--sm" data-cmd-close aria-label="${escapeHtml(t('play.close'))}">
        ${iconSvg('close', 17)}
      </button>
    </div>
    <div id="cmd-palette-results" class="cmd-palette__results" role="listbox"></div>
    <div class="cmd-palette__foot">
      <span>${escapeHtml(t('ui.commandHint'))}</span>
      <kbd class="kbd-chip">Esc</kbd>
    </div>
  `;

  document.body.appendChild(dlg);

  const input = dlg.querySelector('#cmd-palette-input');
  const resultsEl = dlg.querySelector('#cmd-palette-results');

  const updateList = () => {
    const query = input?.value || '';
    const { games, actions } = searchCatalogAndActions(query);
    const topGames = games.slice(0, query ? 8 : 6).map((game) => ({ kind: 'game', game }));
    const topActions = actions.slice(0, query ? 5 : 4).map((action) => ({ kind: 'action', action }));
    currentResults = [...topGames, ...topActions];
    activeIndex = 0;

    if (!resultsEl) return;
    if (!currentResults.length) {
      resultsEl.innerHTML = `<p class="cmd-palette__empty">${escapeHtml(t('ui.commandEmpty'))}</p>`;
      return;
    }

    resultsEl.innerHTML = currentResults.map((entry, idx) => {
      const selected = idx === activeIndex ? 'is-selected' : '';
      if (entry.kind === 'game') {
        const g = entry.game;
        return `
          <div class="cmd-item ${selected}" data-cmd-idx="${idx}" role="option" aria-selected="${idx === activeIndex ? 'true' : 'false'}">
            <button type="button" class="cmd-item__main" data-cmd-run="${idx}">
              <span class="cmd-item__thumb">${getGameArtSvg(g.id, { eager: true })}</span>
              <span class="cmd-item__text">
                <strong>${renderHighlighted(g.title, query)}</strong>
                <span>${escapeHtml(g.modeBadge)} · ${escapeHtml(g.difficulty)} · +${g.xpBase} XP</span>
              </span>
            </button>
            <button type="button" class="btn btn--secondary btn--sm" data-cmd-qv="${escapeHtml(g.id)}">
              ${escapeHtml(t('ui.quickView'))}
            </button>
          </div>
        `;
      }
      const act = entry.action;
      return `
        <div class="cmd-item ${selected}" data-cmd-idx="${idx}" role="option" aria-selected="${idx === activeIndex ? 'true' : 'false'}">
          <button type="button" class="cmd-item__main" data-cmd-run="${idx}">
            <span class="cmd-item__icon">${iconSvg(act.icon || 'command', 17)}</span>
            <span class="cmd-item__text">
              <strong>${renderHighlighted(act.title, query)}</strong>
              <span>${escapeHtml(act.subtitle)}</span>
            </span>
          </button>
        </div>
      `;
    }).join('');
  };

  const executeEntry = async (idx) => {
    const item = currentResults[idx];
    if (!item) return;
    closeCommandPalette();
    playTone('nav');

    if (item.kind === 'game') {
      navigateTo(item.game.route.replace(/^#/, ''));
      return;
    }

    const act = item.action;
    if (act.type === 'route') {
      navigateTo(act.route);
      return;
    }
    if (act.command === 'toggle-theme') {
      const next = toggleTheme();
      onCommandCallback?.('theme');
      showToast({
        message: next.theme === 'dark' ? 'Midnight Console (Dark Mode)' : 'Playground Pop (Light Mode)',
        type: 'info'
      });
      return;
    }
    if (act.command === 'toggle-lang') {
      const nextLang = toggleLanguage();
      onCommandCallback?.('lang');
      showToast({
        message: nextLang === 'id' ? t('lang.switchedToId') : t('lang.switchedToEn'),
        type: 'info'
      });
      return;
    }
    if (act.command === 'toggle-sound') {
      const nextSound = !(getSettings().soundEnabled !== false);
      saveSettings({ soundEnabled: nextSound });
      onCommandCallback?.('sound');
      showToast({ message: nextSound ? 'Sound ON' : 'Sound OFF', type: 'info' });
      return;
    }
    if (act.command === 'surprise') {
      const pick = GAMES_CATALOG[Math.floor(Math.random() * GAMES_CATALOG.length)];
      if (pick) navigateTo(pick.route.replace(/^#/, ''));
      return;
    }
    if (act.command === 'install-pwa') {
      const res = await promptPwaInstall();
      showToast({ message: res.message, type: 'info', duration: 4200 });
    }
  };

  const syncSelectionHighlight = () => {
    resultsEl?.querySelectorAll('.cmd-item').forEach((row, idx) => {
      const on = idx === activeIndex;
      row.classList.toggle('is-selected', on);
      row.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on && typeof row.scrollIntoView === 'function') {
        row.scrollIntoView({ block: 'nearest' });
      }
    });
  };

  input?.addEventListener('input', updateList);
  input?.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (currentResults.length) {
        activeIndex = (activeIndex + 1) % currentResults.length;
        syncSelectionHighlight();
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (currentResults.length) {
        activeIndex = (activeIndex - 1 + currentResults.length) % currentResults.length;
        syncSelectionHighlight();
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      executeEntry(activeIndex);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeCommandPalette();
    }
  });

  resultsEl?.addEventListener('click', (e) => {
    const qvBtn = e.target.closest?.('[data-cmd-qv]');
    if (qvBtn) {
      const game = getGameById(qvBtn.getAttribute('data-cmd-qv'));
      closeCommandPalette();
      if (game) openGameQuickView(game);
      return;
    }
    const runBtn = e.target.closest?.('[data-cmd-run]');
    if (runBtn) {
      executeEntry(Number(runBtn.getAttribute('data-cmd-run')));
    }
  });

  dlg.querySelector('[data-cmd-close]')?.addEventListener('click', closeCommandPalette);
  dlg.addEventListener('cancel', (e) => {
    e.preventDefault();
    closeCommandPalette();
  });

  let pressedOutside = false;
  const isOutside = (e) => {
    const r = dlg.getBoundingClientRect?.();
    if (!r || r.width === 0) return false;
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  dlg.addEventListener('pointerdown', (e) => { pressedOutside = isOutside(e); });
  dlg.addEventListener('pointerup', (e) => { if (pressedOutside && isOutside(e)) closeCommandPalette(); });

  dlg._refreshResults = updateList;
  updateList();
  return dlg;
}

export function openCommandPalette(initialQuery = '') {
  const dlg = renderCommandPaletteDialog();
  const input = dlg.querySelector('#cmd-palette-input');
  if (input) {
    input.placeholder = t('ui.commandPlaceholder');
    input.value = initialQuery;
  }
  dlg._refreshResults?.();

  if (typeof dlg.showModal === 'function') {
    try {
      if (!dlg.open) dlg.showModal();
    } catch {
      dlg.setAttribute('open', '');
    }
  } else {
    dlg.setAttribute('open', '');
  }
  input?.focus?.();
}

export function closeCommandPalette() {
  const dlg = document.getElementById('command-palette-dialog');
  if (!dlg) return;
  if (typeof dlg.close === 'function') {
    try {
      if (dlg.open) dlg.close();
      return;
    } catch {
      // Fallback
    }
  }
  dlg.removeAttribute('open');
}

export function bindCommandPaletteGlobalShortcuts(onAction) {
  onCommandCallback = onAction;
  if (globalBound || typeof document === 'undefined') return;
  globalBound = true;

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      const dlg = document.getElementById('command-palette-dialog');
      if (dlg && (dlg.open || dlg.hasAttribute('open'))) {
        closeCommandPalette();
      } else {
        openCommandPalette();
      }
    }
  });
}
