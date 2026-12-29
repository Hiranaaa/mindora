import { getGameArtSvg } from './game-art.js';
import { showToast } from './toast.js';
import { getFavorites, isFavorite, toggleFavorite } from '../services/favorites.js';
import { getLocalizedGame, t } from '../services/i18n.js';
import { getGameLevelState, isLeveledGame } from '../services/levels.js';
import { CATEGORY_LABELS, getGameById } from '../utils/constants.js';
import { flyToTarget } from '../utils/fx.js';
import { attachSwipeToDismiss } from '../utils/gestures.js';
import { escapeHtml, iconSvg } from '../utils/helpers.js';

let activeCleanup = null;
let previousFocus = null;

function openNativeDialog(dialogEl) {
  if (!dialogEl) return;
  if (typeof dialogEl.showModal === 'function') {
    try {
      if (!dialogEl.open) dialogEl.showModal();
      return;
    } catch {
      // Fallback for test environments (e.g. jsdom)
    }
  }
  dialogEl.setAttribute('open', '');
}

function closeNativeDialog(dialogEl) {
  if (!dialogEl) return;
  if (typeof dialogEl.close === 'function') {
    try {
      if (dialogEl.open) dialogEl.close();
      return;
    } catch {
      // Fallback below
    }
  }
  dialogEl.removeAttribute('open');
}

export function closeModal() {
  const root = document.getElementById('modal-root');
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
  if (root) {
    const dlg = root.querySelector('dialog');
    if (dlg) closeNativeDialog(dlg);
    root.innerHTML = '';
  }
  if (previousFocus && typeof previousFocus.focus === 'function' && document.contains(previousFocus)) {
    previousFocus.focus();
  }
  previousFocus = null;
}

export function openModal({
  title = '',
  bodyHtml = '',
  footerHtml = '',
  stickyFooterHtml = '',
  closeOnBackdrop = true,
  maxWidth = '540px',
  isSheet = false,
  onMount = null
} = {}) {
  closeModal();
  const root = document.getElementById('modal-root');
  if (!root) return;

  previousFocus = document.activeElement;

  const sheetClass = isSheet ? 'mindora-dialog--sheet liquid-glass' : 'liquid-glass';
  const closeAttr = closeOnBackdrop ? 'closedby="any"' : 'closedby="closerequest"';

  root.innerHTML = `
    <dialog
      class="mindora-dialog ${sheetClass}"
      aria-labelledby="modal-title"
      ${closeAttr}
      style="max-width:${escapeHtml(maxWidth)};"
    >
      ${isSheet ? '<div class="bottom-sheet__handle" data-sheet-handle="true" aria-hidden="true"><span class="bottom-sheet__pill"></span></div>' : ''}
      <div class="modal-dialog__header">
        <h1 id="modal-title" class="card-h3">${escapeHtml(title)}</h1>
        <button type="button" class="btn btn--ghost btn--icon" data-modal-close aria-label="${escapeHtml(t('play.close'))}">
          ${iconSvg('close', 18)}
        </button>
      </div>
      <div class="modal-dialog__body">
        ${bodyHtml}
      </div>
      ${stickyFooterHtml ? `<div class="sticky-play-bar liquid-glass">${stickyFooterHtml}</div>` : ''}
      ${footerHtml ? `<div class="modal-dialog__footer">${footerHtml}</div>` : ''}
    </dialog>
  `;

  const dialog = root.querySelector('dialog.mindora-dialog');
  openNativeDialog(dialog);

  const handleKeydown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeModal();
    }
  };
  const handleCancel = (e) => {
    e.preventDefault();
    closeModal();
  };

  document.addEventListener('keydown', handleKeydown);
  dialog?.addEventListener('cancel', handleCancel);

  root.querySelectorAll('[data-modal-close]').forEach((btn) => {
    btn.addEventListener('click', closeModal);
  });

  // Fallback light-dismiss for engines without closedby="any" (pointer check avoids inner gap false-positives)
  let cleanupOutside = null;
  if (closeOnBackdrop && dialog) {
    let pressedOutside = false;
    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect?.();
      if (!r || r.width === 0) return false;
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const onPointerDown = (e) => { pressedOutside = isOutside(e); };
    const onPointerUp = (e) => { if (pressedOutside && isOutside(e)) closeModal(); };
    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    cleanupOutside = () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }

  let cleanupSwipe = null;
  if (isSheet && dialog) {
    const handleEl = dialog.querySelector('[data-sheet-handle]');
    cleanupSwipe = attachSwipeToDismiss(dialog, {
      axis: 'y',
      threshold: 76,
      dragHandle: handleEl || dialog.querySelector('.modal-dialog__header'),
      onDismiss: closeModal
    });
  }

  activeCleanup = () => {
    document.removeEventListener('keydown', handleKeydown);
    dialog?.removeEventListener('cancel', handleCancel);
    cleanupOutside?.();
    cleanupSwipe?.();
  };

  const firstFocusable = dialog?.querySelector('[autofocus], button, [href], input, select, [tabindex]:not([tabindex="-1"])');
  firstFocusable?.focus?.();

  if (typeof onMount === 'function') {
    onMount(root, closeModal);
  }
}

