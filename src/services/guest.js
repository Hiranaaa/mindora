import { AVATARS } from '../utils/constants.js';
import { daysBetween } from '../utils/date-streak.js';
import { generateGuestName, getTodayKey, xpRequiredForLevel } from '../utils/helpers.js';
import {
  STORAGE_KEYS,
  appendHistory,
  getStats,
  markDailyCompleted,
  readStorage,
  saveStats,
  unlockAchievement,
  writeStorage
} from './storage.js';

export function ensureGuestProfile() {
  let profile = readStorage(STORAGE_KEYS.PROFILE, null);
  if (!profile || !profile.id) {
    const randomAvatar = AVATARS[Math.floor(Math.random() * AVATARS.length)].id;
    profile = {
      id: `GST-${Math.floor(1000 + Math.random() * 9000)}`,
      username: generateGuestName(),
      avatarId: randomAvatar,
      level: 1,
      xp: 0,
      totalXp: 0,
      createdAt: Date.now()
    };
    writeStorage(STORAGE_KEYS.PROFILE, profile);
  }
  return profile;
}

export function updateGuestProfile({ username, avatarId }) {
  const profile = ensureGuestProfile();
  const next = { ...profile };

  if (typeof username === 'string') {
    const trimmed = username.trim().replace(/\s+/g, ' ');
    if (trimmed.length < 2 || trimmed.length > 18) {
      return { ok: false, error: 'Username must be between 2 and 18 characters.' };
    }
    next.username = trimmed;
  }

  if (avatarId && AVATARS.some((a) => a.id === avatarId)) {
    next.avatarId = avatarId;
  }

  writeStorage(STORAGE_KEYS.PROFILE, next);
  const newlyUnlocked = unlockAchievement('profile-styled');
  return { ok: true, profile: next, newlyUnlocked };
}

export function getLevelProgress(profile = ensureGuestProfile()) {
  const needed = xpRequiredForLevel(profile.level || 1);
  const current = profile.xp || 0;
  const pct = Math.min(100, Math.round((current / needed) * 100));
  return { current, needed, pct, level: profile.level || 1 };
}

export function recordCompletedGame({
  gameId,
  gameTitle,
  category = 'logic',
  mode = 'Solo',
  result = 'win', // 'win' | 'loss' | 'draw' | 'complete'
  score = 0,
  accuracy = null,
  xpEarned = 40,
  durationSec = 60,
  isDaily = false
}) {
  const profile = ensureGuestProfile();
  let xp = (profile.xp || 0) + xpEarned;
  let level = profile.level || 1;
  let totalXp = (profile.totalXp || 0) + xpEarned;
  let leveledUp = false;

  while (xp >= xpRequiredForLevel(level)) {
    xp -= xpRequiredForLevel(level);
    level += 1;
    leveledUp = true;
  }

  const nextProfile = { ...profile, xp, level, totalXp };
  writeStorage(STORAGE_KEYS.PROFILE, nextProfile);

  const stats = getStats();
  stats.totalGames += 1;
  if (result === 'win' || result === 'complete') {
    stats.wins += 1;
  } else if (result === 'loss') {
    stats.losses += 1;
  } else if (result === 'draw') {
    stats.draws += 1;
  }

  const today = getTodayKey();
  const prevGap = stats.lastPlayedDate ? daysBetween(stats.lastPlayedDate, today) : NaN;
  if (!stats.lastPlayedDate || Number.isNaN(prevGap) || prevGap >= 2) {
    stats.currentStreak = 1;
  } else if (prevGap === 1) {
    stats.currentStreak = (stats.currentStreak || 0) + 1;
  } else {
    stats.currentStreak = Math.max(1, stats.currentStreak || 0);
  }
  stats.lastPlayedDate = today;
  const prevPlayed = Array.isArray(stats.playedDates) ? stats.playedDates : [];
  stats.playedDates = prevPlayed.includes(today) ? prevPlayed : [...prevPlayed, today].slice(-30);
  stats.bestStreak = Math.max(stats.bestStreak || 0, stats.currentStreak);

  const prevGameStat = stats.perGameStats[gameId] || { plays: 0, wins: 0, bestScore: 0 };
  stats.perGameStats[gameId] = {
    plays: prevGameStat.plays + 1,
    wins: prevGameStat.wins + (result === 'win' || result === 'complete' ? 1 : 0),
    bestScore: Math.max(prevGameStat.bestScore || 0, Number(score) || 0),
    lastAccuracy: accuracy ?? prevGameStat.lastAccuracy ?? null
  };
  saveStats(stats);

  if (isDaily) {
    markDailyCompleted();
  }

  const historyEntry = {
    id: `M-${Date.now().toString(36).toUpperCase()}`,
    gameId,
    gameTitle,
    mode,
    result,
    score,
    xpEarned,
    durationSec,
    timestamp: Date.now()
  };
  appendHistory(historyEntry);

  // Evaluate achievements
  const newlyUnlocked = [];
  const tryUnlock = (id) => {
    const ach = unlockAchievement(id);
    if (ach) newlyUnlocked.push(ach);
  };

  tryUnlock('first-step');
  if (category === 'brain') tryUnlock('brain-spark');
  if (stats.currentStreak >= 3) tryUnlock('streak-3');
  if (stats.wins >= 10) tryUnlock('ten-wins');
  if (gameId === 'sudoku' && (result === 'win' || result === 'complete')) tryUnlock('sudoku-solver');
  if (gameId === 'chess' && result === 'win') tryUnlock('chess-tactician');
  if ((gameId === 'uno-2v2' || gameId === 'uno') && result === 'win') tryUnlock('uno-partner');
  if (gameId === 'ludo' && result === 'win') tryUnlock('ludo-runner');
  if (gameId === 'math-challenge' && Number(score) >= 800) tryUnlock('math-ace');
  if (gameId === 'quiz-battle' && result === 'win') tryUnlock('quiz-champion');

  return {
    profile: nextProfile,
    stats,
    leveledUp,
    historyEntry,
    newlyUnlocked
  };
}
