import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { getArenaGameConfig, createPrivateRoom, fillRoomWithBots } from '../src/services/supabase.js';
import { renderPlayShellPage } from '../src/pages/play-shell.js';
import { mountUnoGame } from '../src/games/uno/uno.js';
import { GAMES_CATALOG, AVATARS } from '../src/utils/constants.js';

describe('Arena config & Play Shell controller', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    document.body.innerHTML = '<div id="app"></div><div id="modal-root"></div><div id="toast-root"></div>';
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('locks per-game seat sizes and control types accurately', () => {
    expect(getArenaGameConfig('chess')).toMatchObject({ maxSeats: 2, controlType: 'chess_clock' });
    expect(getArenaGameConfig('quiz-battle')).toMatchObject({ maxSeats: 4, controlType: 'quiz_timer' });
    expect(getArenaGameConfig('typing-race')).toMatchObject({ maxSeats: 3, controlType: 'ai_pace' });
    expect(getArenaGameConfig('uno-2v2')).toMatchObject({ maxSeats: 4, controlType: 'ai_pace' });
    expect(getArenaGameConfig('ludo')).toMatchObject({ maxSeats: 4, controlType: 'ai_pace' });
    expect(getArenaGameConfig('memory-battle')).toMatchObject({ maxSeats: 2, controlType: 'ai_pace' });
  });

  it('auto-fills remaining seats up to locked maxSeats on start', () => {
    const room = createPrivateRoom({ gameId: 'ludo', autoFillBots: false });
    expect(room.maxSeats).toBe(4);
    const filled = fillRoomWithBots(room.code);
    expect(filled.players).toHaveLength(4);
  });

  it('updates catalog metadata with honest mode badges and 12 warm character avatar names', () => {
    expect(AVATARS).toHaveLength(12);
    expect(AVATARS[0].name).not.toBe('Hex Prism');
    expect(GAMES_CATALOG.find((g) => g.id === 'chess').modeBadge).toBe('vs AI · 2P');
    expect(GAMES_CATALOG.find((g) => g.id === 'uno-2v2').modeBadge).toBe('2v2 · vs AI');
  });

  it('hides topbar timer for self-timed games like Sudoku while keeping confirm-exit active mid-game', () => {
    const view = renderPlayShellPage({ routeParams: { slug: 'sudoku' } });
    const app = document.getElementById('app');
    app.innerHTML = view.html;
    const cleanup = view.onMount(app);
    const topTimer = app.querySelector('#play-shell-timer');
    expect(topTimer.hidden).toBe(true);

    // After 10s of active Sudoku play, Back must open the leave-confirmation modal
    vi.advanceTimersByTime(10000);
    app.querySelector('#play-back-btn').click();
    expect(document.getElementById('modal-root').textContent).toContain('Leave Sudoku?');
    cleanup();
  });

  it('skips leave confirmation modal once a Tic-Tac-Toe match finishes even after 10 seconds', () => {
    const view = renderPlayShellPage({ routeParams: { slug: 'tic-tac-toe' } });
    const app = document.getElementById('app');
    app.innerHTML = view.html;
    const cleanup = view.onMount(app);

    app.querySelector('[data-ttt-mode="local"]').click();
    app.querySelector('[data-ttt="0"]').click();
    app.querySelector('[data-ttt="3"]').click();
    app.querySelector('[data-ttt="1"]').click();
    app.querySelector('[data-ttt="4"]').click();
    app.querySelector('[data-ttt="2"]').click();

    vi.advanceTimersByTime(10000);
    app.querySelector('#play-back-btn').click();
    expect(document.getElementById('modal-root').innerHTML.trim()).toBe('');
    cleanup();
  });

  it('preserves lobby team A/B assignments in UNO 2v2 instead of overwriting by seat index', () => {
    const root = document.createElement('div');
    const cleanup = mountUnoGame(root, {
      game: GAMES_CATALOG.find((g) => g.id === 'uno-2v2'),
      teamMode: true,
      roomConfig: {
        aiPace: 'standard',
        players: [
          { id: 'bot-sora', username: 'Sora-309', avatarId: 'avatar-04', team: 'A', isBot: true },
          { id: 'bot-kai', username: 'Kai-714', avatarId: 'avatar-07', team: 'B', isBot: true },
          { id: 'bot-leo', username: 'Leo-220', avatarId: 'avatar-12', team: 'B', isBot: true }
        ]
      }
    });
    const topAlly = root.querySelector('.uno-felt-top .uno-opp');
    expect(topAlly.textContent).toContain('Sora-309 (Ally)');
    expect(topAlly.textContent).toContain('Team A');
    cleanup();
  });
});
