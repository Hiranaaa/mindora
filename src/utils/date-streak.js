import { getTodayKey } from './helpers.js';

const WEEK_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const MS_PER_DAY = 86_400_000;

function parseDateKeyToUtcMs(dateKey) {
  if (typeof dateKey !== 'string') return NaN;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey.trim());
  if (!match) return NaN;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  return Date.UTC(year, month, day);
}

function formatUtcMsToDateKey(utcMs) {
  const d = new Date(utcMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function timestampToDateKey(timestamp) {
  const d = new Date(timestamp);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Signed whole calendar days from dateKeyA to dateKeyB (YYYY-MM-DD).
 */
export function daysBetween(dateKeyA, dateKeyB) {
  const a = parseDateKeyToUtcMs(dateKeyA);
  const b = parseDateKeyToUtcMs(dateKeyB);
  if (Number.isNaN(a) || Number.isNaN(b)) return NaN;
  return Math.round((b - a) / MS_PER_DAY);
}

/**
 * Active streak displayed to the player: returns 0 if lastPlayedDate is older than yesterday.
 */
export function getActiveStreak(stats, todayKey = getTodayKey()) {
  if (!stats || !stats.lastPlayedDate) return 0;
  const gap = daysBetween(stats.lastPlayedDate, todayKey);
  if (Number.isNaN(gap) || gap > 1) return 0;
  return Math.max(0, Number(stats.currentStreak) || 0);
}

/**
 * Maps Monday..Sunday of the week containing todayKey against real recorded playedDates[].
 */
export function getCurrentWeekStreakDays(playedDates = [], todayKey = getTodayKey()) {
  const safeSet = new Set(Array.isArray(playedDates) ? playedDates : []);
  const todayUtc = parseDateKeyToUtcMs(todayKey);
  const anchorUtc = Number.isNaN(todayUtc) ? parseDateKeyToUtcMs(getTodayKey()) : todayUtc;
  const dayOfWeek = new Date(anchorUtc).getUTCDay(); // 0=Sun..6=Sat
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const mondayUtc = anchorUtc + mondayOffset * MS_PER_DAY;
  const resolvedToday = formatUtcMsToDateKey(anchorUtc);

  return WEEK_LABELS.map((label, idx) => {
    const dateKey = formatUtcMsToDateKey(mondayUtc + idx * MS_PER_DAY);
    return {
      label,
      dateKey,
      done: safeSet.has(dateKey),
      isToday: dateKey === resolvedToday
    };
  });
}

/**
 * Honest domain readiness (0% when unplayed, scaling by win rate, recorded accuracy, and practice volume).
 */
export function computeDomainReadiness(perGameStat) {
  const plays = Math.max(0, Number(perGameStat?.plays) || 0);
  if (plays === 0) return 0;

  const wins = Math.max(0, Number(perGameStat?.wins) || 0);
  const winRatio = Math.min(1, wins / plays);
  const accuracyRatio = typeof perGameStat?.lastAccuracy === 'number'
    ? Math.max(0, Math.min(1, perGameStat.lastAccuracy / 100))
    : winRatio;
  const skillScore = (winRatio * 0.55 + accuracyRatio * 0.45) * 75;
  const volumeBonus = Math.min(25, Math.round(Math.log2(plays + 1) * 9));
  return Math.max(5, Math.min(100, Math.round(skillScore + volumeBonus)));
}

/**
 * Computes guest XP for Global, Weekly (last 7 calendar days inclusive), or Daily (todayKey) timeframes.
 */
export function computeGuestLeaderboardXp({
  history = [],
  totalXp = 0,
  timeframe = 'global',
  gameId = 'all',
  todayKey = getTodayKey()
} = {}) {
  const list = Array.isArray(history) ? history : [];
  if (timeframe === 'global' && gameId === 'all') {
    return Math.max(0, Number(totalXp) || 0);
  }

  return list.reduce((sum, entry) => {
    if (!entry) return sum;
    if (gameId !== 'all' && entry.gameId !== gameId) return sum;

    if (timeframe === 'daily' || timeframe === 'weekly') {
      const entryKey = timestampToDateKey(entry.timestamp);
      const gap = daysBetween(entryKey, todayKey);
      if (Number.isNaN(gap) || gap < 0) return sum;
      if (timeframe === 'daily' && gap !== 0) return sum;
      if (timeframe === 'weekly' && gap > 6) return sum;
    }

    return sum + Math.max(0, Number(entry.xpEarned) || 0);
  }, 0);
}
