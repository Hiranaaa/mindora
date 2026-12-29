import { getAvatarSvg, getTrophyIllustrationSvg } from '../../components/game-art.js';
import { showToast } from '../../components/toast.js';
import { ensureGuestProfile, recordCompletedGame } from '../../services/guest.js';
import { getLanguage, t } from '../../services/i18n.js';
import {
  advanceGameLevelOnWin,
  bindLevelBar,
  getGameLevelState,
  getLevelSpec,
  renderLevelBar,
  renderNextLevelButton,
  setGameLevel
} from '../../services/levels.js';
import { saveMatchResultRecord } from '../../services/supabase.js';
import { launchConfetti, popCalloutBadge } from '../../utils/fx.js';
import { escapeHtml, formatNumber, iconSvg } from '../../utils/helpers.js';
import { navigateTo } from '../../utils/router.js';
import { playTone } from '../../utils/sound.js';

export const QUIZ_BANK = [
  {
    cat: 'LOGIC & GEOMETRY',
    catId: 'LOGIKA & GEOMETRI',
    q: 'What is the exact sum of interior angles inside any quadrilateral?',
    qId: 'Berapa total jumlah sudut dalam dari bangun segiempat mana pun?',
    options: ['180 degrees', '360 degrees', '270 degrees', '540 degrees'],
    optionsId: ['180 derajat', '360 derajat', '270 derajat', '540 derajat'],
    answer: 1
  },
  {
    cat: 'COMPUTING',
    catId: 'KOMPUTASI',
    q: 'In binary, what decimal value does 10110 represent?',
    qId: 'Dalam bilangan biner, berapakah nilai desimal dari 10110?',
    options: ['18', '20', '22', '26'],
    optionsId: ['18', '20', '22', '26'],
    answer: 2
  },
  {
    cat: 'SCIENCE',
    catId: 'SAINS',
    q: 'Which planet in our Solar System rotates on its side at roughly a 98-degree tilt?',
    qId: 'Planet mana di Tata Surya yang berotasi miring sekitar 98 derajat?',
    options: ['Neptune', 'Saturn', 'Uranus', 'Mars'],
    optionsId: ['Neptunus', 'Saturnus', 'Uranus', 'Mars'],
    answer: 2
  },
  {
    cat: 'BOARD STRATEGY',
    catId: 'STRATEGI PAPAN',
    q: 'How many total squares are on a standard Chess board?',
    qId: 'Berapa total jumlah petak pada papan Catur standar?',
    options: ['48', '56', '64', '72'],
    optionsId: ['48', '56', '64', '72'],
    answer: 2
  },
  {
    cat: 'GEOGRAPHY',
    catId: 'GEOGRAFI',
    q: 'Which strait separates Asia from North America?',
    qId: 'Selat manakah yang memisahkan benua Asia dan Amerika Utara?',
    options: ['Strait of Malacca', 'Bering Strait', 'Strait of Gibraltar', 'Bosporus Strait'],
    optionsId: ['Selat Malaka', 'Selat Bering', 'Selat Gibraltar', 'Selat Bosporus'],
    answer: 1
  },
  {
    cat: 'NUMBER SENSE',
    catId: 'LOGIKA ANGKA',
    q: 'What is the only even prime number?',
    qId: 'Berapakah satu-satunya bilangan prima yang genap?',
    options: ['0', '2', '4', '6'],
    optionsId: ['0', '2', '4', '6'],
    answer: 1
  },
  {
    cat: 'COGNITIVE SCIENCE',
    catId: 'ILMU KOGNITIF',
    q: 'The interference between reading a color word and naming its ink color is known as what?',
    qId: 'Efek gangguan antara membaca nama warna dan menyebut warna tintanya dikenal sebagai apa?',
    options: ['Stroop Effect', 'Flynn Effect', 'Placebo Shift', 'Zeigarnik Loop'],
    optionsId: ['Efek Stroop', 'Efek Flynn', 'Efek Plasebo', 'Efek Zeigarnik'],
    answer: 0
  },
  {
    cat: 'WORLD CULTURE',
    catId: 'BUDAYA DUNIA',
    q: 'Which ancient board game uses black and white stones on a 19×19 grid of intersections?',
    qId: 'Permainan papan kuno mana yang menggunakan batu hitam-putih di grid 19×19?',
    options: ['Backgammon', 'Shogi', 'Go (Weiqi)', 'Mancala'],
    optionsId: ['Backgammon', 'Shogi', 'Go (Weiqi)', 'Congklak'],
    answer: 2
  },
  {
    cat: 'PHYSICS',
    catId: 'FISIKA',
    q: 'What SI unit is used to measure electrical resistance?',
    qId: 'Satuan SI apakah yang digunakan untuk mengukur hambatan listrik?',
    options: ['Volt', 'Ampere', 'Ohm', 'Watt'],
    optionsId: ['Volt', 'Ampere', 'Ohm', 'Watt'],
    answer: 2
  },
  {
    cat: 'LOGIC PUZZLES',
    catId: 'TEKA-TEKI LOGIKA',
    q: 'In a standard 9×9 Sudoku puzzle, what is the sum of digits 1 through 9 in any single row?',
    qId: 'Pada Sudoku 9×9 standar, berapakah jumlah total angka 1 sampai 9 dalam satu baris?',
    options: ['36', '42', '45', '54'],
    optionsId: ['36', '42', '45', '54'],
    answer: 2
  },
  {
    cat: 'BOARD STRATEGY',
    catId: 'STRATEGI PAPAN',
    q: 'In Chess, which piece can leap over other pieces on the board?',
    qId: 'Dalam permainan Catur, bidak manakah yang bisa melompati bidak lain?',
    options: ['Bishop', 'Rook', 'Knight', 'Queen'],
    optionsId: ['Gajah (Bishop)', 'Benteng (Rook)', 'Kuda (Knight)', 'Ratu (Queen)'],
    answer: 2
  },
  {
    cat: 'SCIENCE',
    catId: 'SAINS',
    q: 'Which chemical element has the symbol Au on the periodic table?',
    qId: 'Unsur kimia apakah yang memiliki simbol Au di tabel periodik?',
    options: ['Silver', 'Gold', 'Argon', 'Aluminum'],
    optionsId: ['Perak', 'Emas', 'Argon', 'Aluminium'],
    answer: 1
  },
  {
    cat: 'GEOGRAPHY',
    catId: 'GEOGRAFI',
    q: 'Which archipelago nation spans more than 17,000 islands across the equator?',
    qId: 'Negara kepulauan mana yang membentang lebih dari 17.000 pulau di garis khatulistiwa?',
    options: ['Philippines', 'Japan', 'Indonesia', 'Maldives'],
    optionsId: ['Filipina', 'Jepang', 'Indonesia', 'Maladewa'],
    answer: 2
  },
  {
    cat: 'NUMBER SENSE',
    catId: 'LOGIKA ANGKA',
    q: 'What is the square root of 144?',
    qId: 'Berapakah akar kuadrat dari 144?',
    options: ['11', '12', '13', '14'],
    optionsId: ['11', '12', '13', '14'],
    answer: 1
  },
  {
    cat: 'COMPUTING',
    catId: 'KOMPUTASI',
    q: 'How many bits make up one standard byte?',
    qId: 'Berapa jumlah bit dalam satu byte standar?',
    options: ['4', '8', '16', '32'],
    optionsId: ['4', '8', '16', '32'],
    answer: 1
  },
  {
    cat: 'HISTORY',
    catId: 'SEJARAH',
    q: 'The classic board game Ludo evolved from which ancient Indian cross-and-circle game?',
    qId: 'Permainan papan klasik Ludo berasal dari permainan kuno India bernama apa?',
    options: ['Senet', 'Pachisi', 'Chaturanga', 'Nine Men’s Morris'],
    optionsId: ['Senet', 'Pachisi', 'Chaturanga', 'Nine Men’s Morris'],
    answer: 1
  },
  {
    cat: 'ASTRONOMY',
    catId: 'ASTRONOMI',
    q: 'Approximately how long does sunlight take to travel from the Sun to Earth?',
    qId: 'Kira-kira berapa lama cahaya Matahari menempuh perjalanan ke Bumi?',
    options: ['8 seconds', '8 minutes', '80 minutes', '8 hours'],
    optionsId: ['8 detik', '8 menit', '80 menit', '8 jam'],
    answer: 1
  },
  {
    cat: 'LANGUAGE',
    catId: 'BAHASA',
    q: 'What do you call a word or phrase that reads the same forwards and backwards, like "LEVEL"?',
    qId: 'Disebut apakah kata yang terbaca sama dari depan maupun belakang, seperti "KATAK"?',
    options: ['Anagram', 'Palindrome', 'Homonym', 'Acronym'],
    optionsId: ['Anagram', 'Palindrom', 'Homonim', 'Akronim'],
    answer: 1
  },
  {
    cat: 'CARD GAMES',
    catId: 'PERMAINAN KARTU',
    q: 'In a standard deck of 52 playing cards, how many cards belong to each suit?',
    qId: 'Dalam satu dek standar berisi 52 kartu remi, berapa jumlah kartu di setiap lambang?',
    options: ['10', '12', '13', '14'],
    optionsId: ['10', '12', '13', '14'],
    answer: 2
  },
  {
    cat: 'LOGIC & GEOMETRY',
    catId: 'LOGIKA & GEOMETRI',
    q: 'How many edges does a cube have?',
    qId: 'Berapakah jumlah rusuk yang dimiliki sebuah kubus?',
    options: ['6', '8', '12', '16'],
    optionsId: ['6', '8', '12', '16'],
    answer: 2
  },
  {
    cat: 'BIOLOGY',
    catId: 'BIOLOGI',
    q: 'Which organ in the human body consumes about 20% of total oxygen despite being ~2% of body weight?',
    qId: 'Organ tubuh manusia mana yang memakai sekitar 20% oksigen meski beratnya hanya ~2%?',
    options: ['Heart', 'Liver', 'Brain', 'Lungs'],
    optionsId: ['Jantung', 'Hati', 'Otak', 'Paru-paru'],
    answer: 2
  },
  {
    cat: 'GEOGRAPHY',
    catId: 'GEOGRAFI',
    q: 'What is the deepest known oceanic trench on Earth?',
    qId: 'Palung samudra terdalam yang diketahui di Bumi adalah?',
    options: ['Java Trench', 'Mariana Trench', 'Tonga Trench', 'Puerto Rico Trench'],
    optionsId: ['Palung Jawa', 'Palung Mariana', 'Palung Tonga', 'Palung Puerto Rico'],
    answer: 1
  },
  {
    cat: 'SCIENCE',
    catId: 'SAINS',
    q: 'At standard atmospheric pressure, at what temperature Celsius does pure water boil?',
    qId: 'Pada tekanan atmosfer standar, pada suhu berapa derajat Celcius air murni mendidih?',
    options: ['90°C', '95°C', '100°C', '110°C'],
    optionsId: ['90°C', '95°C', '100°C', '110°C'],
    answer: 2
  },
  {
    cat: 'COMPUTING',
    catId: 'KOMPUTASI',
    q: 'What does HTTP stand for on the World Wide Web?',
    qId: 'Apa kepanjangan dari HTTP di dunia web?',
    options: ['HyperText Transfer Protocol', 'High Tech Text Process', 'Host Terminal Transfer Port', 'Hyperlink Tool Text Path'],
    optionsId: ['HyperText Transfer Protocol', 'High Tech Text Process', 'Host Terminal Transfer Port', 'Hyperlink Tool Text Path'],
    answer: 0
  }
];

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const DEFAULT_BOTS = [
  { id: 'npc-n', name: 'Nadia-902', avatarId: 'avatar-02' },
  { id: 'npc-k', name: 'Kian-112', avatarId: 'avatar-07' },
  { id: 'npc-m', name: 'Mira-204', avatarId: 'avatar-08' }
];