export function openBottomSheet({
  title = '',
  bodyHtml = '',
  stickyFooterHtml = '',
  maxWidth = '560px',
  onMount = null
} = {}) {
  openModal({
    title,
    bodyHtml,
    stickyFooterHtml,
    maxWidth,
    isSheet: true,
    closeOnBackdrop: true,
    onMount
  });
}

export function openGameQuickView(rawGame) {
  if (!rawGame) return;
  const game = getLocalizedGame(rawGame);
  const fav = isFavorite(game.id);
  const leveled = isLeveledGame(game.id);
  const lvState = leveled ? getGameLevelState(game.id) : null;

  const rulesList = (game.rules || [])
    .map((rule, idx) => `
      <li class="qv-rule-item">
        <span class="badge badge--navy tabular-nums">${idx + 1}</span>
        <span>${escapeHtml(rule)}</span>
      </li>
    `)
    .join('');

  const bodyHtml = `
    <div class="qv-hero reveal-zoom-in is-revealed">
      <div class="qv-hero__art">
        ${getGameArtSvg(game.id, { eager: true })}
      </div>
      <div class="qv-hero__meta">
        <div class="qv-badges snap-rail">
          <span class="badge badge--neutral">${escapeHtml(CATEGORY_LABELS[game.category] || game.category)}</span>
          <span class="badge badge--navy">${escapeHtml(game.modeBadge)}</span>
          <span class="badge badge--neutral">${escapeHtml(game.difficulty)}</span>
          ${leveled ? `<span class="badge badge--yellow tabular-nums">Lv.${lvState.currentLevel}/10</span>` : ''}
          <span class="badge badge--teal tabular-nums">+${game.xpBase} XP</span>
        </div>
        <p style="color:var(--ink-secondary);line-height:1.5;font-size:0.93rem;">${escapeHtml(game.description)}</p>
      </div>
    </div>

    <div style="display:flex;flex-direction:column;gap:10px;padding-top:4px;">
      <p class="eyebrow">${escapeHtml(t('play.howToPlay'))}</p>
      <ul style="display:flex;flex-direction:column;gap:10px;">
        ${rulesList}
      </ul>
    </div>
  `;

  const stickyFooterHtml = `
    <button
      type="button"
      class="btn ${fav ? 'btn--highlight' : 'btn--secondary'}"
      data-qv-favorite="${escapeHtml(game.id)}"
      aria-pressed="${fav ? 'true' : 'false'}"
    >
      ${iconSvg(fav ? 'bookmarkFilled' : 'bookmark', 16)}
      <span>${escapeHtml(fav ? t('ui.savedFavorite') : t('ui.saveFavorite'))}</span>
    </button>
    <a href="${escapeHtml(game.route)}" class="btn btn--primary btn--shimmer qv-play-cta" data-modal-launch>
      ${iconSvg('play', 16)}
      <span>${escapeHtml(t('play.playNow'))}</span>
    </a>
  `;

  openBottomSheet({
    title: `${game.title} — ${t('ui.quickView')}`,
    bodyHtml,
    stickyFooterHtml,
    maxWidth: '580px',
    onMount: (root) => {
      root.querySelector('[data-modal-launch]')?.addEventListener('click', () => closeModal());
      const favBtn = root.querySelector('[data-qv-favorite]');
      favBtn?.addEventListener('click', () => {
        const res = toggleFavorite(game.id);
        favBtn.setAttribute('aria-pressed', res.saved ? 'true' : 'false');
        favBtn.className = `btn ${res.saved ? 'btn--highlight' : 'btn--secondary'}`;
        favBtn.innerHTML = `${iconSvg(res.saved ? 'bookmarkFilled' : 'bookmark', 16)}<span>${escapeHtml(res.saved ? t('ui.savedFavorite') : t('ui.saveFavorite'))}</span>`;
        if (res.saved) {
          flyToTarget(favBtn, null, { label: game.title });
        }
        showToast({
          message: t(res.saved ? 'ui.savedToast' : 'ui.removedToast', { title: game.title }),
          type: res.saved ? 'success' : 'info',
          duration: 2200
        });
      });
    }
  });
}

