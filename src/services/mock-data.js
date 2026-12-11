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

export const DAILY_CHALLENGE_DATA = {
  title: 'Daily Logic & Calculation',
  subtitle: 'Complete today’s 60-second Math Sprint or 9x9 Sudoku to extend your MINDORA streak.',
  bonusXp: 120,
  primaryGameId: 'math-challenge',
  secondaryGameId: 'sudoku',
  miniPuzzle: {
    prompt: 'Find the missing digit in this 3x3 Sudoku block (digits 1–9):',
    cells: [4, 9, 2, 3, 5, 7, 8, 1, null],
    answer: 6,
    options: [5, 6, 7, 9]
  }
};

export const BRAIN_DOMAIN_LIST = [
  { id: 'calculation', label: 'Calculation', gameId: 'math-challenge', baseline: 62 },
  { id: 'reasoning', label: 'Logic & Reasoning', gameId: 'iq-logic', baseline: 58 },
  { id: 'memory', label: 'Working Memory', gameId: 'memory-match', baseline: 66 },
  { id: 'attention', label: 'Selective Focus', gameId: 'attention-challenge', baseline: 60 },
  { id: 'speed', label: 'Reaction Speed', gameId: 'reaction-test', baseline: 71 },
  { id: 'spatial', label: 'Spatial Rotation', gameId: 'shape-rotation', baseline: 64 }
];
