import { escapeHtml } from './helpers.js';

const CONFETTI_COLORS = ['#2563EB', '#FACC15', '#10B981', '#EF4444', '#6366F1', '#EC4899', '#F97316'];

export function prefersReducedMotion() {
  if (typeof document !== 'undefined' && document.documentElement?.getAttribute('data-reduced-motion') === 'true') {
    return true;
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return Boolean(window.matchMedia('(prefers-reduced-motion: reduce)')?.matches);
  }
  return false;
}

export function launchConfetti(container, count = 30) {
  if (!container || prefersReducedMotion()) return;
  container.querySelectorAll('.mindora-confetti-layer').forEach((n) => n.remove());

  const prevPos = container.style.position;
  if (!prevPos) container.style.position = 'relative';

  const layer = document.createElement('div');
  layer.className = 'mindora-confetti-layer';
  layer.setAttribute('aria-hidden', 'true');

  const items = [];
  for (let i = 0; i < count; i += 1) {
    const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    const left = 6 + ((i * 73) % 88);
    const tx = ((i % 2 === 0 ? 1 : -1) * (18 + ((i * 19) % 64))).toFixed(0);
    const rot = ((i % 2 === 0 ? 1 : -1) * (220 + ((i * 47) % 340))).toFixed(0);
    const delay = ((i % 7) * 45).toFixed(0);
    const dur = (1150 + (i % 5) * 160).toFixed(0);
    const w = i % 3 === 0 ? 10 : 7;
    const h = i % 3 === 0 ? 10 : 14;
    items.push(
      `<i class="mindora-confetti-piece" style="left:${left}%;background:${color};width:${w}px;height:${h}px;--tx:${tx}px;--rot:${rot}deg;animation-delay:${delay}ms;animation-duration:${dur}ms;"></i>`
    );
  }
  layer.innerHTML = items.join('');
  container.appendChild(layer);

  window.setTimeout(() => {
    layer.remove();
  }, 2100);
}

export function showGameIntroSplash(container, {
  title = '',
  subtitle = '',
  badgeText = '',
  variantClass = '',
  emblemHtml = '',
  extraAttr = '',
  durationMs = 820
} = {}) {
  if (!container) return null;
  container.querySelectorAll('.game-intro-overlay').forEach((n) => n.remove());

  const overlay = document.createElement('div');
  overlay.className = `game-intro-overlay ${variantClass}`.trim();
  overlay.setAttribute('data-game-intro', 'true');
  if (extraAttr) overlay.setAttribute(extraAttr, 'true');
  overlay.setAttribute('role', 'status');
  overlay.setAttribute('aria-live', 'polite');

  overlay.innerHTML = `
    <div class="game-intro-banner animate-intro-pop">
      ${badgeText ? `<span class="game-intro-banner__badge">${escapeHtml(badgeText)}</span>` : ''}
      ${emblemHtml ? `<div class="game-intro-banner__emblem">${emblemHtml}</div>` : ''}
      <strong class="game-intro-banner__title">${escapeHtml(title)}</strong>
      ${subtitle ? `<span class="game-intro-banner__sub">${escapeHtml(subtitle)}</span>` : ''}
    </div>
  `;

  let timer = null;
  const dismiss = () => {
    if (timer) window.clearTimeout(timer);
    timer = null;
    overlay.classList.add('is-leaving');
    window.setTimeout(() => overlay.remove(), prefersReducedMotion() ? 0 : 180);
  };

  overlay.addEventListener('click', dismiss, { once: true });
  container.appendChild(overlay);
  timer = window.setTimeout(dismiss, prefersReducedMotion() ? 220 : durationMs);

  return () => {
    if (timer) window.clearTimeout(timer);
    overlay.remove();
  };
}

export function popCalloutBadge(anchorEl, text, variant = 'gold') {
  if (!anchorEl) return;
  const badge = document.createElement('span');
  badge.className = `table-callout-pop table-callout-pop--${variant}`;
  badge.textContent = text;
  anchorEl.appendChild(badge);
  window.setTimeout(() => badge.remove(), 980);
}

export function flyToTarget(sourceEl, targetEl = null, { label = '★', durationMs = 520 } = {}) {
  if (typeof document === 'undefined' || !sourceEl) return false;

  const fallbackTarget = targetEl || [...document.querySelectorAll('[data-favorites-dock]')].find((el) => {
    const r = el.getBoundingClientRect?.();
    return r && r.width > 0 && r.height > 0;
  }) || document.querySelector('[data-favorites-dock]');
  const srcRect = sourceEl.getBoundingClientRect?.() || { left: 24, top: 24, width: 32, height: 32 };
  const dstRect = fallbackTarget?.getBoundingClientRect?.() || {
    left: (window.innerWidth || 390) - 84,
    top: (window.innerHeight || 844) - 88,
    width: 44,
    height: 36
  };

  const particle = document.createElement('span');
  particle.className = 'fly-to-tray-badge';
  particle.setAttribute('aria-hidden', 'true');
  particle.textContent = label ? `★ ${label}` : '★';

  const startX = srcRect.left + srcRect.width / 2;
  const startY = srcRect.top + srcRect.height / 2;
  const endX = dstRect.left + dstRect.width / 2;
  const endY = dstRect.top + dstRect.height / 2;
  const dx = endX - startX;
  const dy = endY - startY;

  particle.style.left = `${startX}px`;
  particle.style.top = `${startY}px`;
  document.body.appendChild(particle);

  const reduce = prefersReducedMotion();
  if (!reduce) {
    const raf = typeof window.requestAnimationFrame === 'function' ? window.requestAnimationFrame : (cb) => setTimeout(cb, 16);
    raf(() => {
      particle.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(0.72)`;
      particle.style.opacity = '0.2';
    });
  }

  window.setTimeout(() => {
    particle.remove();
    if (fallbackTarget) {
      fallbackTarget.classList.add('is-receiving-fly');
      window.setTimeout(() => fallbackTarget.classList.remove('is-receiving-fly'), 280);
    }
  }, reduce ? 220 : durationMs);

  return true;
}

