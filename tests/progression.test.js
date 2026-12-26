import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  daysBetween,
  getActiveStreak,
  getCurrentWeekStreakDays,
  computeDomainReadiness,
  computeGuestLeaderboardXp
} from '../src/utils/date-streak.js';
import { getDailyMiniPuzzle } from '../src/services/mock-data.js';
import { recordCompletedGame } from '../src/services/guest.js';
import { getStats, getHistory, getDailyState, writeStorage, STORAGE_KEYS } from '../src/services/storage.js';

describe('progression, streaks & metrics', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-26T12:00:00'));
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('calculates calendar day differences accurately across month boundaries', () => {
    expect(daysBetween('2026-12-25', '2026-12-25')).toBe(0);
    expect(daysBetween('2026-12-25', '2026-12-26')).toBe(1);
    expect(daysBetween('2026-12-23', '2026-12-26')).toBe(3);
    expect(daysBetween('2026-11-30', '2026-12-01')).toBe(1);
  });

  it('returns 0 active streak after a missed day and resets to 1 on next play while keeping bestStreak', () => {
    writeStorage(STORAGE_KEYS.STATS, {
      totalGames: 4,
      wins: 3,
      losses: 1,
      draws: 0,
      currentStreak: 4,
      bestStreak: 4,
      lastPlayedDate: '2026-12-20',
      perGameStats: {} // intentionally omits playedDates to test legacy migration
    });
    expect(getActiveStreak(getStats(), '2026-12-26')).toBe(0);
    const res = recordCompletedGame({
      gameId: 'chess',
      gameTitle: 'Chess',
      category: 'board',
      result: 'win',
      xpEarned: 75
    });
    expect(res.stats.currentStreak).toBe(1);
    expect(res.stats.bestStreak).toBe(4);
    expect(Array.isArray(res.stats.playedDates)).toBe(true);
    expect(res.stats.playedDates).toContain('2026-12-26');
  });

  it('increments streak on consecutive calendar days and recovers gracefully from corrupted/mismatched storage', () => {
    writeStorage(STORAGE_KEYS.STATS, {
      totalGames: 2,
      wins: 2,
      losses: 0,
      draws: 0,
      currentStreak: 2,
      bestStreak: 2,
      lastPlayedDate: '2026-12-25',
      playedDates: ['2026-12-24', '2026-12-25'],
      perGameStats: {}
    });
    const res = recordCompletedGame({
      gameId: 'sudoku',
      gameTitle: 'Sudoku',
      category: 'logic',
      result: 'win',
      xpEarned: 80
    });
    expect(res.stats.currentStreak).toBe(3);
    expect(res.stats.bestStreak).toBe(3);

    // Corrupted JSON and wrong JSON types ("null", "{}") must safely fall back
    localStorage.setItem(STORAGE_KEYS.STATS, '{broken json');
    expect(getStats()).toMatchObject({ totalGames: 0, currentStreak: 0, playedDates: [] });
    localStorage.setItem(STORAGE_KEYS.STATS, 'null');
    expect(getStats()).toMatchObject({ totalGames: 0, currentStreak: 0, playedDates: [] });
    localStorage.setItem(STORAGE_KEYS.HISTORY, '{}');
    expect(Array.isArray(getHistory())).toBe(true);
  });

  it('maps Mon-Sun week days to real calendar dates instead of filling left-to-right', () => {
    const week = getCurrentWeekStreakDays(['2026-12-26'], '2026-12-26');
    expect(week).toHaveLength(7);
    expect(week[0].done).toBe(false);
    expect(week[5].done).toBe(true);
    expect(week[5].isToday).toBe(true);
  });

  it('marks Daily Challenge completed only when isDaily is true', () => {
    recordCompletedGame({
      gameId: 'memory-match',
      gameTitle: 'Memory Match',
      category: 'brain',
      result: 'win',
      isDaily: false
    });
    expect(getDailyState().completedToday).toBe(false);
    recordCompletedGame({
      gameId: 'math-challenge',
      gameTitle: 'Math Challenge',
      category: 'brain',
      result: 'win',
      isDaily: true
    });
    expect(getDailyState().completedToday).toBe(true);
  });

  it('computes honest domain readiness starting at 0 when unplayed and reflecting wins/accuracy', () => {
    expect(computeDomainReadiness(undefined)).toBe(0);
    expect(computeDomainReadiness({ plays: 0, wins: 0 })).toBe(0);
    const low = computeDomainReadiness({ plays: 3, wins: 0, lastAccuracy: 20 });
    const high = computeDomainReadiness({ plays: 5, wins: 5, lastAccuracy: 95 });
    expect(low).toBeLessThan(35);
    expect(high).toBeGreaterThan(75);
    expect(high).toBeLessThanOrEqual(100);
  });

  it('computes guest Daily, Weekly, and Global XP from match history', () => {
    const now = new Date('2026-12-26T12:00:00').getTime();
    const twoDaysAgo = new Date('2026-12-24T12:00:00').getTime();
    const tenDaysAgo = new Date('2026-12-16T12:00:00').getTime();
    const history = [
      { gameId: 'chess', xpEarned: 75, timestamp: now },
      { gameId: 'sudoku', xpEarned: 80, timestamp: twoDaysAgo },
      { gameId: 'chess', xpEarned: 60, timestamp: tenDaysAgo }
    ];
    expect(computeGuestLeaderboardXp({ history, totalXp: 500, timeframe: 'daily', gameId: 'all', todayKey: '2026-12-26' })).toBe(75);
    expect(computeGuestLeaderboardXp({ history, totalXp: 500, timeframe: 'weekly', gameId: 'all', todayKey: '2026-12-26' })).toBe(155);
    expect(computeGuestLeaderboardXp({ history, totalXp: 500, timeframe: 'global', gameId: 'all', todayKey: '2026-12-26' })).toBe(500);
    expect(computeGuestLeaderboardXp({ history, totalXp: 500, timeframe: 'weekly', gameId: 'chess', todayKey: '2026-12-26' })).toBe(75);
  });

  it('rotates daily mini-puzzle deterministically by date key with valid 1-9 solution', () => {
    const a = getDailyMiniPuzzle('2026-12-26');
    const b = getDailyMiniPuzzle('2026-12-27');
    expect(a.cells.filter((v) => v === null)).toHaveLength(1);
    expect(a.options).toContain(a.answer);
    expect(new Set([...a.cells.filter(Boolean), a.answer]).size).toBe(9);
    expect(a.answer !== b.answer || a.cells.join(',') !== b.cells.join(',')).toBe(true);
  });
});
