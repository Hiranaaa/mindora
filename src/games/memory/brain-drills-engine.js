/**
 * MINDORA Brain Drills Pure Content & Procedural Puzzle Engine (Bilingual EN / ID + Level 1-10)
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
    {
      q: 'All Bloops are Razzies. All Razzies are Lazzies. Therefore all Bloops are definitely:',
      qId: 'Semua Bloop adalah Razzie. Semua Razzie adalah Lazzie. Maka semua Bloop pasti:',
      opts: ['Lazzies', 'Not Razzies', 'Bigger than Razzies', 'None of these'],
      optsId: ['Lazzie', 'Bukan Razzie', 'Lebih besar dari Razzie', 'Tidak satupun'],
      ans: 0
    },
    {
      q: 'Which number does not belong in the group: 16, 25, 36, 48, 64?',
      qId: 'Angka mana yang tidak termasuk pola kuadrat: 16, 25, 36, 48, 64?',
      opts: ['16', '25', '48', '64'],
      optsId: ['16', '25', '48', '64'],
      ans: 2
    },
    {
      q: 'If CLOCK is coded as 3-12-15-3-11, what is the code for MIND?',
      qId: 'Jika CLOCK dikodekan sebagai 3-12-15-3-11, berapakah kode untuk MIND?',
      opts: ['13-9-14-4', '12-8-13-3', '14-9-15-4', '13-10-14-5'],
      optsId: ['13-9-14-4', '12-8-13-3', '14-9-15-4', '13-10-14-5'],
      ans: 0
    },
    {
      q: 'A clock shows 3:15. What is the acute angle between the hour and minute hands?',
      qId: 'Jam menunjukkan pukul 03:15. Berapakah sudut lancip antara jarum jam dan jarum menit?',
      opts: ['0°', '7.5°', '15°', '22.5°'],
      optsId: ['0°', '7.5°', '15°', '22.5°'],
      ans: 1
    },
    {
      q: 'Next letter in sequence: Z, X, V, T, R, ?',
      qId: 'Huruf berikutnya dalam urutan: Z, X, V, T, R, ?',
      opts: ['Q', 'P', 'O', 'N'],
      optsId: ['Q', 'P', 'O', 'N'],
      ans: 1
    },
    {
      q: 'If 5 machines take 5 minutes to make 5 widgets, how long do 100 machines take to make 100 widgets?',
      qId: 'Jika 5 mesin butuh 5 menit untuk membuat 5 alat, berapa lama 100 mesin membuat 100 alat?',
      opts: ['100 minutes', '20 minutes', '5 minutes', '1 minute'],
      optsId: ['100 menit', '20 menit', '5 menit', '1 menit'],
      ans: 2
    },
    {
      q: 'Maya is taller than Leo, and Leo is taller than Rani. Who is the shortest?',
      qId: 'Maya lebih tinggi daripada Leo, dan Leo lebih tinggi daripada Rani. Siapa yang paling pendek?',
      opts: ['Maya', 'Leo', 'Rani', 'Cannot be determined'],
      optsId: ['Maya', 'Leo', 'Rani', 'Tidak dapat ditentukan'],
      ans: 2
    },
    {
      q: 'A bat and a ball cost $1.10 in total. The bat costs $1.00 more than the ball. How much does the ball cost?',
      qId: 'Total harga pemukul dan bola adalah Rp11.000. Pemukul lebih mahal Rp10.000 dari bola. Berapa harga bola?',
      opts: ['$0.10', '$0.05', '$0.15', '$0.01'],
      optsId: ['Rp1.000', 'Rp500', 'Rp1.500', 'Rp100'],
      ans: 1
    },
    {
      q: 'If it takes 8 painters 6 hours to paint a hall, how many hours do 12 painters take at the same rate?',
      qId: 'Jika 8 pelukis butuh 6 jam untuk mengecat aula, berapa jam yang dibutuhkan 12 pelukis?',
      opts: ['3 hours', '4 hours', '5 hours', '9 hours'],
      optsId: ['3 jam', '4 jam', '5 jam', '9 jam'],
      ans: 1
    },
    {
      q: 'Which word is the odd one out: Triangle, Hexagon, Cube, Pentagon?',
      qId: 'Manakah yang berbeda kelompok: Segitiga, Heksagon, Kubus, Pentagon?',
      opts: ['Triangle', 'Hexagon', 'Cube', 'Pentagon'],
      optsId: ['Segitiga', 'Heksagon', 'Kubus', 'Pentagon'],
      ans: 2
    },
    {
      q: 'In a race, you overtake the person in 2nd place. What place are you in now?',
      qId: 'Dalam lomba lari, kamu menyalip pelari di posisi ke-2. Kamu sekarang berada di posisi berapa?',
      opts: ['1st place', '2nd place', '3rd place', 'Tied for 1st'],
      optsId: ['Posisi ke-1', 'Posisi ke-2', 'Posisi ke-3', 'Seri posisi 1'],
      ans: 1
    },
    {
      q: 'If every square is a rectangle and no rectangle is a circle, which must be true?',
      qId: 'Jika setiap persegi adalah persegi panjang dan tak ada persegi panjang yang merupakan lingkaran, maka:',
      opts: ['Some squares are circles', 'No square is a circle', 'Every rectangle is a square', 'Some circles are squares'],
      optsId: ['Sebagian persegi adalah lingkaran', 'Tidak ada persegi yang merupakan lingkaran', 'Semua persegi panjang adalah persegi', 'Sebagian lingkaran adalah persegi'],
      ans: 1
    }
  ],
  'shape-rotation': [
    {
      q: 'An L-shaped tile points UP-RIGHT. Rotate it 90° clockwise. Which direction does the tip point?',
      qId: 'Bentuk huruf L menghadap KANAN-ATAS. Putar 90° searah jarum jam. Ke mana ujungnya menghadap?',
      opts: ['DOWN-RIGHT', 'UP-LEFT', 'DOWN-LEFT', 'UP-RIGHT'],
      optsId: ['KANAN-BAWAH', 'KIRI-ATAS', 'KIRI-BAWAH', 'KANAN-ATAS'],
      ans: 0,
      svg: '<svg width="72" height="72" viewBox="0 0 72 72"><rect x="16" y="12" width="16" height="44" rx="3" fill="#2563EB"/><rect x="16" y="12" width="38" height="16" rx="3" fill="#EF4444"/></svg>'
    },
    {
      q: 'An arrow points NORTH (Up). Rotate it 180° clockwise, then 90° counter-clockwise. Final direction?',
      qId: 'Panah menunjuk UTARA (Atas). Putar 180° searah jarum jam, lalu 90° berlawanan arah. Arah akhirnya?',
      opts: ['North', 'East', 'South', 'West'],
      optsId: ['Utara', 'Timur', 'Selatan', 'Barat'],
      ans: 1,
      svg: '<svg width="72" height="72" viewBox="0 0 72 72"><polygon points="36,10 56,34 44,34 44,60 28,60 28,34 16,34" fill="#10B981"/></svg>'
    },
    {
      q: 'How many small unit cubes of a painted 3×3×3 cube have exactly 2 painted sides?',
      qId: 'Berapa banyak kubus kecil pada kubus 3×3×3 yang dicat penuh yang memiliki tepat 2 sisi bercat?',
      opts: ['8', '12', '6', '16'],
      optsId: ['8', '12', '6', '16'],
      ans: 1,
      svg: '<svg width="72" height="72" viewBox="0 0 72 72"><rect x="16" y="16" width="40" height="40" rx="6" fill="#E2E8F0" stroke="#0F172A" stroke-width="2.5"/><line x1="29" y1="16" x2="29" y2="56" stroke="#0F172A" stroke-width="2"/><line x1="43" y1="16" x2="43" y2="56" stroke="#0F172A" stroke-width="2"/><line x1="16" y1="29" x2="56" y2="29" stroke="#0F172A" stroke-width="2"/><line x1="16" y1="43" x2="56" y2="43" stroke="#0F172A" stroke-width="2"/></svg>'
    },
    {
      q: 'A right triangle sits on its bottom leg facing RIGHT. Flip it horizontally, then rotate 180°. Tip faces:',
      qId: 'Segitiga siku-siku bertumpu di alas menghadap KANAN. Balik horizontal lalu putar 180°. Ujungnya menghadap:',
      opts: ['UP-RIGHT', 'DOWN-RIGHT', 'UP-LEFT', 'DOWN-LEFT'],
      optsId: ['KANAN-ATAS', 'KANAN-BAWAH', 'KIRI-ATAS', 'KIRI-BAWAH'],
      ans: 0,
      svg: '<svg width="72" height="72" viewBox="0 0 72 72"><polygon points="16,56 16,16 56,56" fill="#0EA5E9"/></svg>'
    },
    {
      q: 'A pointer faces EAST (Right). Rotate it 270° clockwise. Which direction does it face now?',
      qId: 'Penunjuk arah menghadap TIMUR (Kanan). Putar 270° searah jarum jam. Sekarang menghadap ke mana?',
      opts: ['North', 'South', 'West', 'East'],
      optsId: ['Utara', 'Selatan', 'Barat', 'Timur'],
      ans: 0,
      svg: '<svg width="72" height="72" viewBox="0 0 72 72"><polygon points="62,36 38,16 38,28 12,28 12,44 38,44 38,56" fill="#F97316"/></svg>'
    },
    {
      q: 'A small dot sits in the TOP-LEFT corner of a square card. Rotate the card 90° counter-clockwise. Where is the dot?',
      qId: 'Sebuah titik berada di sudut KIRI-ATAS kartu persegi. Putar kartu 90° berlawanan jarum jam. Di mana titiknya?',
      opts: ['Bottom-Left', 'Top-Right', 'Bottom-Right', 'Top-Left'],
      optsId: ['Kiri-Bawah', 'Kanan-Atas', 'Kanan-Bawah', 'Kiri-Atas'],
      ans: 0,
      svg: '<svg width="72" height="72" viewBox="0 0 72 72"><rect x="12" y="12" width="48" height="48" rx="8" fill="#FFFFFF" stroke="#0F172A" stroke-width="2.5"/><circle cx="24" cy="24" r="7" fill="#EF4444"/></svg>'
    },
    {
      q: 'How many corner unit cubes on a painted 3×3×3 cube have 3 painted faces?',
      qId: 'Berapa banyak kubus sudut pada kubus 3×3×3 bercat yang memiliki 3 sisi bercat?',
      opts: ['4', '6', '8', '12'],
      optsId: ['4', '6', '8', '12'],
      ans: 2,
      svg: '<svg width="72" height="72" viewBox="0 0 72 72"><rect x="16" y="16" width="40" height="40" rx="6" fill="#FEF3C7" stroke="#0F172A" stroke-width="2.5"/><circle cx="22" cy="22" r="3.5" fill="#EF4444"/><circle cx="50" cy="22" r="3.5" fill="#EF4444"/><circle cx="22" cy="50" r="3.5" fill="#EF4444"/><circle cx="50" cy="50" r="3.5" fill="#EF4444"/></svg>'
    },
    {
      q: 'A flag points UP-LEFT. Flip it vertically across a horizontal mirror line. Which way does the flag point?',
      qId: 'Bendera menghadap KIRI-ATAS. Cerminkan secara vertikal melewati garis mendatar. Ke mana arah bendera?',
      opts: ['UP-RIGHT', 'DOWN-LEFT', 'DOWN-RIGHT', 'UP-LEFT'],
      optsId: ['KANAN-ATAS', 'KIRI-BAWAH', 'KANAN-BAWAH', 'KIRI-ATAS'],
      ans: 1,
      svg: '<svg width="72" height="72" viewBox="0 0 72 72"><rect x="44" y="14" width="6" height="44" rx="2" fill="#0F172A"/><polygon points="44,14 16,24 44,34" fill="#7C3AED"/></svg>'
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

export const WORD_SCRAMBLE_BANK_ID = [
  { word: 'CATUR', hint: 'Permainan strategi papan 8×8' },
  { word: 'LOGIKA', hint: 'Penalaran runtut langkah demi langkah' },
  { word: 'SUDOKU', hint: 'Teka-teki angka kotak 9×9' },
  { word: 'BENTENG', hint: 'Bidak catur yang bergerak lurus' },
  { word: 'KARTU', hint: 'Dimainkan di meja UNO' },
  { word: 'STRATEGI', hint: 'Rencana jangka panjang untuk menang' },
  { word: 'MISTERI', hint: 'Teka-teki yang perlu dipecahkan' },
  { word: 'KOMPAS', hint: 'Alat penunjuk arah mata angin' },
  { word: 'BINTANG', hint: 'Benda langit bercahaya di malam hari' },
  { word: 'SAMUDRA', hint: 'Lautan sangat luas di permukaan Bumi' },
  { word: 'CAHAYA', hint: 'Sinar yang menerangi kegelapan' },
  { word: 'KILAT', hint: 'Sangat cepat bagai petir' },
  { word: 'PULAU', hint: 'Daratan yang dikelilingi perairan' },
  { word: 'GUNUNG', hint: 'Dataran tinggi menjulang ke awan' },
  { word: 'LANGIT', hint: 'Ruang biru luas di atas kita' },
  { word: 'PELANGI', hint: 'Lengkungan tujuh warna usai hujan' },
  { word: 'SEJARAH', hint: 'Catatan peristiwa masa lampau' },
  { word: 'RUMUS', hint: 'Formula hitungan matematika' },
  { word: 'ANGKA', hint: 'Lambang bilangan dari 0 sampai 9' },
  { word: 'WAKTU', hint: 'Detik dan menit yang terus berjalan' },
  { word: 'CERDAS', hint: 'Tajam akal dan cepat memahami' },
  { word: 'JUARA', hint: 'Pemenang peringkat pertama' },
  { word: 'FOKUS', hint: 'Pusat perhatian penuh pada satu hal' },
  { word: 'PINTAR', hint: 'Pandai menyelesaikan tantangan' },
  { word: 'BIDAK', hint: 'Pion atau buah di papan permainan' },
  { word: 'TAKTIK', hint: 'Kombinasi langkah jitu jangka pendek' }
];

const DRILL_SHAPES = ['circle', 'square', 'triangle', 'diamond', 'star', 'hex'];
const DRILL_COLORS = ['#10B981', '#EF4444', '#2563EB', '#FACC15', '#7C3AED', '#0EA5E9'];

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildProceduralSequenceQuestion(level = 4, lang = 'en') {
  const rand = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
  const kind = level >= 7 ? rand(0, 2) : rand(0, 1);
  let seq = [];
  let ans = 0;

  if (kind === 0) {
    // Second-order arithmetic growth: +d, +(d+step), +(d+2*step)...
    const start = rand(2, 12);
    const d0 = rand(2, 6);
    const step = level >= 7 ? rand(3, 6) : rand(2, 4);
    let cur = start;
    seq.push(cur);
    for (let i = 0; i < 4; i += 1) {
      cur += d0 + i * step;
      seq.push(cur);
    }
    ans = cur + d0 + 4 * step;
  } else if (kind === 1) {
    // Affine recurrence: x_{n+1} = 2 * x_n + k
    const k = rand(-3, 5) || 2;
    let cur = rand(2, 5);
    seq.push(cur);
    for (let i = 0; i < 3; i += 1) {
      cur = cur * 2 + k;
      seq.push(cur);
    }
    ans = cur * 2 + k;
  } else {
    // Alternating / squared offset: n^2 + offset
    const offset = rand(1, 9);
    const baseN = rand(2, 5);
    for (let i = 0; i < 4; i += 1) {
      seq.push((baseN + i) ** 2 + offset);
    }
    ans = (baseN + 4) ** 2 + offset;
  }

  const distractors = new Set([String(ans)]);
  const offsets = [-6, -4, -2, 2, 4, 6, 8, -8];
  for (const off of shuffle(offsets)) {
    if (distractors.size >= 4) break;
    if (ans + off > 0) distractors.add(String(ans + off));
  }
  const opts = shuffle(Array.from(distractors));
  const ansIdx = opts.indexOf(String(ans));
  const q = lang === 'id'
    ? `Lanjutkan pola: ${seq.join(', ')}, ?`
    : `Continue the pattern: ${seq.join(', ')}, ?`;
  return { q, qId: q, opts, optsId: opts, ans: ansIdx };
}

export function drawQuestions(gameId, count = 6, lang = 'en', level = 1) {
  const bank = QUESTION_SETS[gameId] || QUESTION_SETS['number-sequence'];
  if (gameId === 'number-sequence' && level >= 4) {
    const procCount = level >= 7 ? Math.min(count, 4) : Math.min(count, 3);
    const procItems = Array.from({ length: procCount }, () => buildProceduralSequenceQuestion(level, lang));
    const staticItems = shuffle(bank)
      .slice(0, Math.max(0, count - procItems.length))
      .map((item) => ({
        ...item,
        q: lang === 'id' ? (item.qId || item.q) : item.q,
        opts: lang === 'id' ? (item.optsId || item.opts) : item.opts
      }));
    return shuffle([...procItems, ...staticItems]);
  }
  return shuffle(bank).slice(0, Math.min(count, bank.length)).map((item) => ({
    ...item,
    q: lang === 'id' ? (item.qId || item.q) : item.q,
    opts: lang === 'id' ? (item.optsId || item.opts) : item.opts
  }));
}

export function drawWords(count = 5, lang = 'en', level = 1) {
  const source = lang === 'id' ? WORD_SCRAMBLE_BANK_ID : WORD_SCRAMBLE_BANK;
  const filtered = level <= 2
    ? source.filter((w) => w.word.length <= 6)
    : level >= 7
      ? source.filter((w) => w.word.length >= 6)
      : source;
  const pool = filtered.length >= count ? filtered : source;
  return shuffle(pool).slice(0, Math.min(count, pool.length));
}

export function renderDrillShapeSvg(shape, color, size = 34) {
  const stroke = color === '#FACC15' ? '#0F172A' : 'none';
  const sw = color === '#FACC15' ? '1.8' : '0';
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
 * ALWAYS changes both shape AND color. Scales cleanly with Level 1-10.
 */
export function generateSpotDifferenceRound(roundIdx = 0, level = 1) {
  const size = level >= 8 ? 5 : (level >= 4 || roundIdx >= 3) ? 4 : 3;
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
export function generateVisualSearchRound(roundIdx = 0, level = 1) {
  const cols = level <= 2 && roundIdx < 2 ? 4 : 5;
  const rows = level <= 2 && roundIdx < 2 ? 4 : (level >= 7 || roundIdx >= 4) ? 5 : 4;
  const total = cols * rows;

  const shapes = shuffle(DRILL_SHAPES);
  const colors = shuffle(DRILL_COLORS);
  const target = { shape: shapes[0], color: colors[0] };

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
