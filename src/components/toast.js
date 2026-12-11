import { escapeHtml, iconSvg } from '../utils/helpers.js';

const TOAST_ICONS = {
  info: 'info',
  success: 'check',
  warning: 'alert',
  error: 'alert'
};

export function showToast({ message, type = 'info', duration = 3400 } = {}) {
  const root = document.getElementById('toast-root');
  if (!root || !message) return;

  while (root.children.length >= 4) {
    root.removeChild(root.firstElementChild);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
  toast.innerHTML = `
    <div class="toast__content">
      <span>${iconSvg(TOAST_ICONS[type] || 'info', 18)}</span>
      <span>${escapeHtml(message)}</span>
    </div>
    <button type="button" class="btn btn--ghost btn--sm" aria-label="Dismiss notification" style="min-width:34px;min-height:34px;padding:0;">
      ${iconSvg('close', 16)}
    </button>
  `;

  const dismiss = () => {
    if (toast.parentNode) {
      toast.parentNode.removeChild(toast);
    }
  };

  toast.querySelector('button')?.addEventListener('click', dismiss);
  root.appendChild(toast);

  if (duration > 0) {
    window.setTimeout(dismiss, duration);
  }
}
