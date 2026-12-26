/**
 * MINDORA Brain Drills Pure Content & Procedural Puzzle Engine
 */

export const QUESTION_SETS = {
  'number-sequence': [
    { q: '3, 7, 15, 31, ?', opts: ['47', '59', '63', '65'], ans: 2 },
    { q: '2, 6, 12, 20, 30, ?', opts: ['40', '42', '44', '38'], ans: 1 },
    { q: '81, 27, 9, 3, ?', opts: ['0', '1', '2', '1.5'], ans: 1 },
    { q: '5, 11, 17, 23, ?', opts: ['27', '28', '29', '31'], ans: 2 },
    { q: '1, 1, 2, 3, 5, 8, ?', opts: ['11', '12', '13', '15'], ans: 2 },
    { q: '4, 9, 16, 25, 36, ?', opts: ['45', '47', '49', '52'], ans: 2 },
    { q: '2, 5, 10, 17, 26, ?', opts: ['35', '36', '37', '39'], ans: 2 },
    { q: '64, 32, 16, 8, ?', opts: ['2', '4', '6', '0'], ans: 1 },
    { q: '1, 4, 10, 22, 46, ?', opts: ['88', '92', '94', '96'], ans: 2 },
    { q: '3, 6, 11, 18, 27, ?', opts: ['36', '38', '40', '42'], ans: 1 },
    { q: '10, 13, 18, 25, 34, ?', opts: ['43', '45', '47', '49'], ans: 1 },
    { q: '1, 3, 9, 27, ?', opts: ['54', '72', '81', '90'], ans: 2 }
  ],
  'iq-logic': [
    { q: 'All Bloops are Razzies. All Razzies are Lazzies. Therefore all Bloops are definitely:', opts: ['Lazzies', 'Not Razzies', 'Bigger than Razzies', 'None of these'], ans: 0 },
    { q: 'Which number does not belong in the group: 16, 25, 36, 48, 64?', opts: ['16', '25', '48', '64'], ans: 2 },
    { q: 'If CLOCK is coded as 3-12-15-3-11, what is the code for MIND?', opts: ['13-9-14-4', '12-8-13-3', '14-9-15-4', '13-10-14-5'], ans: 0 },
    { q: 'A clock shows 3:15. What is the acute angle between the hour and minute hands?', opts: ['0°', '7.5°', '15°', '22.5°'], ans: 1 },
    { q: 'Next letter in sequence: Z, X, V, T, R, ?', opts: ['Q', 'P', 'O', 'N'], ans: 1 },
    { q: 'If 5 machines take 5 minutes to make 5 widgets, how long do 100 machines take to make 100 widgets?', opts: ['100 minutes', '20 minutes', '5 minutes', '1 minute'], ans: 2 },
    { q: 'Maya is taller than Leo, and Leo is taller than Rani. Who is the shortest?', opts: ['Maya', 'Leo', 'Rani', 'Cannot be determined'], ans: 2 },
    { q: 'A bat and a ball cost $1.10 in total. The bat costs $1.00 more than the ball. How much does the ball cost?', opts: ['$0.10', '$0.05', '$0.15', '$0.01'], ans: 1 },
    { q: 'If it takes 8 painters 6 hours to paint a hall, how many hours do 12 painters take at the same rate?', opts: ['3 hours', '4 hours', '5 hours', '9 hours'], ans: 1 },
    { q: 'Which word is the odd one out: Triangle, Hexagon, Cube, Pentagon?', opts: ['Triangle', 'Hexagon', 'Cube', 'Pentagon'], ans: 2 },
    { q: 'In a race, you overtake the person in 2nd place. What place are you in now?', opts: ['1st place', '2nd place', '3rd place', 'Tied for 1st'], ans: 1 },
    { q: 'If every square is a rectangle and no rectangle is a circle, which must be true?', opts: ['Some squares are circles', 'No square is a circle', 'Every rectangle is a square', 'Some circles are squares'], ans: 1 }
  ],
  'shape-rotation': [
    {
      q: 'An L-shaped tile points UP-RIGHT. Rotate it 90° clockwise. Which direction does the tip point?',
      opts: ['DOWN-RIGHT', 'UP-LEFT', 'DOWN-LEFT', 'UP-RIGHT'],
      ans: 0,
      svg: '<svg width="72" height="72" viewBox="0 0 72 72"><rect x="16" y="12" width="16" height="44" rx="3" fill="#1E4D3B"/><rect x="16" y="12" width="38" height="16" rx="3" fill="#B85233"/></svg>'
    },
    {
      q: 'An arrow points NORTH (Up). Rotate it 180° clockwise, then 90° counter-clockwise. Final direction?',
      opts: ['North', 'East', 'South', 'West'],
      ans: 1,
      svg: '<svg width="72" height="72" viewBox="0 0 72 72"><polygon points="36,10 56,34 44,34 44,60 28,60 28,34 16,34" fill="#1E4D3B"/></svg>'
    },
    {
      q: 'How many small unit cubes of a painted 3×3×3 cube have exactly 2 painted sides?',
      opts: ['8', '12', '6', '16'],
      ans: 1,
      svg: '<svg width="72" height="72" viewBox="0 0 72 72"><rect x="16" y="16" width="40" height="40" rx="6" fill="#EDE5D6" stroke="#1F2421" stroke-width="2.5"/><line x1="29" y1="16" x2="29" y2="56" stroke="#1F2421" stroke-width="2"/><line x1="43" y1="16" x2="43" y2="56" stroke="#1F2421" stroke-width="2"/><line x1="16" y1="29" x2="56" y2="29" stroke="#1F2421" stroke-width="2"/><line x1="16" y1="43" x2="56" y2="43" stroke="#1F2421" stroke-width="2"/></svg>'
    },
    {
      q: 'A right triangle sits on its bottom leg facing RIGHT. Flip it horizontally, then rotate 180°. Tip faces:',
      opts: ['UP-RIGHT', 'DOWN-RIGHT', 'UP-LEFT', 'DOWN-LEFT'],
      ans: 0,
      svg: '<svg width="72" height="72" viewBox="0 0 72 72"><polygon points="16,56 16,16 56,56" fill="#1D7268"/></svg>'
    },
    {
      q: 'A pointer faces EAST (Right). Rotate it 270° clockwise. Which direction does it face now?',
      opts: ['North', 'South', 'West', 'East'],
      ans: 0,
      svg: '<svg width="72" height="72" viewBox="0 0 72 72"><polygon points="62,36 38,16 38,28 12,28 12,44 38,44 38,56" fill="#B85233"/></svg>'
    },
    {
      q: 'A small dot sits in the TOP-LEFT corner of a square card. Rotate the card 90° counter-clockwise. Where is the dot?',
      opts: ['Bottom-Left', 'Top-Right', 'Bottom-Right', 'Top-Left'],
      ans: 0,
      svg: '<svg width="72" height="72" viewBox="0 0 72 72"><rect x="12" y="12" width="48" height="48" rx="8" fill="#FFFDF9" stroke="#1F2421" stroke-width="2.5"/><circle cx="24" cy="24" r="7" fill="#B83A4B"/></svg>'
    },
    {
      q: 'How many corner unit cubes on a painted 3×3×3 cube have 3 painted faces?',
      opts: ['4', '6', '8', '12'],
      ans: 2,
      svg: '<svg width="72" height="72" viewBox="0 0 72 72"><rect x="16" y="16" width="40" height="40" rx="6" fill="#FCF4DC" stroke="#1F2421" stroke-width="2.5"/><circle cx="22" cy="22" r="3.5" fill="#B85233"/><circle cx="50" cy="22" r="3.5" fill="#B85233"/><circle cx="22" cy="50" r="3.5" fill="#B85233"/><circle cx="50" cy="50" r="3.5" fill="#B85233"/></svg>'
    },
    {
      q: 'A flag points UP-LEFT. Flip it vertically across a horizontal mirror line. Which way does the flag point?',
      opts: ['UP-RIGHT', 'DOWN-LEFT', 'DOWN-RIGHT', 'UP-LEFT'],
      ans: 1,
      svg: '<svg width="72" height="72" viewBox="0 0 72 72"><rect x="44" y="14" width="6" height="44" rx="2" fill="#1F2421"/><polygon points="44,14 16,24 44,34" fill="#394E7A"/></svg>'
    }
  ]
};

