import { attachSwipeToDismiss } from '../utils/gestures.js';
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

  const dedupeKey = `${type}:${String(message).trim()}`;
  const existing = [...root.children].find((el) => el.dataset.toastKey === dedupeKey);
  if (existing) {
    if (existing._dismissTimer) {
      window.clearTimeout(existing._dismissTimer);
    }
    if (duration > 0) {
      existing._dismissTimer = window.setTimeout(() => {
        existing._cleanupSwipe?.();
        if (existing.parentNode) existing.parentNode.removeChild(existing);
      }, duration);
    }
    return;
  }

  while (root.children.length >= 4) {
    const oldest = root.firstElementChild;
    if (oldest?._dismissTimer) window.clearTimeout(oldest._dismissTimer);
    oldest?._cleanupSwipe?.();
    root.removeChild(oldest);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.dataset.toastKey = dedupeKey;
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
    if (toast._dismissTimer) {
      window.clearTimeout(toast._dismissTimer);
      toast._dismissTimer = null;
    }
    toast._cleanupSwipe?.();
    toast._cleanupSwipe = null;
    if (toast.parentNode) {
      toast.parentNode.removeChild(toast);
    }
  };

  toast._cleanupSwipe = attachSwipeToDismiss(toast, {
    axis: 'x',
    threshold: 72,
    onDismiss: dismiss
  });

  toast.querySelector('button')?.addEventListener('click', dismiss);
  root.appendChild(toast);

  if (duration > 0) {
    toast._dismissTimer = window.setTimeout(dismiss, duration);
  }
}
