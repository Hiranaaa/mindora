/**
 * MINDORA Core Constants & Catalog Definitions
 */

export const CATEGORIES = [
  { id: 'all', label: 'All Games', accent: 'navy' },
  { id: 'board', label: 'Board Games', accent: 'navy' },
  { id: 'card', label: 'Card Games', accent: 'pink' },
  { id: 'logic', label: 'Logic & Puzzle', accent: 'purple' },
  { id: 'brain', label: 'Brain Training', accent: 'purple' },
  { id: 'multi', label: 'Multiplayer Mini Games', accent: 'teal' }
];

export const CATEGORY_LABELS = {
  board: 'Board Games',
  card: 'Card Games',
  logic: 'Logic & Puzzle',
  brain: 'Brain Training',
  multi: 'Multiplayer'
};

export const AVATARS = [
  { id: 'avatar-01', name: 'Hex Prism' },
  { id: 'avatar-02', name: 'Compass Star' },
  { id: 'avatar-03', name: 'Chess Crown' },
  { id: 'avatar-04', name: 'Orbital Ring' },
  { id: 'avatar-05', name: 'Bauhaus Arch' },
  { id: 'avatar-06', name: 'Tangram Kite' },
  { id: 'avatar-07', name: 'Crystal Octagon' },
  { id: 'avatar-08', name: 'Split Disc' },
  { id: 'avatar-09', name: 'Domino Twin' },
  { id: 'avatar-10', name: 'Logic Cube' },
  { id: 'avatar-11', name: 'Focus Target' },
  { id: 'avatar-12', name: 'Wave Grid' }
];

