import { getTodayKey } from '../utils/helpers.js';

/**
 * MINDORA Realistic Mock Data
 * Used for simulated leaderboard standings, public demo multiplayer lobbies,
 * and Daily Brain Challenge showcase until Supabase Realtime is attached.
 */

export const MOCK_LEADERBOARD_PLAYERS = [
  { id: 'npc-1', username: 'Kenji-108', avatarId: 'avatar-03', level: 15, globalXp: 5940, weeklyXp: 1120, dailyXp: 340, winRate: 82.4, favoriteGame: 'chess' },
  { id: 'npc-2', username: 'Nadia-902', avatarId: 'avatar-02', level: 12, globalXp: 4820, weeklyXp: 960, dailyXp: 295, winRate: 76.1, favoriteGame: 'sudoku' },
  { id: 'npc-3', username: 'Tariq-514', avatarId: 'avatar-10', level: 11, globalXp: 4310, weeklyXp: 890, dailyXp: 260, winRate: 71.5, favoriteGame: 'uno-2v2' },
  { id: 'npc-4', username: 'Elena-330', avatarId: 'avatar-05', level: 10, globalXp: 3920, weeklyXp: 780, dailyXp: 225, winRate: 69.2, favoriteGame: 'quiz-battle' },
  { id: 'npc-5', username: 'Raka-881', avatarId: 'avatar-01', level: 9, globalXp: 3610, weeklyXp: 710, dailyXp: 205, winRate: 65.0, favoriteGame: 'math-challenge' },
  { id: 'npc-6', username: 'Mira-204', avatarId: 'avatar-08', level: 9, globalXp: 3490, weeklyXp: 640, dailyXp: 190, winRate: 63.4, favoriteGame: 'ludo' },
  { id: 'npc-7', username: 'Sora-309', avatarId: 'avatar-04', level: 8, globalXp: 2980, weeklyXp: 580, dailyXp: 165, winRate: 61.8, favoriteGame: 'uno-2v2' },
  { id: 'npc-8', username: 'Kai-714', avatarId: 'avatar-07', level: 7, globalXp: 2540, weeklyXp: 520, dailyXp: 150, winRate: 59.5, favoriteGame: 'chess' },
  { id: 'npc-9', username: 'Leo-220', avatarId: 'avatar-12', level: 6, globalXp: 2110, weeklyXp: 460, dailyXp: 125, winRate: 56.2, favoriteGame: 'sudoku' },
  { id: 'npc-10', username: 'Hana-645', avatarId: 'avatar-09', level: 5, globalXp: 1680, weeklyXp: 390, dailyXp: 110, winRate: 54.0, favoriteGame: 'memory-match' }
];

export const SIMULATED_BOT_PEERS = [
  { id: 'bot-sora', username: 'Sora-309', avatarId: 'avatar-04', level: 8, isBot: true },
  { id: 'bot-kai', username: 'Kai-714', avatarId: 'avatar-07', level: 7, isBot: true },
  { id: 'bot-leo', username: 'Leo-220', avatarId: 'avatar-12', level: 6, isBot: true },
  { id: 'bot-nadia', username: 'Nadia-902', avatarId: 'avatar-02', level: 12, isBot: true }
];

export const DEMO_PUBLIC_ROOMS = [
  {
    code: 'MND482',
    gameId: 'uno-2v2',
    gameTitle: 'UNO 2v2 Team Mode',
    hostName: 'Sora-309',
    maxSeats: 4,
    turnTimer: 30,
    visibility: 'public',
    status: 'waiting',
    players: [
      { id: 'bot-sora', username: 'Sora-309', avatarId: 'avatar-04', team: 'A', isHost: true, isBot: true, ready: true },
      { id: 'bot-kai', username: 'Kai-714', avatarId: 'avatar-07', team: 'B', isHost: false, isBot: true, ready: true }
    ]
  },
  {
    code: 'QUIZ99',
    gameId: 'quiz-battle',
    gameTitle: 'Quiz Battle',
    hostName: 'Elena-330',
    maxSeats: 4,
    turnTimer: 12,
    visibility: 'public',
    status: 'waiting',
    players: [
      { id: 'npc-4', username: 'Elena-330', avatarId: 'avatar-05', team: null, isHost: true, isBot: true, ready: true },
      { id: 'bot-leo', username: 'Leo-220', avatarId: 'avatar-12', team: null, isHost: false, isBot: true, ready: true }
    ]
  },
  {
    code: 'CHSS10',
    gameId: 'chess',
    gameTitle: 'Chess',
    hostName: 'Kai-714',
    maxSeats: 2,
    turnTimer: 60,
    visibility: 'public',
    status: 'waiting',
    players: [
      { id: 'bot-kai', username: 'Kai-714', avatarId: 'avatar-07', team: null, isHost: true, isBot: true, ready: true }
    ]
  }
];

export const DAILY_MINI_PUZZLES = [
  { cells: [4, 9, 2, 3, 5, 7, 8, 1, null], answer: 6, options: [5, 6, 7, 9] },
  { cells: [8, 1, 6, 3, null, 7, 4, 9, 2], answer: 5, options: [2, 5, 6, 8] },
  { cells: [2, 7, 6, 9, 5, 1, null, 3, 8], answer: 4, options: [3, 4, 7, 9] },
  { cells: [6, null, 8, 7, 5, 3, 2, 9, 4], answer: 1, options: [1, 3, 5, 8] },
  { cells: [7, 2, 9, 4, 6, null, 1, 8, 5], answer: 3, options: [2, 3, 6, 9] },
  { cells: [5, 3, null, 1, 9, 4, 6, 2, 7], answer: 8, options: [4, 6, 8, 9] },
  { cells: [9, 4, 1, 8, 2, 6, 3, null, 5], answer: 7, options: [1, 5, 7, 8] }
];

export function getDailyMiniPuzzle(todayKey = getTodayKey()) {
  const key = String(todayKey || getTodayKey());
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  const picked = DAILY_MINI_PUZZLES[hash % DAILY_MINI_PUZZLES.length];
  return {
    prompt: 'Find the missing digit in today’s 3×3 Sudoku block (1–9):',
    cells: [...picked.cells],
    answer: picked.answer,
    options: [...picked.options]
  };
}

export const DAILY_CHALLENGE_DATA = {
  title: 'Daily Logic & Calculation',
  subtitle: 'Complete today’s 60-second Math Sprint or 9×9 Sudoku to earn your Daily Bonus XP.',
  bonusXp: 120,
  primaryGameId: 'math-challenge',
  secondaryGameId: 'sudoku',
  miniPuzzle: getDailyMiniPuzzle()
};

export const BRAIN_DOMAIN_LIST = [
  { id: 'calculation', label: 'Calculation', gameId: 'math-challenge' },
  { id: 'reasoning', label: 'Logic & Reasoning', gameId: 'iq-logic' },
  { id: 'memory', label: 'Working Memory', gameId: 'memory-match' },
  { id: 'attention', label: 'Selective Focus', gameId: 'attention-challenge' },
  { id: 'speed', label: 'Reaction Speed', gameId: 'reaction-test' },
  { id: 'spatial', label: 'Spatial Rotation', gameId: 'shape-rotation' }
];
