import { ACHIEVEMENTS_LIST } from '../utils/constants.js';
import { daysBetween } from '../utils/date-streak.js';
import { getTodayKey } from '../utils/helpers.js';

export const STORAGE_KEYS = {
  PROFILE: 'mindora_guest_profile',
  STATS: 'mindora_stats',
  HISTORY: 'mindora_history',
  ACHIEVEMENTS: 'mindora_achievements',
  DAILY: 'mindora_daily',
  SETTINGS: 'mindora_settings',
  ACTIVE_ROOM: 'mindora_active_room',
  MATCH_RESULTS: 'mindora_match_results',
  GAME_LEVELS: 'mindora_game_levels',
  FAVORITES: 'mindora_favorites'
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
    const parsed = JSON.parse(raw);
    if (parsed == null) return structuredClone(fallbackValue);
    if (fallbackValue !== null && typeof fallbackValue === 'object') {
      if (typeof parsed !== 'object' || Array.isArray(fallbackValue) !== Array.isArray(parsed)) {
        return structuredClone(fallbackValue);
      }
    }
    return parsed;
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
  playedDates: [],
  perGameStats: {}
};

const DEFAULT_DAILY = {
  lastDate: null,
  completedToday: false,
  streakDays: 0,
  completedDates: []
};

const DEFAULT_SETTINGS = {
  theme: 'light',
  language: 'en',
  soundEnabled: true,
  reducedMotion: false,
  highContrastBoards: false,
  confirmExit: true
};

export function getStats() {
  const raw = readStorage(STORAGE_KEYS.STATS, DEFAULT_STATS);
  const safe = raw && typeof raw === 'object' ? raw : {};
  return {
    ...DEFAULT_STATS,
    ...safe,
    playedDates: Array.isArray(safe.playedDates) ? safe.playedDates : [],
    perGameStats: safe.perGameStats && typeof safe.perGameStats === 'object' ? safe.perGameStats : {}
  };
}

export function saveStats(stats) {
  return writeStorage(STORAGE_KEYS.STATS, stats);
}

export function getHistory() {
  return readStorage(STORAGE_KEYS.HISTORY, []);
}

export function appendHistory(entry) {
  const history = getHistory();
  const next = [entry, ...history].slice(0, 60);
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
  const raw = readStorage(STORAGE_KEYS.DAILY, DEFAULT_DAILY);
  const state = raw && typeof raw === 'object' ? { ...DEFAULT_DAILY, ...raw } : { ...DEFAULT_DAILY };
  const dates = Array.isArray(state.completedDates) ? state.completedDates : [];
  const today = getTodayKey();
  const gap = state.lastDate ? daysBetween(state.lastDate, today) : NaN;
  const activeDailyStreak = !Number.isNaN(gap) && gap <= 1 ? (state.streakDays || 0) : 0;

  return {
    ...state,
    completedDates: dates,
    completedToday: dates.includes(today),
    streakDays: activeDailyStreak
  };
}

export function markDailyCompleted() {
  const today = getTodayKey();
  const current = readStorage(STORAGE_KEYS.DAILY, DEFAULT_DAILY);
  const prevDates = Array.isArray(current.completedDates) ? current.completedDates : [];
  const completedDates = prevDates.includes(today)
    ? prevDates
    : [...prevDates, today].slice(-30);

  let streakDays = Number(current.streakDays) || 0;
  if (!current.lastDate) {
    streakDays = 1;
  } else {
    const gap = daysBetween(current.lastDate, today);
    if (gap === 0) {
      streakDays = Math.max(1, streakDays);
    } else if (gap === 1) {
      streakDays += 1;
    } else {
      streakDays = 1;
    }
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
  const raw = readStorage(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
  const safe = raw && typeof raw === 'object' ? raw : {};
  return {
    ...DEFAULT_SETTINGS,
    ...safe,
    theme: safe.theme === 'dark' ? 'dark' : 'light',
    language: safe.language === 'id' ? 'id' : 'en'
  };
}

export function saveSettings(partial) {
  const current = getSettings();
  const rawLang = partial && partial.language !== undefined ? partial.language : current.language;
  const next = {
    ...current,
    ...partial,
    theme: (partial && partial.theme !== undefined ? partial.theme : current.theme) === 'dark' ? 'dark' : 'light',
    language: rawLang === 'id' ? 'id' : 'en'
  };
  writeStorage(STORAGE_KEYS.SETTINGS, next);
  applySettingsToDocument(next);
  return next;
}

export function toggleTheme() {
  const current = getSettings();
  const nextTheme = current.theme === 'dark' ? 'light' : 'dark';
  return saveSettings({ theme: nextTheme });
}

export function applySettingsToDocument(settings = getSettings()) {
  const root = document.documentElement;
  const isDark = settings.theme === 'dark';
  root.setAttribute('data-theme', isDark ? 'dark' : 'light');
  root.setAttribute('lang', settings.language === 'id' ? 'id' : 'en');
  root.setAttribute('data-reduced-motion', settings.reducedMotion ? 'true' : 'false');
  root.setAttribute('data-contrast', settings.highContrastBoards ? 'high' : 'standard');
  const metaTheme = document.querySelector?.('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', isDark ? '#0C1018' : '#F4F7FB');
  }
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
