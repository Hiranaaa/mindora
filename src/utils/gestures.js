import { prefersReducedMotion } from './fx.js';
import { t } from '../services/i18n.js';

export function attachSwipeToDismiss(el, {
  axis = 'x',
  threshold = 78,
  dragHandle = null,
  onDismiss = null
} = {}) {
  if (!el || typeof window === 'undefined') return () => {};

  const targetHandle = dragHandle || el;
  let dragging = false;
  let startX = 0;
  let startY = 0;
  let currentDelta = 0;

  const resetVisual = () => {
    el.style.transition = prefersReducedMotion() ? 'none' : 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease';
    el.style.transform = '';
    el.style.opacity = '';
  };

  const onPointerDown = (e) => {
    if (e.button && e.button !== 0) return;
    if (!dragHandle && e.target?.closest?.('button, a, input, select, textarea')) return;
    dragging = true;
    startX = e.clientX ?? 0;
    startY = e.clientY ?? 0;
    currentDelta = 0;
    el.style.transition = 'none';
  };

  const onPointerMove = (e) => {
    if (!dragging) return;
    const dx = (e.clientX ?? startX) - startX;
    const dy = (e.clientY ?? startY) - startY;

    if (axis === 'x') {
      if (Math.abs(dy) > Math.abs(dx) * 1.4 && Math.abs(currentDelta) < 8) return;
      currentDelta = dx;
      const ratio = Math.min(1, Math.abs(dx) / (threshold * 1.6));
      el.style.transform = `translate3d(${dx.toFixed(1)}px, 0, 0)`;
      el.style.opacity = String(Math.max(0.25, 1 - ratio * 0.7));
    } else {
      currentDelta = Math.max(0, dy);
      if (currentDelta <= 0) return;
      const ratio = Math.min(1, currentDelta / (threshold * 2.2));
      el.style.transform = `translate3d(0, ${currentDelta.toFixed(1)}px, 0)`;
      el.style.opacity = String(Math.max(0.35, 1 - ratio * 0.55));
    }
  };

  const onPointerUp = () => {
    if (!dragging) return;
    dragging = false;
    if (Math.abs(currentDelta) >= threshold) {
      if (prefersReducedMotion()) {
        onDismiss?.();
        return;
      }
      el.style.transition = 'transform 160ms ease-out, opacity 160ms ease-out';
      if (axis === 'x') {
        const dir = currentDelta >= 0 ? 1 : -1;
        el.style.transform = `translate3d(${dir * 160}px, 0, 0)`;
      } else {
        el.style.transform = 'translate3d(0, 120%, 0)';
      }
      el.style.opacity = '0';
      window.setTimeout(() => onDismiss?.(), 150);
    } else {
      resetVisual();
    }
  };

  targetHandle.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);

  return () => {
    targetHandle.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
  };
}

export function attachPullToRefresh(container, {
  indicatorEl = null,
  triggerBtn = null,
  threshold = 64,
  onRefresh = null
} = {}) {
  if (!container || typeof window === 'undefined') return () => {};

  let pulling = false;
  let startY = 0;
  let pullDistance = 0;
  let isBusy = false;

  const updateIndicator = (dist, state = 'idle') => {
    if (!indicatorEl) return;
    indicatorEl.dataset.pullState = state;
    const textEl = indicatorEl.querySelector('[data-pull-label]');
    if (state === 'refreshing') {
      indicatorEl.style.height = '44px';
      indicatorEl.style.opacity = '1';
      if (textEl) textEl.textContent = t('ui.refreshing');
      return;
    }
    if (dist <= 4) {
      indicatorEl.style.height = '0px';
      indicatorEl.style.opacity = '0';
      return;
    }
    const capped = Math.min(72, dist * 0.55);
    indicatorEl.style.height = `${capped.toFixed(0)}px`;
    indicatorEl.style.opacity = String(Math.min(1, dist / threshold));
    if (textEl) {
      textEl.textContent = dist >= threshold ? t('ui.releaseToRefresh') : t('ui.pullToRefresh');
    }
  };

  const triggerRefresh = async () => {
    if (isBusy || typeof onRefresh !== 'function') return;
    isBusy = true;
    updateIndicator(threshold, 'refreshing');
    try {
      await onRefresh();
    } finally {
      isBusy = false;
      pullDistance = 0;
      updateIndicator(0, 'idle');
    }
  };

  const onTouchStart = (e) => {
    if (isBusy) return;
    const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
    if (scrollTop > 2) return;
    if (e.target?.closest?.('dialog, input, select, textarea, .snap-rail')) return;
    pulling = true;
    startY = e.touches?.[0]?.clientY ?? e.clientY ?? 0;
    pullDistance = 0;
  };

  const onTouchMove = (e) => {
    if (!pulling || isBusy) return;
    const y = e.touches?.[0]?.clientY ?? e.clientY ?? startY;
    const dy = y - startY;
    if (dy <= 0) {
      pullDistance = 0;
      updateIndicator(0, 'idle');
      return;
    }
    pullDistance = dy;
    updateIndicator(dy, dy >= threshold ? 'ready' : 'pulling');
  };

  const onTouchEnd = () => {
    if (!pulling) return;
    pulling = false;
    if (pullDistance >= threshold && !isBusy) {
      triggerRefresh();
    } else {
      pullDistance = 0;
      updateIndicator(0, 'idle');
    }
  };

  const onBtnClick = () => triggerRefresh();

  container.addEventListener('touchstart', onTouchStart, { passive: true });
  container.addEventListener('touchmove', onTouchMove, { passive: true });
  container.addEventListener('touchend', onTouchEnd, { passive: true });
  triggerBtn?.addEventListener('click', onBtnClick);

  return () => {
    container.removeEventListener('touchstart', onTouchStart);
    container.removeEventListener('touchmove', onTouchMove);
    container.removeEventListener('touchend', onTouchEnd);
    triggerBtn?.removeEventListener('click', onBtnClick);
  };
}
