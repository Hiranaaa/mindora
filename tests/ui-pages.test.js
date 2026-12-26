import { describe, it, expect, beforeEach } from 'vitest';
import { renderNavbar } from '../src/components/navbar.js';
import { renderGameCard } from '../src/components/game-card.js';
import { renderHomePage } from '../src/pages/home.js';
import { renderGamesPage } from '../src/pages/games.js';
import { renderBrainTrainingPage } from '../src/pages/brain-training.js';
import { renderLeaderboardPage } from '../src/pages/leaderboard.js';
import { showToast } from '../src/components/toast.js';
import { GAMES_CATALOG } from '../src/utils/constants.js';

describe('UI pages & navigation UX', () => {
  beforeEach(() => {
    localStorage.clear();
    document.body.innerHTML = '<div id="app"></div><div id="modal-root"></div><div id="toast-root"></div>';
  });

  it('renders 5 non-duplicate desktop nav links (no Profile duplicate) and Arena label', () => {
    const html = renderNavbar({ activeRoute: '/', profile: { username: 'Player-1', level: 1, avatarId: 'avatar-01' } });
    const wrap = document.createElement('div');
    wrap.innerHTML = html;
    const navLinks = [...wrap.querySelectorAll('.primary-nav__link')];
    expect(navLinks).toHaveLength(5);
    expect(navLinks.some((a) => a.getAttribute('href') === '#/profile')).toBe(false);
    expect(navLinks.some((a) => a.textContent.trim() === 'Arena')).toBe(true);
  });

  it('renders stretched-link clickable game cards with independent rules button', () => {
    const wrap = document.createElement('div');
    wrap.innerHTML = renderGameCard(GAMES_CATALOG[0]);
    expect(wrap.querySelector('.game-card__link')).not.toBeNull();
    expect(wrap.querySelector('[data-open-rules="chess"]')).not.toBeNull();
  });

  it('renders Home Club Lounge without room-code form and with Surprise Me button', () => {
    const view = renderHomePage();
    const wrap = document.createElement('div');
    wrap.innerHTML = view.html;
    expect(wrap.querySelector('#home-quick-join-form')).toBeNull();
    expect(wrap.querySelector('#home-surprise-btn')).not.toBeNull();
  });

  it('renders Games Library with Surprise Me button', () => {
    const view = renderGamesPage();
    const wrap = document.createElement('div');
    wrap.innerHTML = view.html;
    expect(wrap.querySelector('#library-surprise-btn')).not.toBeNull();
  });

  it('shows honest 0% readiness on Brain Training Hub for a fresh user', () => {
    const view = renderBrainTrainingPage();
    expect(view.html).toContain('0%');
  });

  it('uses proper role="tab" and aria-selected on Leaderboard timeframe tabs', () => {
    const view = renderLeaderboardPage();
    const wrap = document.createElement('div');
    wrap.innerHTML = view.html;
    const tabs = [...wrap.querySelectorAll('[role="tab"]')];
    expect(tabs).toHaveLength(3);
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
  });

  it('deduplicates rapid identical toast messages instead of stacking them', () => {
    showToast({ message: 'Preference saved.', type: 'success' });
    showToast({ message: 'Preference saved.', type: 'success' });
    showToast({ message: 'Preference saved.', type: 'success' });
    expect(document.querySelectorAll('#toast-root .toast')).toHaveLength(1);
  });
});
