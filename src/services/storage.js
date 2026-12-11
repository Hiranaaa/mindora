import { ACHIEVEMENTS_LIST } from '../utils/constants.js';
import { getTodayKey } from '../utils/helpers.js';

export const STORAGE_KEYS = {
  PROFILE: 'mindora_guest_profile',
  STATS: 'mindora_stats',
  HISTORY: 'mindora_history',
  ACHIEVEMENTS: 'mindora_achievements',
  DAILY: 'mindora_daily',
  SETTINGS: 'mindora_settings',
  ACTIVE_ROOM: 'mindora_active_room',
  MATCH_RESULTS: 'mindora_match_results'
};

const memoryFallback = new Map();
let storageWarningShown = false;

export function isLocalStorageAvailable() {
  try {
    const testKey = '__mindora_test__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

export function readStorage(key, fallbackValue) {
  try {
    const raw = isLocalStorageAvailable()
      ? window.localStorage.getItem(key)
      : memoryFallback.get(key);
    if (!raw) return structuredClone(fallbackValue);
    return JSON.parse(raw);
  } catch {
    return structuredClone(fallbackValue);
  }
}

export function writeStorage(key, value) {
  try {
    const serialized = JSON.stringify(value);
    if (isLocalStorageAvailable()) {
      window.localStorage.setItem(key, serialized);
    } else {
      memoryFallback.set(key, serialized);
    }
    return true;
  } catch {
    memoryFallback.set(key, JSON.stringify(value));
    return false;
  }
}

export function shouldWarnStorage() {
  if (storageWarningShown) return false;
  if (!isLocalStorageAvailable()) {
    storageWarningShown = true;
    return true;
  }
  return false;
}

const DEFAULT_STATS = {
  totalGames: 0,
  wins: 0,
  losses: 0,
  draws: 0,
  currentStreak: 0,
  bestStreak: 0,
  lastPlayedDate: null,
  perGameStats: {}
};

const DEFAULT_DAILY = {
  lastDate: null,
  completedToday: false,
  streakDays: 0,
  completedDates: []
};

const DEFAULT_SETTINGS = {
  soundEnabled: true,
  reducedMotion: false,
  highContrastBoards: false,
  confirmExit: true
};

export function getStats() {
  return readStorage(STORAGE_KEYS.STATS, DEFAULT_STATS);
}

export function saveStats(stats) {
  return writeStorage(STORAGE_KEYS.STATS, stats);
}

export function getHistory() {
  return readStorage(STORAGE_KEYS.HISTORY, []);
}

export function appendHistory(entry) {
  const history = getHistory();
  const next = [entry, ...history].slice(0, 40);
  writeStorage(STORAGE_KEYS.HISTORY, next);
  return next;
}

export function getAchievements() {
  return readStorage(STORAGE_KEYS.ACHIEVEMENTS, []);
}

export function unlockAchievement(achievementId) {
  const valid = ACHIEVEMENTS_LIST.some((a) => a.id === achievementId);
  if (!valid) return null;

  const unlocked = getAchievements();
  if (unlocked.some((item) => item.id === achievementId)) {
    return null;
  }

  const record = { id: achievementId, unlockedAt: Date.now() };
  writeStorage(STORAGE_KEYS.ACHIEVEMENTS, [record, ...unlocked]);
  return ACHIEVEMENTS_LIST.find((a) => a.id === achievementId) || null;
}

export function getDailyState() {
  const state = readStorage(STORAGE_KEYS.DAILY, DEFAULT_DAILY);
  const today = getTodayKey();
  if (state.lastDate && state.lastDate !== today) {
    return {
      ...state,
      completedToday: state.completedDates.includes(today)
    };
  }
  return state;
}

export function markDailyCompleted() {
  const today = getTodayKey();
  const current = getDailyState();
  const completedDates = current.completedDates.includes(today)
    ? current.completedDates
    : [...current.completedDates, today].slice(-14);

  let streakDays = current.streakDays || 0;
  if (current.lastDate !== today) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yKey = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
    streakDays = current.lastDate === yKey ? streakDays + 1 : Math.max(1, streakDays || 1);
  } else if (streakDays === 0) {
    streakDays = 1;
  }

  const next = {
    lastDate: today,
    completedToday: true,
    streakDays,
    completedDates
  };
  writeStorage(STORAGE_KEYS.DAILY, next);
  return next;
}

export function getSettings() {
  return readStorage(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
}

export function saveSettings(partial) {
  const current = getSettings();
  const next = { ...current, ...partial };
  writeStorage(STORAGE_KEYS.SETTINGS, next);
  applySettingsToDocument(next);
  return next;
}

export function applySettingsToDocument(settings = getSettings()) {
  const root = document.documentElement;
  root.setAttribute('data-reduced-motion', settings.reducedMotion ? 'true' : 'false');
  root.setAttribute('data-contrast', settings.highContrastBoards ? 'high' : 'standard');
}

export function resetAllLocalProgress() {
  Object.values(STORAGE_KEYS).forEach((key) => {
    try {
      if (isLocalStorageAvailable()) {
        window.localStorage.removeItem(key);
      }
      memoryFallback.delete(key);
    } catch {
      memoryFallback.delete(key);
    }
  });
  applySettingsToDocument(DEFAULT_SETTINGS);
}