export const WORD_SCRAMBLE_BANK = [
  { word: 'SUDOKU', hint: '9×9 number deduction grid' },
  { word: 'KNIGHT', hint: 'L-jumping Chess piece' },
  { word: 'LOGIC', hint: 'Structured step-by-step reasoning' },
  { word: 'STREAK', hint: 'Consecutive days of play' },
  { word: 'PUZZLE', hint: 'Brain-teasing tabletop challenge' },
  { word: 'BISHOP', hint: 'Diagonal-sliding Chess piece' },
  { word: 'CASTLE', hint: 'King and Rook defensive move' },
  { word: 'GAMBIT', hint: 'Strategic opening sacrifice' },
  { word: 'DOMINO', hint: 'Dotted matching tabletop tile' },
  { word: 'TOKENS', hint: 'Pieces raced across a Ludo board' },
  { word: 'MEMORY', hint: 'Recall skill trained by pairs' },
  { word: 'SPRINT', hint: 'Fast timed mental burst' },
  { word: 'VECTOR', hint: 'Quantity with direction and magnitude' },
  { word: 'CIPHER', hint: 'Secret encoded message' },
  { word: 'MATRIX', hint: 'Rectangular grid of symbols' },
  { word: 'PRISM', hint: 'Faceted geometric shape' },
  { word: 'ANCHOR', hint: 'Steady reference point' },
  { word: 'WALNUT', hint: 'Dark wood used on classic Chess boards' },
  { word: 'BRIDGE', hint: 'Classic four-player card game' },
  { word: 'CHECK', hint: 'Direct threat on the opponent King' },
  { word: 'DEALER', hint: 'Player who distributes the cards' },
  { word: 'RIDDLE', hint: 'Clever wordplay question' },
  { word: 'TACTIC', hint: 'Short-term winning combination' },
  { word: 'WINNER', hint: 'Champion at the end of a match' },
  { word: 'REFLEX', hint: 'Rapid millisecond response' },
  { word: 'ROSTER', hint: 'List of players seated at a table' }
];