export const GAMES_CATALOG = [
  {
    id: 'chess',
    title: 'Chess',
    category: 'board',
    difficulty: 'Hard',
    modes: ['Solo', 'Multiplayer'],
    modeBadge: 'Solo / 2P',
    featured: true,
    popular: true,
    brainPick: false,
    multiPick: false,
    description: 'Tactical 8x8 duel with move history, dual timers, and clean visual focus.',
    rules: [
      'Select any piece of your color to reveal valid legal target squares.',
      'Protect your King from checkmate while coordinating forks, pins, and promotions.',
      'Use Undo against Bot or Offer Draw / Resign cleanly from the control panel.'
    ],
    xpBase: 75,
    route: '#/play/chess'
  },
  {
    id: 'ludo',
    title: 'Ludo',
    category: 'board',
    difficulty: 'Easy',
    modes: ['Solo', 'Multiplayer'],
    modeBadge: '2-4P',
    featured: false,
    popular: true,
    brainPick: false,
    multiPick: true,
    description: 'Race all four geometric tokens around the track and into home goal.',
    rules: [
      'Roll a 6 to deploy a token from your corner yard onto the main track.',
      'Land on rival squares outside star safe zones to send opponent tokens back.',
      'Bring all four tokens cleanly into the center home triangle to win.'
    ],
    xpBase: 65,
    route: '#/play/ludo'
  },
  {
    id: 'checkers',
    title: 'Checkers',
    category: 'board',
    difficulty: 'Easy',
    modes: ['Solo', 'Multiplayer'],
    modeBadge: 'Solo / 2P',
    featured: false,
    popular: false,
    brainPick: false,
    multiPick: false,
    description: 'Diagonal capture duels where reaching the far rank crowns a King.',
    rules: [
      'Move pieces diagonally forward onto dark squares; jump over adjacent rivals to capture.',
      'Reach the opponent back rank to promote a piece into a bidirectional King.',
      'Capture all opposing discs or block every legal move to claim victory.'
    ],
    xpBase: 50,
    route: '#/play/checkers'
  },
  {
    id: 'connect-four',
    title: 'Connect Four',
    category: 'board',
    difficulty: 'Easy',
    modes: ['Solo', 'Multiplayer'],
    modeBadge: 'Solo / 2P',
    featured: false,
    popular: false,
    brainPick: false,
    multiPick: false,
    description: 'Drop discs into a 7x6 grid and align four horizontally, vertically, or diagonally.',
    rules: [
      'Take turns dropping one disc into any non-full column.',
      'Build simultaneous threats while blocking your opponent from completing four in a line.',
      'First player to align four discs wins the round.'
    ],
    xpBase: 45,
    route: '#/play/connect-four'
  },
  {
    id: 'tic-tac-toe',
    title: 'Tic Tac Toe',
    category: 'board',
    difficulty: 'Easy',
    modes: ['Solo', 'Multiplayer'],
    modeBadge: 'Quick 2P',
    featured: false,
    popular: false,
    brainPick: false,
    multiPick: false,
    description: 'Crisp 3x3 rapid strategy duel for instant warm-ups.',
    rules: [
      'Place X or O in empty grid cells on alternating turns.',
      'Align three matching marks across any row, column, or diagonal.'
    ],
    xpBase: 25,
    route: '#/play/tic-tac-toe'
  },
  {
    id: 'uno',
    title: 'UNO',
    category: 'card',
    difficulty: 'Easy',
    modes: ['Solo', 'Multiplayer'],
    modeBadge: '1v3 FFA',
    featured: false,
    popular: false,
    brainPick: false,
    multiPick: false,
    description: 'Match colors or symbols, stack action cards, and call UNO on your last card.',
    rules: [
      'Play a card matching the active color, number, or symbol on the discard pile.',
      'Use Skip, Reverse, Draw +2, and Wild +4 to disrupt opponents.',
      'Press UNO before playing down to a single card to avoid draw penalties.'
    ],
    xpBase: 60,
    route: '#/play/uno'
  },
  {
    id: 'uno-2v2',
    title: 'UNO 2v2 Team Mode',
    category: 'card',
    difficulty: 'Medium',
    modes: ['Solo', 'Multiplayer'],
    modeBadge: '2v2 Team',
    featured: true,
    popular: true,
    brainPick: false,
    multiPick: true,
    description: 'Partner up across the table—if either teammate empties their hand, Team wins.',
    rules: [
      'Seats alternate Team A (you + opposite ally) and Team B (left + right rivals).',
      'Pass turn momentum to your partner using Reverse and strategic color locks.',
      'Tap the UNO button when holding 2 cards before playing your second-to-last card.'
    ],
    xpBase: 85,
    route: '#/play/uno-2v2'
  },
  {
    id: 'sudoku',
    title: 'Sudoku',
    category: 'logic',
    difficulty: 'Medium',
    modes: ['Solo'],
    modeBadge: 'Solo',
    featured: true,
    popular: true,
    brainPick: false,
    multiPick: false,
    description: 'Precision 9x9 number grid with Notes mode, matching highlights, and Undo/Redo.',
    rules: [
      'Fill every row, column, and 3x3 subgrid with digits 1 through 9 without repeats.',
      'Toggle Notes mode to jot candidate digits inside cells before committing.',
      'Keep mistakes below 3 using Hints or deduction to earn maximum XP.'
    ],
    xpBase: 80,
    route: '#/play/sudoku'
  },
  {
    id: 'number-sequence',
    title: 'Number Sequence',
    category: 'logic',
    difficulty: 'Medium',
    modes: ['Solo'],
    modeBadge: 'Solo',
    featured: false,
    popular: false,
    brainPick: false,
    multiPick: false,
    description: 'Deduce arithmetic, geometric, and alternating rules to complete number series.',
    rules: [
      'Analyze the progression spacing between consecutive numbers.',
      'You have 3 chances — keep mistakes below 3 to complete the sequence set.'
    ],
    xpBase: 50,
    route: '#/play/number-sequence'
  },
  {
    id: 'word-scramble',
    title: 'Word Scramble',
    category: 'logic',
    difficulty: 'Easy',
    modes: ['Solo'],
    modeBadge: 'Solo',
    featured: false,
    popular: false,
    brainPick: false,
    multiPick: false,
    description: 'Unscramble shuffled letter tiles into sharp vocabulary answers under time.',
    rules: [
      'Inspect the scrambled letter tiles and hint category.',
      'Type the unscrambled word — you have 3 chances across all rounds.'
    ],
    xpBase: 45,
    route: '#/play/word-scramble'
  },
  {
    id: 'shape-rotation',
    title: 'Shape Rotation',
    category: 'logic',
    difficulty: 'Medium',
    modes: ['Solo'],
    modeBadge: 'Spatial',
    featured: false,
    popular: false,
    brainPick: true,
    multiPick: false,
    description: 'Mentally rotate compound geometric silhouettes to spot the exact congruent match.',
    rules: [
      'Compare the reference polygon against four candidate orientations.',
      'Keep mistakes below 3 while filtering out mirrored decoys.'
    ],
    xpBase: 55,
    route: '#/play/shape-rotation'
  },
  {
    id: 'spot-difference',
    title: 'Spot the Difference',
    category: 'logic',
    difficulty: 'Easy',
    modes: ['Solo'],
    modeBadge: 'Visual',
    featured: false,
    popular: false,
    brainPick: false,
    multiPick: false,
    description: 'Compare twin geometric boards and pinpoint subtle structural discrepancies.',
    rules: [
      'Scan both side-by-side grid compositions for altered shapes or positions.',
      'Tap the differing tile on the right board — you have up to 3 chances.'
    ],
    xpBase: 45,
    route: '#/play/spot-difference'
  },
  {
    id: 'math-challenge',
    title: 'Math Challenge',
    category: 'brain',
    difficulty: 'Medium',
    modes: ['Solo'],
    modeBadge: '60s Sprint',
    featured: true,
    popular: false,
    brainPick: true,
    multiPick: false,
    description: 'High-speed mental arithmetic sprint with streak multipliers and 1-4 hotkeys.',
    rules: [
      'Solve rapid addition, subtraction, multiplication, and mixed equations in 60 seconds.',
      'Use mouse/touch or keyboard keys 1-4 for rapid-fire selection.',
      'Keep mistakes below 3 and stack streaks to maximize your score.'
    ],
    xpBase: 60,
    route: '#/play/math-challenge'
  },
  {
    id: 'iq-logic',
    title: 'IQ & Logic Test',
    category: 'brain',
    difficulty: 'Hard',
    modes: ['Solo'],
    modeBadge: 'Cognitive',
    featured: false,
    popular: false,
    brainPick: true,
    multiPick: false,
    description: 'Matrix reasoning and deductive pattern puzzles designed for structured thinking.',
    rules: [
      'Complete progressive visual and verbal logic questions with fewer than 3 mistakes.',
      'For cognitive training and entertainment — not a clinical psychometric test.'
    ],
    xpBase: 70,
    route: '#/play/iq-logic'
  },
  {
    id: 'memory-match',
    title: 'Memory Match',
    category: 'brain',
    difficulty: 'Easy',
    modes: ['Solo'],
    modeBadge: 'Memory',
    featured: false,
    popular: false,
    brainPick: true,
    multiPick: false,
    description: 'Flip crisp geometric card pairs in the fewest moves to sharpen working recall.',
    rules: [
      'Flip two tiles per turn to uncover matching geometric symbols.',
      'Remember unflipped positions to clear the grid in minimum moves.'
    ],
    xpBase: 50,
    route: '#/play/memory-match'
  },
  {
    id: 'visual-search',
    title: 'Visual Search',
    category: 'brain',
    difficulty: 'Medium',
    modes: ['Solo'],
    modeBadge: 'Perception',
    featured: false,
    popular: false,
    brainPick: false,
    multiPick: false,
    description: 'Isolate the single target glyph hidden inside dense geometric symbol fields.',
    rules: [
      'Inspect the target shape shown above the symbol matrix.',
      'Click the unique matching glyph — keep mistakes below 3 across all 6 rounds.'
    ],
    xpBase: 50,
    route: '#/play/visual-search'
  },
  {
    id: 'attention-challenge',
    title: 'Attention Challenge',
    category: 'brain',
    difficulty: 'Medium',
    modes: ['Solo'],
    modeBadge: 'Focus',
    featured: false,
    popular: false,
    brainPick: true,
    multiPick: false,
    description: 'Stroop color-word interference drill testing selective executive control.',
    rules: [
      'Match the INK color (not the written word) across 10 rapid rounds.',
      'Stay accurate and keep mistakes below 3 to complete the drill.'
    ],
    xpBase: 55,
    route: '#/play/attention-challenge'
  },
  {
    id: 'reaction-test',
    title: 'Reaction Test',
    category: 'brain',
    difficulty: 'Easy',
    modes: ['Solo'],
    modeBadge: 'Reflex ms',
    featured: false,
    popular: false,
    brainPick: true,
    multiPick: false,
    description: 'Measure millisecond visual reflex across 5 precision trials.',
    rules: [
      'Wait calmly while the panel holds steady navy, then tap the instant it turns teal.',
      'You have 3 chances if you tap early — 3 false starts end the run.'
    ],
    xpBase: 40,
    route: '#/play/reaction-test'
  },
  {
    id: 'quiz-battle',
    title: 'Quiz Battle',
    category: 'multi',
    difficulty: 'Medium',
    modes: ['Solo', 'Multiplayer'],
    modeBadge: '4P Arena',
    featured: true,
    popular: true,
    brainPick: false,
    multiPick: true,
    description: '10-round timed trivia arena with live standings and speed answer bonuses.',
    rules: [
      'Answer each question within 12 seconds using keys 1-4 or buttons A-D.',
      'Faster correct answers award higher speed bonus points.',
      'Outscore rival seats on the live scoreboard to take #1.'
    ],
    xpBase: 75,
    route: '#/play/quiz-battle'
  },
  {
    id: 'memory-battle',
    title: 'Memory Battle',
    category: 'multi',
    difficulty: 'Medium',
    modes: ['Solo', 'Multiplayer'],
    modeBadge: '2P Duel',
    featured: false,
    popular: false,
    brainPick: false,
    multiPick: true,
    description: 'Head-to-head pair matching duel where each match grants an extra turn.',
    rules: [
      'Take alternating turns flipping pairs on a shared 4x4 geometric grid.',
      'Finding a matching pair scores a point and keeps the turn.'
    ],
    xpBase: 65,
    route: '#/play/memory-battle'
  },
  {
    id: 'typing-race',
    title: 'Typing Race',
    category: 'multi',
    difficulty: 'Medium',
    modes: ['Solo', 'Multiplayer'],
    modeBadge: 'WPM Race',
    featured: false,
    popular: false,
    brainPick: false,
    multiPick: true,
    description: 'Sprint through sharp editorial passages and track live WPM against rivals.',
    rules: [
      'Type the target prompt accurately to propel your progress bar forward.',
      'Mistyped characters pause advance until corrected.'
    ],
    xpBase: 65,
    route: '#/play/typing-race'
  }
];