export function mountQuizBattle(container, { game, roomConfig = null, shellControl = null, onFinish } = {}) {
  const profile = ensureGuestProfile();
  const lobbyBots = (roomConfig?.players || []).filter((p) => p.isBot);
  const resolvedBots = [0, 1, 2].map((i) => ({
    id: lobbyBots[i]?.id || DEFAULT_BOTS[i].id,
    name: lobbyBots[i]?.username || DEFAULT_BOTS[i].name,
    avatarId: lobbyBots[i]?.avatarId || DEFAULT_BOTS[i].avatarId,
    score: 0,
    isHuman: false
  }));

  let activeLevel = getGameLevelState('quiz-battle').currentLevel;
  let state = null;
  let timer = null;
  let nextTimeout = null;

  shellControl?.hideTimer?.();

  const clearTimers = () => {
    if (timer) window.clearInterval(timer);
    if (nextTimeout) window.clearTimeout(nextTimeout);
    timer = null;
    nextTimeout = null;
  };

  const getRoundDuration = () => {
    if (roomConfig?.turnTimer) return Math.max(8, Number(roomConfig.turnTimer));
    return Math.max(8, 17 - activeLevel); // Lv.1: 16s -> Lv.10: 8s
  };

  const getRoundCount = () => (activeLevel <= 2 ? 6 : activeLevel <= 6 ? 8 : 10);

  const initMatch = () => {
    clearTimers();
    shellControl?.markFinished?.(false);
    const roundDuration = getRoundDuration();
    const questions = [...QUIZ_BANK].sort(() => Math.random() - 0.5).slice(0, getRoundCount());
    state = {
      questions,
      roundDuration,
      roundIdx: 0,
      timeLeft: roundDuration,
      selectedIdx: null,
      revealed: false,
      botPicks: [],
      lastCallout: null,
      players: [
        { id: profile.id, name: profile.username, avatarId: profile.avatarId, score: 0, streak: 0, isHuman: true },
        ...resolvedBots.map((b) => ({ ...b, score: 0, streak: 0 }))
      ],
      startedAt: Date.now(),
      done: false,
      lastMatchId: null,
      lastAdvance: null
    };
    startRoundTimer();
    render();
  };

  const startRoundTimer = () => {
    clearTimers();
    state.timeLeft = state.roundDuration;
    state.selectedIdx = null;
    state.revealed = false;
    state.botPicks = [];
    state.lastCallout = null;

    timer = window.setInterval(() => {
      if (!state || state.done || state.revealed) return;
      state.timeLeft -= 1;
      const tEl = container.querySelector('#quiz-timer-val');
      const barEl = container.querySelector('#quiz-bar-fill');
      if (tEl) tEl.textContent = `${String(state.timeLeft).padStart(2, '0')}s`;
      if (barEl) barEl.style.width = `${Math.round((state.timeLeft / state.roundDuration) * 100)}%`;

      if (state.timeLeft <= 0) {
        lockRound(-1);
      }
    }, 1000);
  };

  const lockRound = (playerChoice) => {
    if (state.revealed) return;
    clearTimers();
    state.selectedIdx = playerChoice;
    state.revealed = true;

    const q = state.questions[state.roundIdx];
    const isFinale = state.roundIdx === state.questions.length - 1;
    const blitzMult = isFinale ? 2 : 1;
    const speedBonus = Math.max(0, Math.round((state.timeLeft / state.roundDuration) * 140));
    const human = state.players[0];

    if (playerChoice === q.answer) {
      human.streak += 1;
      const streakBonus = human.streak >= 2 ? (human.streak - 1) * 40 : 0;
      const gained = (100 + speedBonus + streakBonus) * blitzMult;
      human.score += gained;
      state.lastCallout = {
        text: `+${gained}${human.streak >= 2 ? ` (🔥x${human.streak})` : ''}`,
        variant: 'gold'
      };
      playTone(human.streak >= 2 ? 'combo' : 'success');
    } else {
      human.streak = 0;
      const penalty = playerChoice === -1 ? 25 : 50;
      human.score = Math.max(0, human.score - penalty);
      state.lastCallout = {
        text: `-${penalty} pts!`,
        variant: 'danger'
      };
      playTone(playerChoice === -1 ? 'tap' : 'error');
    }

    const spec = getLevelSpec(activeLevel);
    state.botPicks = state.players.slice(1).map((bot, idx) => {
      const baseAcc = 0.36 + spec.aiSkill * 0.54;
      const smartChance = Math.min(0.95, Math.max(0.25, baseAcc - idx * 0.07));
      const correct = Math.random() < smartChance;
      const choice = correct ? q.answer : (q.answer + 1 + Math.floor(Math.random() * 3)) % 4;
      if (choice === q.answer) {
        bot.streak += 1;
        const botStreakBonus = bot.streak >= 2 ? (bot.streak - 1) * 35 : 0;
        bot.score += (100 + Math.floor(Math.random() * (85 + activeLevel * 5)) + botStreakBonus) * blitzMult;
      } else {
        bot.streak = 0;
        bot.score = Math.max(0, bot.score - 50);
      }
      return { id: bot.id, avatarId: bot.avatarId, choice };
    });

    render();
    if (state.lastCallout) {
      popCalloutBadge(container.querySelector('#quiz-question-card'), state.lastCallout.text, state.lastCallout.variant);
    }

    nextTimeout = window.setTimeout(() => {
      if (state.roundIdx + 1 >= state.questions.length) {
        finishMatch();
      } else {
        state.roundIdx += 1;
        startRoundTimer();
        render();
      }
    }, 1400);
  };

  const finishMatch = () => {
    clearTimers();
    state.done = true;
    shellControl?.markFinished?.(true);
    const isId = getLanguage() === 'id';
    const sorted = [...state.players].sort((a, b) => b.score - a.score);
    const rank = sorted.findIndex((p) => p.isHuman) + 1;
    const won = rank === 1;
    const spec = getLevelSpec(activeLevel);
    playTone(won ? 'win' : 'lose');

    if (won) {
      state.lastAdvance = advanceGameLevelOnWin('quiz-battle', activeLevel);
      if (state.lastAdvance.newlyUnlocked) {
        showToast({ message: t('level.unlockedToast', { level: state.lastAdvance.unlockedLevel }), type: 'success' });
      }
    }

    const durationSec = Math.max(15, Math.round((Date.now() - state.startedAt) / 1000));
    const xpEarned = won ? Math.round(game.xpBase * spec.xpMult) : rank === 2 ? 50 : 30;

    const summary = recordCompletedGame({
      gameId: 'quiz-battle',
      gameTitle: game.title,
      category: game.category,
      mode: `4P Trivia · Lv.${activeLevel}`,
      result: won ? 'win' : 'loss',
      score: state.players[0].score,
      xpEarned,
      durationSec
    });

    const matchRecord = saveMatchResultRecord({
      gameId: 'quiz-battle',
      gameTitle: game.title,
      mode: '4P Trivia Arena',
      outcome: won
        ? (isId ? 'Juara #1 — Master Kuis!' : '1st Place — Quiz Champion!')
        : (isId ? `Peringkat #${rank} dari 4` : `Finished #${rank} of 4`),
      scoreLabel: `${formatNumber(state.players[0].score)} pts`,
      durationSec,
      xpEarned,
      standings: sorted.map((p, idx) => ({
        rank: idx + 1,
        name: p.name,
        score: `${formatNumber(p.score)} pts`,
        isUser: p.isHuman
      }))
    });

    state.lastMatchId = matchRecord.matchId;
    summary.newlyUnlocked.forEach((ach) => {
      showToast({ message: `Achievement Unlocked: ${ach.title}`, type: 'info' });
    });
    if (typeof onFinish === 'function') onFinish();
    render();
    if (won) launchConfetti(container.querySelector('.quiz-result-card'));
  };

  const handleKeydown = (e) => {
    if (!state || state.done || state.revealed) return;
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target?.tagName)) return;
    if (['1', '2', '3', '4'].includes(e.key)) {
      e.preventDefault();
      lockRound(Number(e.key) - 1);
    }
  };

  const render = () => {
    const isId = getLanguage() === 'id';
    const sorted = [...state.players].sort((a, b) => b.score - a.score);

    if (state.done) {
      const winner = sorted[0];
      const nextLv = winner.isHuman ? state.lastAdvance?.nextLevel : null;
      container.innerHTML = `
        <div class="bento-card quiz-result-card animate-pop" style="max-width:580px;margin-inline:auto;text-align:center;display:flex;flex-direction:column;align-items:center;gap:18px;">
          ${getTrophyIllustrationSvg()}
          <span class="badge ${winner.isHuman ? 'badge--teal' : 'badge--neutral'}">${isId ? 'ARENA SELESAI' : 'ARENA COMPLETE'} · Lv.${activeLevel}</span>
          <h1 class="section-h2">${winner.isHuman ? (isId ? 'Juara 1 Kuis!' : '1st Place Victory!') : `${escapeHtml(winner.name)} ${isId ? 'Memimpin Klasemen' : 'Leads the Table'}`}</h1>
          <div style="width:100%;display:flex;flex-direction:column;gap:8px;text-align:left;">
            ${sorted.map((p, idx) => `
              <div class="lobby-seat" style="${p.isHuman ? 'border-color:var(--brand-primary);background:var(--brand-primary-soft);' : ''}">
                <div class="lobby-seat__info">
                  <strong class="tabular-nums">#${idx + 1}</strong>
                  ${getAvatarSvg(p.avatarId, 'avatar--sm')}
                  <strong>${escapeHtml(p.name)}</strong>
                </div>
                <strong class="tabular-nums">${formatNumber(p.score)} pts</strong>
              </div>
            `).join('')}
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;">
            ${nextLv ? renderNextLevelButton(nextLv, 'quiz-next-level') : ''}
            <button type="button" class="btn btn--primary" id="quiz-replay">${iconSvg('refresh', 16)}<span>${escapeHtml(t('play.playAgain'))}</span></button>
            ${state.lastMatchId ? `<button type="button" class="btn btn--secondary" id="quiz-full-res">${isId ? 'Ringkasan Tanding' : 'Match Summary'}</button>` : ''}
          </div>
        </div>
      `;
      container.querySelector('#quiz-next-level')?.addEventListener('click', () => {
        if (nextLv) {
          setGameLevel('quiz-battle', nextLv);
          activeLevel = nextLv;
          initMatch();
        }
      });
      container.querySelector('#quiz-replay')?.addEventListener('click', initMatch);
      container.querySelector('#quiz-full-res')?.addEventListener('click', () => navigateTo(`/multiplayer/results/${state.lastMatchId}`));
      return;
    }

    const q = state.questions[state.roundIdx];
    const qCat = isId ? (q.catId || q.cat) : q.cat;
    const qPrompt = isId ? (q.qId || q.q) : q.q;
    const qOpts = isId ? (q.optionsId || q.options) : q.options;
    const barPct = Math.round((state.timeLeft / state.roundDuration) * 100);
    const isFinale = state.roundIdx === state.questions.length - 1;
    const humanStreak = state.players[0]?.streak || 0;

    container.innerHTML = `
      <div class="arena-split">
        <div style="display:flex;flex-direction:column;gap:16px;">
          <div class="arena-hud-bar">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <span class="badge badge--teal tabular-nums">${isId ? 'Ronde' : 'Round'} ${state.roundIdx + 1} / ${state.questions.length}</span>
              ${isFinale ? '<span class="badge badge--yellow">⚡ 2× BLITZ</span>' : ''}
              ${humanStreak >= 2 ? `<span class="badge badge--yellow tabular-nums">🔥 x${humanStreak}</span>` : ''}
            </div>
            <span class="eyebrow" style="color:var(--accent-multi-text);">${escapeHtml(qCat)}</span>
            <span class="timer-badge" id="quiz-timer-val">${String(state.timeLeft).padStart(2, '0')}s</span>
          </div>

          <div class="xp-bar__track" style="height:10px;">
            <div id="quiz-bar-fill" style="height:100%;width:${barPct}%;background-color:var(--accent-multi);border-radius:999px;transition:width 300ms linear;"></div>
          </div>

          <div class="bento-card" id="quiz-question-card" style="padding:28px;position:relative;">
            <h1 class="section-h2" style="font-size:clamp(1.25rem,2.5vw,1.65rem);">${escapeHtml(qPrompt)}</h1>
          </div>

          <div style="display:flex;flex-direction:column;gap:10px;">
            ${qOpts.map((opt, idx) => {
              let cls = '';
              if (state.revealed) {
                if (idx === q.answer) cls = 'is-correct';
                else if (idx === state.selectedIdx) cls = 'is-wrong';
              }
              const botsHere = state.revealed
                ? state.botPicks.filter((b) => b.choice === idx).map((b) => getAvatarSvg(b.avatarId, 'avatar--sm')).join('')
                : '';

              return `
                <button type="button" class="answer-tile ${cls}" data-quiz-opt="${idx}" ${state.revealed ? 'disabled' : ''}>
                  <div style="display:flex;align-items:center;gap:12px;">
                    <span class="keycap-hint">${OPTION_LETTERS[idx]}</span>
                    <span>${escapeHtml(opt)}</span>
                  </div>
                  <div style="display:flex;gap:4px;">${botsHere}</div>
                </button>
              `;
            }).join('')}
          </div>
        </div>

        <aside class="arena-panel">
          ${renderLevelBar('quiz-battle', { activeLevel, compact: true })}

          <div style="display:flex;align-items:center;justify-content:space-between;">
            <p class="eyebrow">${isId ? 'Klasemen Langsung' : 'Live Scoreboard'}</p>
            <span class="badge badge--neutral">${isId ? 'Meja AI' : 'AI Table'}</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${sorted.map((p, idx) => `
              <div class="lobby-seat" style="${p.isHuman ? 'border-color:var(--brand-primary);background:var(--brand-primary-soft);' : ''}">
                <div class="lobby-seat__info">
                  <strong class="tabular-nums">#${idx + 1}</strong>
                  ${getAvatarSvg(p.avatarId, 'avatar--sm')}
                  <strong style="font-size:0.875rem;">${escapeHtml(p.name)}</strong>
                </div>
                <strong class="tabular-nums" style="font-size:0.9rem;">${formatNumber(p.score)}</strong>
              </div>
            `).join('')}
          </div>
          <button type="button" class="btn btn--secondary btn--sm btn--full" id="quiz-restart-btn">
            ${iconSvg('refresh', 14)}<span>${isId ? 'Ulangi Kuis' : 'Restart Quiz'}</span>
          </button>
        </aside>
      </div>
    `;

    bindLevelBar(container, 'quiz-battle', (picked) => {
      activeLevel = picked;
      initMatch();
    });

    container.querySelectorAll('[data-quiz-opt]').forEach((btn) => {
      btn.addEventListener('click', () => lockRound(Number(btn.getAttribute('data-quiz-opt'))));
    });
    container.querySelector('#quiz-restart-btn')?.addEventListener('click', initMatch);
  };

  initMatch();
  document.addEventListener('keydown', handleKeydown);

  return () => {
    clearTimers();
    document.removeEventListener('keydown', handleKeydown);
  };
}
