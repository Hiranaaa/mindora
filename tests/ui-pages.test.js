import { describe, it, expect, beforeEach } from 'vitest';
import { renderNavbar } from '../src/components/navbar.js';
import { renderGameCard } from '../src/components/game-card.js';
import { renderHomePage } from '../src/pages/home.js';
import { renderGamesPage } from '../src/pages/games.js';
import { renderBrainTrainingPage } from '../src/pages/brain-training.js';
import { renderLeaderboardPage } from '../src/pages/leaderboard.js';
import { renderMultiplayerHubPage } from '../src/pages/multiplayer.js';
import { renderSettingsPage } from '../src/pages/settings.js';
import { showToast } from '../src/components/toast.js';
import { applySettingsToDocument, getSettings, saveSettings, toggleTheme } from '../src/services/storage.js';
import { GAMES_CATALOG } from '../src/utils/constants.js';

describe('UI pages, dual-theme toggle & navigation UX', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    document.body.innerHTML = '<div id="app"></div><div id="modal-root"></div><div id="toast-root"></div>';
  });

  it('renders 5 non-duplicate desktop nav links, quick search, and Sun/Moon theme toggle', () => {
    const html = renderNavbar({ activeRoute: '/', profile: { username: 'Player-1', level: 1, avatarId: 'avatar-01' } });
    const wrap = document.createElement('div');
    wrap.innerHTML = html;
    const navLinks = [...wrap.querySelectorAll('.primary-nav__link')];
    expect(navLinks).toHaveLength(5);
    expect(navLinks.some((a) => a.getAttribute('href') === '#/profile')).toBe(false);
    expect(navLinks.some((a) => a.textContent.trim() === 'Arena')).toBe(true);
    expect(wrap.querySelector('#navbar-search-form')).not.toBeNull();
    expect(wrap.querySelector('#navbar-theme-toggle')).not.toBeNull();
  });

  it('persists and toggles Playground Pop (light) <-> Midnight Console (dark) theme on documentElement', () => {
    expect(getSettings().theme).toBe('light');
    applySettingsToDocument();
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');

    const dark = toggleTheme();
    expect(dark.theme).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

    const backLight = toggleTheme();
    expect(backLight.theme).toBe('light');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });

  it('syncs Settings Midnight Console switch with stored theme', () => {
    saveSettings({ theme: 'light' });
    const view = renderSettingsPage();
    const wrap = document.createElement('div');
    wrap.innerHTML = view.html;
    view.onMount(wrap);
    const sw = wrap.querySelector('#settings-theme-switch');
    expect(sw).not.toBeNull();
    expect(sw.getAttribute('aria-checked')).toBe('false');
    sw.click();
    expect(sw.getAttribute('aria-checked')).toBe('true');
    expect(getSettings().theme).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('renders clean Playground Pop stretched-link game cards with independent rules button', () => {
    const wrap = document.createElement('div');
    wrap.innerHTML = renderGameCard(GAMES_CATALOG[0]);
    expect(wrap.querySelector('.game-card__link')).not.toBeNull();
    expect(wrap.querySelector('[data-open-rules="chess"]')).not.toBeNull();
    expect(wrap.querySelector('.game-card__xp')?.textContent).toContain('XP');
  });

  it('renders game-first Home with Hero Diorama, Surprise Me, and live category filtering', () => {
    const view = renderHomePage();
    const wrap = document.createElement('div');
    wrap.innerHTML = view.html;
    view.onMount(wrap);
    expect(wrap.querySelector('#home-quick-join-form')).toBeNull();
    expect(wrap.querySelector('#home-surprise-btn')).not.toBeNull();
    expect(wrap.querySelector('.hero-diorama-img')).not.toBeNull();

    // Clicking Card Tables filters featured grid live to 2 card games (UNO & UNO 2v2)
    wrap.querySelector('[data-home-cat="card"]').click();
    const cards = wrap.querySelectorAll('#home-featured-grid .game-card');
    expect(cards).toHaveLength(2);
  });

  it('renders Games Library with Surprise Me button and supports ?q= initial query filter', () => {
    const view = renderGamesPage({ queryParams: new URLSearchParams('q=chess') });
    const wrap = document.createElement('div');
    wrap.innerHTML = view.html;
    view.onMount(wrap);
    expect(wrap.querySelector('#library-surprise-btn')).not.toBeNull();
    expect(wrap.querySelectorAll('#library-results-container .game-card')).toHaveLength(1);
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

  it('renders organized Arena Hub with player pass, live quick-match preview, and visual open-table cards', () => {
    const view = renderMultiplayerHubPage();
    const wrap = document.createElement('div');
    wrap.innerHTML = view.html;
    view.onMount(wrap);

    expect(wrap.querySelector('.arena-hero__pass')).not.toBeNull();
    expect(wrap.querySelectorAll('.arena-action-card')).toHaveLength(2);
    expect(wrap.querySelectorAll('.arena-room-card').length).toBeGreaterThanOrEqual(3);

    const sel = wrap.querySelector('#quick-match-game');
    sel.value = 'chess';
    sel.dispatchEvent(new Event('change'));
    expect(wrap.querySelector('#quick-match-preview-title')?.textContent).toBe('Chess');
    expect(wrap.querySelector('#quick-match-preview-meta')?.textContent).toContain('2');

    wrap.querySelector('#hub-join-input').value = 'NO';
    wrap.querySelector('#hub-join-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(wrap.querySelector('#hub-join-error')?.textContent).toContain('6');
  });
});