const DRILL_SHAPES = ['circle', 'square', 'triangle', 'diamond', 'star', 'hex'];
const DRILL_COLORS = ['#1E4D3B', '#B85233', '#394E7A', '#E4B23C', '#B83A4B', '#1D7268'];

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function drawQuestions(gameId, count = 6) {
  const bank = QUESTION_SETS[gameId] || QUESTION_SETS['number-sequence'];
  return shuffle(bank).slice(0, Math.min(count, bank.length));
}

export function drawWords(count = 5) {
  return shuffle(WORD_SCRAMBLE_BANK).slice(0, Math.min(count, WORD_SCRAMBLE_BANK.length));
}

export function renderDrillShapeSvg(shape, color, size = 34) {
  const stroke = color === '#E4B23C' ? '#1F2421' : 'none';
  const sw = color === '#E4B23C' ? '1.8' : '0';
  const bodies = {
    circle: `<circle cx="20" cy="20" r="12" fill="${color}" stroke="${stroke}" stroke-width="${sw}"/>`,
    square: `<rect x="8" y="8" width="24" height="24" rx="5" fill="${color}" stroke="${stroke}" stroke-width="${sw}"/>`,
    triangle: `<polygon points="20,6 34,32 6,32" fill="${color}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`,
    diamond: `<polygon points="20,4 36,20 20,36 4,20" fill="${color}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`,
    star: `<polygon points="20,4 24,15 36,15 26,22 30,34 20,27 10,34 14,22 4,15 16,15" fill="${color}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`,
    hex: `<polygon points="20,5 33,12.5 33,27.5 20,35 7,27.5 7,12.5" fill="${color}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true">${bodies[shape] || bodies.circle}</svg>`;
}

/**
 * Generates a color-blind accessible Spot the Difference round where the single differing tile
 * ALWAYS changes both shape AND color.
 */
export function generateSpotDifferenceRound(roundIdx = 0) {
  const size = roundIdx >= 3 ? 4 : 3;
  const total = size * size;
  const leftTiles = Array.from({ length: total }, () => ({
    shape: DRILL_SHAPES[Math.floor(Math.random() * DRILL_SHAPES.length)],
    color: DRILL_COLORS[Math.floor(Math.random() * DRILL_COLORS.length)]
  }));
  const diffIndex = Math.floor(Math.random() * total);
  const orig = leftTiles[diffIndex];
  const altShapes = DRILL_SHAPES.filter((s) => s !== orig.shape);
  const altColors = DRILL_COLORS.filter((c) => c !== orig.color);

  const rightTiles = leftTiles.map((t, idx) => {
    if (idx !== diffIndex) return { ...t };
    return {
      shape: altShapes[Math.floor(Math.random() * altShapes.length)],
      color: altColors[Math.floor(Math.random() * altColors.length)]
    };
  });

  return { size, leftTiles, rightTiles, diffIndex };
}

/**
 * Generates a progressive Visual Search round with SVG shape + color tiles and strictly ONE target.
 */
export function generateVisualSearchRound(roundIdx = 0) {
  const cols = roundIdx < 2 ? 4 : 5;
  const rows = roundIdx < 2 ? 4 : roundIdx < 4 ? 4 : 5;
  const total = cols * rows;

  const shapes = shuffle(DRILL_SHAPES);
  const colors = shuffle(DRILL_COLORS);
  const target = { shape: shapes[0], color: colors[0] };

  // Decoys differ from target by shape, color, or both — never matching both
  const decoyPool = [
    { shape: shapes[1], color: colors[0] },
    { shape: shapes[0], color: colors[1] },
    { shape: shapes[1], color: colors[1] },
    { shape: shapes[2], color: colors[0] }
  ];

  const targetIdx = Math.floor(Math.random() * total);
  const tiles = Array.from({ length: total }, (_, idx) => {
    if (idx === targetIdx) return { ...target };
    const pick = decoyPool[Math.floor(Math.random() * decoyPool.length)];
    return { ...pick };
  });

  return { cols, rows, target, targetIdx, tiles };
}
