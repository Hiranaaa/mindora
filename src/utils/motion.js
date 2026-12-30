import { prefersReducedMotion } from './fx.js';

let globalScrollAttached = false;

export function formatCounterValue(val, decimals = 0, prefix = '', suffix = '') {
  const num = Number(val) || 0;
  const formatted = decimals > 0
    ? num.toFixed(decimals)
    : new Intl.NumberFormat('en-US').format(Math.round(num));
  return `${prefix}${formatted}${suffix}`;
}

export function animateCounters(rootEl = document) {
  if (!rootEl) return;
  const targets = [...rootEl.querySelectorAll('[data-counter]')];
  if (!targets.length) return;

  const reduce = prefersReducedMotion() || typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function';

  const runCounter = (el) => {
    if (el.dataset.counterDone === 'true') return;
    el.dataset.counterDone = 'true';
    const targetVal = Number(el.getAttribute('data-counter') || '0');
    const decimals = Number(el.getAttribute('data-counter-decimals') || '0');
    const prefix = el.getAttribute('data-counter-prefix') || '';
    const suffix = el.getAttribute('data-counter-suffix') || '';

    if (reduce || targetVal === 0) {
      el.textContent = formatCounterValue(targetVal, decimals, prefix, suffix);
      return;
    }

    const duration = 640;
    const start = performance.now();
    const tick = (now) => {
      const elapsed = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      el.textContent = formatCounterValue(targetVal * eased, decimals, prefix, suffix);
      if (elapsed < 1) {
        window.requestAnimationFrame(tick);
      } else {
        el.textContent = formatCounterValue(targetVal, decimals, prefix, suffix);
      }
    };
    window.requestAnimationFrame(tick);
  };

  if (reduce || typeof window.IntersectionObserver !== 'function') {
    targets.forEach(runCounter);
    return () => {};
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        runCounter(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  targets.forEach((el) => observer.observe(el));
  return () => observer.disconnect();
}

export function initScrollRevealAndParallax(rootEl = document) {
  if (!rootEl || typeof window === 'undefined') return () => {};
  const revealSelectors = '.reveal-fade-up, .reveal-zoom-in, .reveal-blur-focus, .reveal-clip, .text-highlight';
  const elements = [...rootEl.querySelectorAll(revealSelectors)];

  const markAllRevealed = () => {
    elements.forEach((el) => el.classList.add('is-revealed'));
  };

  if (prefersReducedMotion() || typeof window.IntersectionObserver !== 'function') {
    markAllRevealed();
    return () => {};
  }

  const supportsViewTimeline = Boolean(
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports('(animation-timeline: view()) and (animation-range: entry)')
  );

  // Immediately reveal elements near the top fold so initial paint is crisp,
  // and observe below-the-fold sections for scroll entry choreography.
  const vh = window.innerHeight || 800;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-revealed');
        observer.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });

  elements.forEach((el) => {
    const rect = typeof el.getBoundingClientRect === 'function' ? el.getBoundingClientRect() : null;
    if (!rect || rect.top < vh * 0.92 || supportsViewTimeline) {
      el.classList.add('is-revealed');
    } else {
      el.classList.add('is-pending-reveal');
      observer.observe(el);
    }
  });

  // Fallback subtle parallax listener only when CSS view-timeline is unavailable
  const parallaxLayers = [...rootEl.querySelectorAll('[data-parallax-speed]')];
  let onScrollParallax = null;
  if (!supportsViewTimeline && parallaxLayers.length > 0) {
    onScrollParallax = () => {
      const sy = window.scrollY || 0;
      parallaxLayers.forEach((layer) => {
        const speed = Number(layer.getAttribute('data-parallax-speed') || '0.08');
        const shift = Math.max(-24, Math.min(24, sy * speed));
        layer.style.setProperty('--parallax-y', `${shift.toFixed(1)}px`);
      });
    };
    window.addEventListener('scroll', onScrollParallax, { passive: true });
    onScrollParallax();
  }

  return () => {
    observer.disconnect();
    if (onScrollParallax) {
      window.removeEventListener('scroll', onScrollParallax);
    }
  };
}

export function bindFlipCards(rootEl = document) {
  if (!rootEl) return () => {};
  const handlers = [];
  rootEl.querySelectorAll('[data-flip-card]').forEach((card) => {
    const toggle = (force) => {
      const next = typeof force === 'boolean' ? force : !card.classList.contains('is-flipped');
      card.classList.toggle('is-flipped', next);
      card.querySelectorAll('[data-flip-trigger]').forEach((btn) => {
        btn.setAttribute('aria-pressed', next ? 'true' : 'false');
      });
    };
    card.querySelectorAll('[data-flip-trigger]').forEach((btn) => {
      const onClick = () => toggle();
      btn.addEventListener('click', onClick);
      handlers.push(() => btn.removeEventListener('click', onClick));
    });
  });
  return () => handlers.forEach((fn) => fn());
}

export function syncGlobalScrollState() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const scrollY = window.scrollY || document.documentElement.scrollTop || 0;
  const maxScroll = Math.max(1, (document.documentElement.scrollHeight || 0) - (window.innerHeight || 0));
  const pct = Math.max(0, Math.min(1, scrollY / maxScroll));

  const header = document.querySelector('.site-header');
  if (header) {
    header.classList.toggle('is-scrolled', scrollY > 10);
  }

  const bar = document.getElementById('scroll-progress-bar');
  if (bar) {
    bar.style.setProperty('--scroll-progress', pct.toFixed(4));
  }

  const topBtn = document.getElementById('mindora-top-btn');
  if (topBtn) {
    topBtn.hidden = scrollY < 320;
  }

  const pill = document.getElementById('floating-resume-pill');
  if (pill) {
    pill.classList.toggle('is-docked', scrollY > 180);
  }
}

export function initGlobalScrollTracker() {
  if (typeof window === 'undefined') return;
  if (!globalScrollAttached) {
    globalScrollAttached = true;
    window.addEventListener('scroll', syncGlobalScrollState, { passive: true });
    window.addEventListener('resize', syncGlobalScrollState, { passive: true });
  }
  syncGlobalScrollState();
}

export function runWithViewTransition(updateFn) {
  if (typeof document !== 'undefined' && typeof document.startViewTransition === 'function' && !prefersReducedMotion()) {
    return document.startViewTransition(() => updateFn());
  }
  updateFn();
  return null;
}
