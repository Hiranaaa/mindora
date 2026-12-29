import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { mountUnoGame } from '../src/games/uno/uno.js';
import { createInitialChessState, pickChessBotMove } from '../src/games/chess/chess-engine.js';
import { setLanguage } from '../src/services/i18n.js';

describe('UNO tactile cards, 1-card UNO rule, emotes & Chess Level 1-10 AI', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    setLanguage('en');
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('disables UNO callout button unless holding 1 card, shows visible opponent card fans, intro splash, and omits level bar', () => {
    const root = document.createElement('div');
    const cleanup = mountUnoGame(root, {
      game: { id: 'uno', title: 'UNO', category: 'card', xpBase: 60 },
      teamMode: false
    });

    const unoBtn = root.querySelector('#uno-callout-btn');
    expect(unoBtn).not.toBeNull();
    expect(unoBtn.disabled).toBe(true);
    expect(root.querySelector('[data-game-level-select="uno"]')).toBeNull();
    expect(root.querySelector('.uno-dir-ring')).not.toBeNull();

    // All 3 opponent seats must display fanned card backs
    const seats = root.querySelectorAll('[data-uno-seat]');
    expect(seats).toHaveLength(3);
    seats.forEach((seat) => {
      expect(seat.querySelectorAll('.uno-fan__card').length).toBeGreaterThanOrEqual(5);
    });

    // Intro splash banner must appear when round begins
    expect(root.querySelector('[data-uno-intro]')).not.toBeNull();

    const emoteBtns = root.querySelectorAll('[data-uno-emote]');
    expect(emoteBtns.length).toBeGreaterThanOrEqual(4);

    emoteBtns[0].click();
    const bubble = root.querySelector('.uno-bubble--human');
    expect(bubble).not.toBeNull();
    expect(bubble.textContent).toContain('Nice');

    cleanup();
  });

  it('renders Indonesian UNO controls & emotes when language is set to ID', () => {
    setLanguage('id');
    const root = document.createElement('div');
    const cleanup = mountUnoGame(root, {
      game: { id: 'uno-2v2', title: 'UNO 2v2', category: 'card', xpBase: 80 },
      teamMode: true
    });

    expect(root.querySelector('#uno-callout-btn').textContent).toContain('sisa 1');
    const firstEmote = root.querySelector('[data-uno-emote]');
    expect(firstEmote.textContent).toContain('Mantap');

    cleanup();
  });

  it('picks valid legal Chess bot moves at both Level 1 (Easy) and Level 10 (Master)', () => {
    const state = createInitialChessState();
    state.turn = 'b';
    const easyMove = pickChessBotMove(state, 'b', 1);
    const masterMove = pickChessBotMove(state, 'b', 10);
    expect(easyMove).not.toBeNull();
    expect(masterMove).not.toBeNull();
    expect(easyMove.fromR).toBeLessThanOrEqual(1);
    expect(masterMove.fromR).toBeLessThanOrEqual(1);
  });
});