export const ACHIEVEMENTS_LIST = [
  { id: 'first-step', title: 'First Step', desc: 'Complete your first game on MINDORA.' },
  { id: 'brain-spark', title: 'Brain Spark', desc: 'Finish any Brain Training exercise.' },
  { id: 'streak-3', title: 'Three-Day Focus', desc: 'Build a 3-day training or play streak.' },
  { id: 'sudoku-solver', title: 'Grid Architect', desc: 'Complete a 9x9 Sudoku puzzle.' },
  { id: 'chess-tactician', title: 'Check & Mate', desc: 'Win a game of Chess.' },
  { id: 'uno-partner', title: 'Team Synergy', desc: 'Win an UNO 2v2 Team match.' },
  { id: 'ludo-runner', title: 'Home Stretch', desc: 'Win a 4-player Ludo match.' },
  { id: 'math-ace', title: 'Rapid Calculator', desc: 'Score 800+ in Math Challenge.' },
  { id: 'quiz-champion', title: 'Trivia Leader', desc: 'Finish #1 in Quiz Battle.' },
  { id: 'room-host', title: 'Table Host', desc: 'Create or join a Multiplayer room.' },
  { id: 'profile-styled', title: 'Identity Crafted', desc: 'Customize your Guest username or avatar.' },
  { id: 'ten-wins', title: 'Deca Victories', desc: 'Reach 10 total wins across any game.' }
];

export function getGameById(id) {
  return GAMES_CATALOG.find((game) => game.id === id) || null;
}