export function openGameRulesModal(rawGame) {
  openGameQuickView(rawGame);
}

export function openFavoritesSheet() {
  const renderSheetContent = (root) => {
    const favIds = getFavorites();
    const games = favIds.map(getGameById).filter(Boolean).map(getLocalizedGame);
    if (!games.length) {
      return `
        <div class="empty-state" style="padding:var(--space-6);">
          <p class="empty-state__desc">${escapeHtml(t('ui.favoritesEmpty'))}</p>
          <a href="#/games" class="btn btn--primary" data-modal-launch>${escapeHtml(t('nav.games'))}</a>
        </div>
      `;
    }
    return `
      <div class="fav-sheet-list stagger-list">
        ${games.map((g) => `
          <div class="fav-sheet-row">
            <div class="fav-sheet-row__art">${getGameArtSvg(g.id, { eager: true })}</div>
            <div class="fav-sheet-row__meta">
              <strong>${escapeHtml(g.title)}</strong>
              <span>${escapeHtml(g.modeBadge)} · +${g.xpBase} XP</span>
            </div>
            <div class="fav-sheet-row__actions">
              <button type="button" class="btn btn--ghost btn--icon" data-fav-remove="${escapeHtml(g.id)}" aria-label="${escapeHtml(t('ui.removedToast', { title: g.title }))}">
                ${iconSvg('close', 16)}
              </button>
              <a href="${escapeHtml(g.route)}" class="btn btn--primary btn--sm" data-modal-launch>${escapeHtml(t('play.playNow'))}</a>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  };

  openBottomSheet({
    title: t('ui.favoritesTitle'),
    bodyHtml: renderSheetContent(),
    stickyFooterHtml: `<a href="#/games" class="btn btn--secondary btn--full" data-modal-launch>${escapeHtml(t('home.allGamesLink'))}</a>`,
    onMount: (root) => {
      const bindRows = () => {
        root.querySelectorAll('[data-modal-launch]').forEach((el) => {
          el.addEventListener('click', () => closeModal());
        });
        root.querySelectorAll('[data-fav-remove]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const id = btn.getAttribute('data-fav-remove');
            toggleFavorite(id);
            const body = root.querySelector('.modal-dialog__body');
            if (body) {
              body.innerHTML = renderSheetContent(root);
              bindRows();
            }
          });
        });
      };
      bindRows();
    }
  });
}

export function openConfirmModal({
  title = 'Confirm Action',
  message = 'Are you sure you want to continue?',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  onConfirm = null
} = {}) {
  openModal({
    title,
    bodyHtml: `<p style="color:var(--ink-secondary);">${escapeHtml(message)}</p>`,
    footerHtml: `
      <button type="button" class="btn btn--secondary" autofocus data-modal-close>${escapeHtml(cancelLabel)}</button>
      <button type="button" class="btn ${danger ? 'btn--danger' : 'btn--primary'}" data-confirm-action>${escapeHtml(confirmLabel)}</button>
    `,
    onMount: (root) => {
      root.querySelector('[data-confirm-action]')?.addEventListener('click', () => {
        closeModal();
        if (typeof onConfirm === 'function') {
          onConfirm();
        }
      });
    }
  });
}
