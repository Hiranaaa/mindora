import { getLocalizedGame, t } from '../services/i18n.js';
import { CATEGORY_LABELS } from '../utils/constants.js';
import { escapeHtml, iconSvg } from '../utils/helpers.js';

let activeCleanup = null;
let previousFocus = null;

export function closeModal() {
  const root = document.getElementById('modal-root');
  if (root) {
    root.innerHTML = '';
  }
  if (activeCleanup) {
    activeCleanup();
    activeCleanup = null;
  }
  if (previousFocus && typeof previousFocus.focus === 'function') {
    previousFocus.focus();
  }
  previousFocus = null;
}

export function openModal({
  title = '',
  bodyHtml = '',
  footerHtml = '',
  closeOnBackdrop = true,
  maxWidth = '520px',
  onMount = null
} = {}) {
  closeModal();
  const root = document.getElementById('modal-root');
  if (!root) return;

  previousFocus = document.activeElement;

  root.innerHTML = `
    <div class="modal-backdrop" data-modal-backdrop="true">
      <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="modal-title" style="max-width:${escapeHtml(maxWidth)};">
        <div class="modal-dialog__header">
          <h2 id="modal-title" class="card-h3">${escapeHtml(title)}</h2>
          <button type="button" class="btn btn--ghost btn--icon" data-modal-close aria-label="Close modal">
            ${iconSvg('close', 18)}
          </button>
        </div>
        <div class="modal-dialog__body">
          ${bodyHtml}
        </div>
        ${footerHtml ? `<div class="modal-dialog__footer">${footerHtml}</div>` : ''}
      </div>
    </div>
  `;

  const handleKeydown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeModal();
    }
  };

  document.addEventListener('keydown', handleKeydown);

  root.querySelectorAll('[data-modal-close]').forEach((btn) => {
    btn.addEventListener('click', closeModal);
  });

  if (closeOnBackdrop) {
    root.querySelector('[data-modal-backdrop]')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) {
        closeModal();
      }
    });
  }

  activeCleanup = () => {
    document.removeEventListener('keydown', handleKeydown);
  };

  const dialog = root.querySelector('.modal-dialog');
  const firstFocusable = dialog?.querySelector('button, [href], input, select, [tabindex]:not([tabindex="-1"])');
  firstFocusable?.focus();

  if (typeof onMount === 'function') {
    onMount(root, closeModal);
  }
}

export function openGameRulesModal(rawGame) {
  if (!rawGame) return;
  const game = getLocalizedGame(rawGame);
  const rulesList = (game.rules || [])
    .map((rule, idx) => `
      <li style="display:flex;gap:12px;align-items:flex-start;">
        <span class="badge badge--navy tabular-nums">${idx + 1}</span>
        <span>${escapeHtml(rule)}</span>
      </li>
    `)
    .join('');

  const bodyHtml = `
    <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
      <span class="badge badge--neutral">${escapeHtml(CATEGORY_LABELS[game.category] || game.category)}</span>
      <span class="badge badge--navy">${escapeHtml(game.modeBadge)}</span>
      <span class="badge badge--neutral">${escapeHtml(game.difficulty)}</span>
    </div>
    <p style="color:var(--ink-secondary);">${escapeHtml(game.description)}</p>
    <div style="display:flex;flex-direction:column;gap:10px;padding-top:4px;">
      <p class="eyebrow">${escapeHtml(t('play.howToPlay'))}</p>
      <ul style="display:flex;flex-direction:column;gap:10px;">
        ${rulesList}
      </ul>
    </div>
  `;

  const footerHtml = `
    <button type="button" class="btn btn--secondary" data-modal-close>${escapeHtml(t('play.close'))}</button>
    <a href="${escapeHtml(game.route)}" class="btn btn--primary" data-modal-launch>
      ${iconSvg('play', 16)}
      <span>${escapeHtml(t('play.playNow'))}</span>
    </a>
  `;

  openModal({
    title: `${game.title} — ${t('play.rules')}`,
    bodyHtml,
    footerHtml,
    onMount: (root) => {
      root.querySelector('[data-modal-launch]')?.addEventListener('click', () => closeModal());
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
      <button type="button" class="btn btn--secondary" data-modal-close>${escapeHtml(cancelLabel)}</button>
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
