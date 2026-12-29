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
import { getSettings, saveSettings } from '../../services/storage.js';
import { launchConfetti } from '../../utils/fx.js';
import { escapeHtml, formatNumber, iconSvg } from '../../utils/helpers.js';
import { playTone, setSoundProfile, setTypingSwitchStyle, TYPING_SWITCH_STYLES, unlockAudio } from '../../utils/sound.js';

const WORD_POOL_EN = [
  'logic', 'board', 'puzzle', 'sprint', 'focus', 'matrix', 'rhythm', 'signal', 'pattern', 'strategy',
  'castle', 'bishop', 'knight', 'rocket', 'planet', 'anchor', 'bridge', 'candle', 'dragon', 'forest',
  'garden', 'harbor', 'island', 'jungle', 'kernel', 'ladder', 'magnet', 'nebula', 'oyster', 'pencil',
  'quartz', 'river', 'saddle', 'timber', 'union', 'velvet', 'window', 'yellow', 'zenith', 'amber',
  'basket', 'cobalt', 'dynamo', 'ember', 'falcon', 'glacier', 'horizon', 'ivory', 'jigsaw', 'koala',
  'lantern', 'meadow', 'nimble', 'orchid', 'pioneer', 'quiver', 'ripple', 'summit', 'tundra', 'umbrella',
  'voyage', 'whisper', 'xylophone', 'yonder', 'zephyr', 'badge', 'clever', 'drift', 'engine', 'frost',
  'gadget', 'harvest', 'insight', 'jolly', 'keen', 'launch', 'marble', 'noble', 'ocean', 'prism',
  'quick', 'radar', 'sunset', 'thunder', 'unique', 'vivid', 'wander', 'xenon', 'yearn', 'zesty',
  'agile', 'brave', 'crisp', 'daring', 'eager', 'fluent', 'gentle', 'honest', 'ideal', 'joyful',
  'steady', 'swift', 'tactic', 'tempo', 'token', 'trophy', 'victory', 'wizard', 'combo', 'streak'
];

const WORD_POOL_ID = [
  'logika', 'papan', 'teka', 'cepat', 'fokus', 'pola', 'irama', 'sinyal', 'strategi', 'catur',
  'benteng', 'kuda', 'gajah', 'roket', 'planet', 'jangkar', 'jembatan', 'lilin', 'naga', 'hutan',
  'taman', 'pelabuhan', 'pulau', 'rimba', 'tangga', 'magnet', 'bintang', 'pensil', 'sungai', 'kayu',
  'jendela', 'kuning', 'puncak', 'keranjang', 'cahaya', 'elang', 'cakrawala', 'gading', 'lentera', 'padang',
  'lincah', 'anggrek', 'perintis', 'riak', 'payung', 'pelayaran', 'bisikan', 'angin', 'lencana', 'cerdas',
  'mesin', 'embun', 'panen', 'wawasan', 'ceria', 'tajam', 'luncur', 'kelereng', 'mulia', 'samudra',
  'prisma', 'kilat', 'radar', 'senja', 'guntur', 'unik', 'cerah', 'jelajah', 'tangkas', 'berani',
  'tegas', 'lancar', 'lembut', 'jujur', 'ideal', 'gembira', 'mantap', 'gesit', 'taktik', 'tempo',
  'bidak', 'piala', 'juara', 'kombo', 'beruntun', 'kartu', 'angka', 'warna', 'waktu', 'menang'
];

const SENTENCES_EN = [
  'Tactile board design rewards clarity, clean grid proportion, and decisive timing under pressure.',
  'Sharp logic puzzles train focused attention one deliberate deduction at a time.',
  'Great multiplayer tables thrive on clear rules, balanced teams, and respectful quick matches.',
  'A calm mind notices the pattern long before a hurried mind finishes the first guess.',
  'Every chess master once lost hundreds of games before learning how to see three moves ahead.',
  'Speed comes from rhythm, and rhythm comes from relaxed hands and steady breathing.',
  'The best players review every mistake, because mistakes are just lessons wearing a disguise.',
  'Sudoku teaches patience: place only what the grid proves and let the rest wait its turn.',
  'Small daily practice beats rare marathon sessions when you want your skills to last.',
  'Keep your eyes on the next word, not the last mistake, and the finish line arrives sooner.',
  'A good teammate reads the table, trusts the plan, and plays the card that helps everyone.',
  'Reaction time improves when you stay relaxed, because tense muscles hesitate before they move.',
  'Numbers hide their secrets in sequences, and curiosity is the only key that opens them.',
  'Quiet confidence at the keyboard looks like even keystrokes, clean corrections, and no panic.',
  'When the clock is loud, slow your hands by a hair and your accuracy will pay for the speed.',
  'Games sharpen memory, planning, and focus, but only if you keep challenging yourself.',
  'Build a streak one day at a time, and soon the habit will carry you on its own.',
  'Strong openings matter, yet the winner is usually whoever makes the fewest careless moves.',
  'Typing fast is nice, typing accurately is better, and typing both is the real goal.',
  'The dice decide where you start, but your decisions decide where you finish.'
];

const SENTENCES_ID = [
  'Desain papan yang rapi membantu fokus, ketepatan langkah, dan keputusan cepat di bawah tekanan.',
  'Teka-teki logika melatih perhatian penuh satu deduksi tenang demi satu deduksi tepat.',
  'Meja permainan yang seru selalu bertumpu pada aturan jelas, tim seimbang, dan sportivitas.',
  'Pikiran yang tenang melihat pola jauh lebih cepat dibanding pikiran yang tergesa-gesa.',
  'Setiap grandmaster catur pernah kalah ratusan kali sebelum mahir membaca tiga langkah ke depan.',
  'Kecepatan mengetik lahir dari irama, dan irama lahir dari jari yang rileks serta napas teratur.',
  'Pemain terbaik selalu belajar dari kesalahan karena setiap kekeliruan menyimpan petunjuk berharga.',
  'Sudoku melatih kesabaran: isi angka yang pasti terbukti dan biarkan kotak lain menunggu gilirannya.',
  'Latihan singkat setiap hari jauh lebih efektif daripada sesi maraton yang jarang dilakukan.',
  'Arahkan matamu ke kata berikutnya, bukan kesalahan sebelumnya, maka garis finis terasa lebih dekat.',
  'Rekan tim yang hebat membaca situasi meja dan memainkan kartu yang membantu semua orang.',
  'Waktu reaksi membaik saat bahu tetap santai karena otot yang tegang cenderung ragu bergerak.',
  'Angka menyembunyikan rahasianya dalam barisan, dan rasa ingin tahu adalah kunci pembukanya.',
  'Percaya diri di depan keyboard terlihat dari ketukan ritmis, koreksi bersih, dan tanpa panik.',
  'Saat waktu hampir habis, perlambat sedikit jarimu agar akurasi tetap menjaga kecepatanmu.',
  'Permainan asah otak mempertajam memori, rencana, dan konsentrasi saat level makin menantang.',
  'Bangun rekor harian sedikit demi sedikit sampai kebiasaan baik berjalan otomatis dengan sendirinya.',
  'Langkah pembuka memang penting, tetapi pemenang biasanya adalah yang paling sedikit ceroboh.',
  'Mengetik cepat itu keren, mengetik akurat lebih hebat, dan menggabungkan keduanya adalah tujuan utama.',
  'Dadu memang menentukan langkah awalmu, tetapi keputusanmu yang menentukan siapa pemenangnya.'
];

const LENGTHS = {
  short: { labelEn: 'Short', labelId: 'Pendek', words: 15, chars: 90 },
  medium: { labelEn: 'Medium', labelId: 'Sedang', words: 25, chars: 170 },
  long: { labelEn: 'Long', labelId: 'Panjang', words: 40, chars: 290 }
};

const RIVALS = [
  { name: 'Sora-309', avatarId: 'avatar-04', wpmOffset: -4 },
  { name: 'Kai-714', avatarId: 'avatar-07', wpmOffset: 6 }
];

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildText(style, lengthKey, lang = 'en', previous = '', level = 1) {
  const len = LENGTHS[lengthKey] || LENGTHS.short;
  const baseWords = lang === 'id' ? WORD_POOL_ID : WORD_POOL_EN;
  const baseSentences = lang === 'id' ? SENTENCES_ID : SENTENCES_EN;
  const wordPool = level >= 6
    ? [...baseWords.filter((w) => w.length >= 6), ...baseWords]
    : baseWords;
  const sentencePool = level >= 5
    ? [...baseSentences.filter((s) => s.length >= 82), ...baseSentences]
    : baseSentences;

  for (let attempt = 0; attempt < 6; attempt += 1) {
    let text = '';
    if (style === 'words') {
      text = shuffle(wordPool).slice(0, len.words).join(' ');
    } else {
      for (const sentence of shuffle(sentencePool)) {
        if (text.length >= len.chars) break;
        text += (text ? ' ' : '') + sentence;
      }
    }
    if (text !== previous) return text;
  }
  return previous;
}

const TYPING_PACE_MULT = { relaxed: 0.82, standard: 1, snappy: 1.22 };

export function mountTypingRace(container, { game, roomConfig = null, shellControl = null, onFinish } = {}) {
  const profile = ensureGuestProfile();
  const paceMult = TYPING_PACE_MULT[roomConfig?.aiPace] || 1;
  const lobbyBots = (roomConfig?.players || []).filter((p) => p.isBot);

  let activeLevel = getGameLevelState(game.id).currentLevel;
  const settings = { style: 'sentences', length: 'short' };
  let switchStyle = TYPING_SWITCH_STYLES.includes(getSettings().typingSwitchStyle)
    ? getSettings().typingSwitchStyle
    : 'mechanical';
  setSoundProfile(game?.id || 'typing-race');
  setTypingSwitchStyle(switchStyle);
  let state = null;
  let interval = null;

  shellControl?.hideTimer?.();

  const stopTimer = () => {
    if (interval) window.clearInterval(interval);
    interval = null;
  };

  const levelBaseWpm = (level) => Math.round((22 + (level - 1) * 5.8) * paceMult);

  const newRace = (text) => {
    stopTimer();
    shellControl?.markFinished?.(false);
    const lang = getLanguage();
    const raceText = text || buildText(settings.style, settings.length, lang, state?.text || '', activeLevel);
    const baseWpm = levelBaseWpm(activeLevel);

    state = {
      lang,
      text: raceText,
      typed: '',
      startedAt: null,
      done: false,
      lastAdvance: null,
      rivals: RIVALS.map((r, idx) => {
        const name = lobbyBots[idx]?.username || r.name;
        const avatarId = lobbyBots[idx]?.avatarId || r.avatarId;
        const wpm = Math.max(18, Math.round(baseWpm + r.wpmOffset + (Math.random() * 8 - 4)));
        return { name, avatarId, wpm, finishAt: raceText.length / ((wpm * 5) / 60), pct: 0 };
      })
    };
    renderRace();
  };

  const countCorrect = (typed, text) => {
    let ok = 0;
    for (let i = 0; i < typed.length; i += 1) {
      if (typed[i] === text[i]) ok += 1;
    }
    return ok;
  };

  const elapsedSec = () => (state.startedAt ? (Date.now() - state.startedAt) / 1000 : 0);

  const switchStyleLabel = (style, isId) => {
    if (style === 'creamy') return 'Creamy';
    if (style === 'typewriter') return isId ? 'Mesin Tik' : 'Typewriter';
    return isId ? 'Mekanikal' : 'Mechanical';
  };

  const settingsHtml = () => {
    const isId = getLanguage() === 'id';
    const soundOn = getSettings().soundEnabled;
    return `
      <div style="display:flex;flex-direction:column;gap:10px;">
        ${renderLevelBar(game.id, { activeLevel, compact: true })}
        <div class="tr-settings">
          <div class="tr-settings__group" role="group" aria-label="${isId ? 'Gaya teks' : 'Text style'}">
            ${[['sentences', isId ? 'Kalimat' : 'Sentences'], ['words', isId ? 'Kata Acak' : 'Random Words']].map(([id, label]) => `
              <button type="button" class="filter-pill ${settings.style === id ? 'is-active' : ''}" data-tr-style="${id}" aria-pressed="${settings.style === id}">${label}</button>
            `).join('')}
          </div>
          <div class="tr-settings__group" role="group" aria-label="${isId ? 'Panjang teks' : 'Text length'}">
            ${Object.entries(LENGTHS).map(([id, l]) => `
              <button type="button" class="filter-pill ${settings.length === id ? 'is-active' : ''}" data-tr-length="${id}" aria-pressed="${settings.length === id}">${isId ? l.labelId : l.labelEn}</button>
            `).join('')}
          </div>
          <div style="display:flex;gap:8px;margin-left:auto;flex-wrap:wrap;">
            <button type="button" class="btn btn--sm ${soundOn ? 'btn--primary' : 'btn--secondary'}" id="tr-sfx-toggle" aria-pressed="${soundOn ? 'true' : 'false'}">
              <span>⌨ ${isId ? 'SFX Keyboard' : 'Key SFX'}: ${soundOn ? 'ON' : 'OFF'}</span>
            </button>
            <button type="button" class="btn btn--sm btn--secondary" id="tr-key-style" title="${isId ? 'Ganti jenis suara switch keyboard' : 'Cycle keyboard switch sound style'}">
              <span>🎛 ${escapeHtml(switchStyleLabel(switchStyle, isId))}</span>
            </button>
            <button type="button" class="btn btn--secondary btn--sm" id="tr-new-text">${iconSvg('refresh', 14)}<span>${isId ? 'Teks Baru' : 'New Text'}</span></button>
          </div>
        </div>
      </div>
    `;
  };

  const bindSettings = () => {
    bindLevelBar(container, game.id, (picked) => {
      activeLevel = picked;
      newRace();
    });
    container.querySelectorAll('[data-tr-style]').forEach((btn) => {
      btn.addEventListener('click', () => {
        settings.style = btn.getAttribute('data-tr-style');
        newRace();
      });
    });
    container.querySelectorAll('[data-tr-length]').forEach((btn) => {
      btn.addEventListener('click', () => {
        settings.length = btn.getAttribute('data-tr-length');
        newRace();
      });
    });
    container.querySelector('#tr-sfx-toggle')?.addEventListener('click', () => {
      const next = !getSettings().soundEnabled;
      saveSettings({ soundEnabled: next });
      if (next) {
        unlockAudio();
        playTone('key', 'typing-race');
      }
      const btn = container.querySelector('#tr-sfx-toggle');
      const isId = getLanguage() === 'id';
      if (btn) {
        btn.className = `btn btn--sm ${next ? 'btn--primary' : 'btn--secondary'}`;
        btn.setAttribute('aria-pressed', next ? 'true' : 'false');
        btn.innerHTML = `<span>⌨ ${isId ? 'SFX Keyboard' : 'Key SFX'}: ${next ? 'ON' : 'OFF'}</span>`;
      }
    });
    container.querySelector('#tr-key-style')?.addEventListener('click', () => {
      const idx = TYPING_SWITCH_STYLES.indexOf(switchStyle);
      switchStyle = TYPING_SWITCH_STYLES[(idx + 1) % TYPING_SWITCH_STYLES.length];
      setTypingSwitchStyle(switchStyle);
      saveSettings({ typingSwitchStyle: switchStyle, soundEnabled: true });
      unlockAudio();
      playTone('key', 'typing-race');
      const isId = getLanguage() === 'id';
      const styleBtn = container.querySelector('#tr-key-style');
      if (styleBtn) styleBtn.innerHTML = `<span>🎛 ${escapeHtml(switchStyleLabel(switchStyle, isId))}</span>`;
      const sfxBtn = container.querySelector('#tr-sfx-toggle');
      if (sfxBtn) {
        sfxBtn.className = 'btn btn--sm btn--primary';
        sfxBtn.setAttribute('aria-pressed', 'true');
        sfxBtn.innerHTML = `<span>⌨ ${isId ? 'SFX Keyboard' : 'Key SFX'}: ON</span>`;
      }
    });
    container.querySelector('#tr-new-text')?.addEventListener('click', () => newRace());
  };

  const passageHtml = () => {
    const { text, typed } = state;
    const parts = text.split(/(\s+)/);
    let idx = 0;
    return parts.map((part) => {
      const chars = [...part].map((ch) => {
        const i = idx;
        idx += 1;
        let cls = 'tr-ch';
        if (i < typed.length) cls += typed[i] === ch ? ' tr-ch--ok' : ' tr-ch--bad';
        else if (i === typed.length) cls += ' tr-ch--cur';
        return `<span class="${cls}">${escapeHtml(ch)}</span>`;
      }).join('');
      return /^\s+$/.test(part) ? chars : `<span class="tr-word">${chars}</span>`;
    }).join('');
  };

  const refreshLive = () => {
    const passage = container.querySelector('#tr-passage');
    if (passage) passage.innerHTML = passageHtml();

    const tSec = elapsedSec();
    const correct = countCorrect(state.typed, state.text);
    const wpm = tSec > 0.8 ? Math.round(correct / 5 / (tSec / 60)) : 0;
    const acc = state.typed.length ? Math.round((correct / state.typed.length) * 100) : 100;

    const set = (id, val) => {
      const el = container.querySelector(id);
      if (el) el.textContent = val;
    };
    set('#tr-wpm', String(wpm));
    set('#tr-acc', `${acc}%`);
    set('#tr-time', `${tSec.toFixed(1)}s`);

    const myPct = Math.min(100, (state.typed.length / state.text.length) * 100);
    const me = container.querySelector('#tr-bar-me');
    if (me) me.style.width = `${myPct}%`;
    set('#tr-pct-me', `${Math.round(myPct)}%`);

    state.rivals.forEach((r, i) => {
      r.pct = state.startedAt ? Math.min(100, (tSec / r.finishAt) * 100) : 0;
      const bar = container.querySelector(`#tr-bar-${i}`);
      if (bar) bar.style.width = `${r.pct}%`;
      set(`#tr-pct-${i}`, `${Math.round(r.pct)}%`);
    });
  };

  const finishRace = () => {
    stopTimer();
    state.done = true;
    shellControl?.markFinished?.(true);
    const tSec = Math.max(1, elapsedSec());
    const correct = countCorrect(state.typed, state.text);
    const wpm = Math.round(correct / 5 / (tSec / 60));
    const accuracy = Math.round((correct / state.text.length) * 100);
    const rank = 1 + state.rivals.filter((r) => r.finishAt < tSec).length;
    const won = rank === 1;
    const spec = getLevelSpec(activeLevel);
    playTone(won ? 'win' : 'success', 'typing-race');

    if (won) {
      state.lastAdvance = advanceGameLevelOnWin(game.id, activeLevel);
      if (state.lastAdvance.newlyUnlocked) {
        showToast({ message: t('level.unlockedToast', { level: state.lastAdvance.unlockedLevel }), type: 'success' });
      }
    }

    const xpEarned = won ? Math.round(game.xpBase * spec.xpMult) : 40;
    const summary = recordCompletedGame({
      gameId: game.id,
      gameTitle: game.title,
      category: game.category,
      mode: `${settings.style === 'words' ? 'Words' : 'Sentences'} · Lv.${activeLevel}`,
      result: won ? 'win' : 'complete',
      score: wpm,
      accuracy,
      xpEarned,
      durationSec: Math.round(tSec)
    });
    summary.newlyUnlocked.forEach((ach) => showToast({ message: `Achievement Unlocked: ${ach.title}`, type: 'info' }));
    if (typeof onFinish === 'function') onFinish();

    const best = summary.stats.perGameStats[game.id]?.bestScore || wpm;
    renderResult({ wpm, accuracy, time: tSec, rank, best, xp: xpEarned });
  };

  const renderResult = ({ wpm, accuracy, time, rank, best, xp }) => {
    const isId = getLanguage() === 'id';
    const ordinal = isId
      ? `Peringkat #${rank} dari 3`
      : `${['1st', '2nd', '3rd'][rank - 1] || `${rank}th`} place of 3`;
    const nextLv = rank === 1 ? state.lastAdvance?.nextLevel : null;

    container.innerHTML = `
      <div class="tr-arena">
        ${settingsHtml()}
        <div class="bento-card tr-result animate-pop">
          ${getTrophyIllustrationSvg()}
          <span class="badge ${rank === 1 ? 'badge--teal' : 'badge--neutral'}">${ordinal} · +${xp} XP · Lv.${activeLevel}</span>
          <h1 class="section-h2 tabular-nums">${formatNumber(wpm)} WPM</h1>
          <div class="tr-result__stats">
            <div class="stat-card"><span class="stat-card__label">${isId ? 'Akurasi' : 'Accuracy'}</span><span class="stat-card__value">${accuracy}%</span></div>
            <div class="stat-card"><span class="stat-card__label">${isId ? 'Waktu' : 'Time'}</span><span class="stat-card__value">${time.toFixed(1)}s</span></div>
            <div class="stat-card"><span class="stat-card__label">${isId ? 'Rekor Terbaik' : 'Personal Best'}</span><span class="stat-card__value">${formatNumber(best)}</span></div>
          </div>
          <div class="tr-result__actions">
            ${nextLv ? renderNextLevelButton(nextLv, 'tr-next-level') : ''}
            <button type="button" class="btn btn--primary btn--lg" id="tr-next">${iconSvg('refresh', 16)}<span>${isId ? 'Teks Baru' : 'New Text'}</span></button>
            <button type="button" class="btn btn--secondary btn--lg" id="tr-retry">${isId ? 'Ulangi Teks Sama' : 'Retry Same Text'}</button>
            <a href="#/games" class="btn btn--ghost btn--lg">${escapeHtml(t('play.backToGames'))}</a>
          </div>
        </div>
      </div>
    `;
    bindSettings();
    const sameText = state.text;
    container.querySelector('#tr-next-level')?.addEventListener('click', () => {
      if (nextLv) {
        setGameLevel(game.id, nextLv);
        activeLevel = nextLv;
        newRace();
      }
    });
    container.querySelector('#tr-next')?.addEventListener('click', () => newRace());
    container.querySelector('#tr-retry')?.addEventListener('click', () => newRace(sameText));
    if (rank === 1) launchConfetti(container.querySelector('.tr-result'));
  };

  const lane = (name, avatarId, barId, pctId, isMe, rivalWpm = null) => {
    const isId = getLanguage() === 'id';
    const subLabel = isMe
      ? ` (${isId ? 'Kamu' : 'You'})`
      : rivalWpm
        ? ` · ${rivalWpm} WPM`
        : '';
    return `
      <div class="tr-lane ${isMe ? 'is-me' : ''}">
        ${getAvatarSvg(avatarId, 'avatar--sm')}
        <span class="tr-lane__name">${escapeHtml(name)}${subLabel}</span>
        <div class="xp-bar__track tr-lane__track"><div id="${barId}" class="xp-bar__fill ${isMe ? 'xp-bar__fill--teal' : ''}" style="width:0%;"></div></div>
        <span id="${pctId}" class="tr-lane__pct tabular-nums">0%</span>
      </div>
    `;
  };

  const renderRace = () => {
    const isId = getLanguage() === 'id';
    container.innerHTML = `
      <div class="tr-arena">
        ${settingsHtml()}

        <div class="tr-stats">
          <div class="stat-card"><span class="stat-card__label">WPM</span><span class="stat-card__value" id="tr-wpm">0</span></div>
          <div class="stat-card"><span class="stat-card__label">${isId ? 'Akurasi' : 'Accuracy'}</span><span class="stat-card__value" id="tr-acc">100%</span></div>
          <div class="stat-card"><span class="stat-card__label">${isId ? 'Waktu' : 'Time'}</span><span class="stat-card__value" id="tr-time">0.0s</span></div>
        </div>

        <div class="bento-card tr-lanes">
          ${lane(profile.username, profile.avatarId, 'tr-bar-me', 'tr-pct-me', true)}
          ${state.rivals.map((r, i) => lane(r.name, r.avatarId, `tr-bar-${i}`, `tr-pct-${i}`, false, r.wpm)).join('')}
        </div>

        <label class="tr-passage-wrap" for="tr-input">
          <div id="tr-passage" class="tr-passage" aria-label="${isId ? 'Teks untuk diketik' : 'Text to type'}">${passageHtml()}</div>
        </label>

        <div class="field-group">
          <label for="tr-input" class="sr-only">${isId ? 'Ketik teks di sini' : 'Type the passage here'}</label>
          <input id="tr-input" type="text" class="input-control tr-input" placeholder="${isId ? 'Klik di sini dan mulai mengetik — balapan dimulai saat tombol pertama ditekan' : 'Click here and start typing — the race begins with your first key'}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" />
          <p class="tr-hint">${isId ? 'Huruf salah menjadi merah — bisa lanjut atau tekan Backspace untuk memperbaiki. Selesaikan seluruh teks untuk menang.' : 'Wrong letters turn red — keep going or use Backspace to fix them. Finish the whole text to end the race.'}</p>
        </div>
      </div>
    `;
    bindSettings();

    const input = container.querySelector('#tr-input');
    const passageWrap = container.querySelector('.tr-passage-wrap');
    let pendingKey = null;
    let pendingKeyTimer = null;

    const armPendingKey = (kind, ch = null) => {
      pendingKey = { kind, ch };
      if (pendingKeyTimer) window.clearTimeout(pendingKeyTimer);
      pendingKeyTimer = window.setTimeout(() => {
        pendingKey = null;
        pendingKeyTimer = null;
      }, 120);
    };

    const triggerKeySfx = (toneType) => {
      playTone(toneType, 'typing-race');
    };

    input?.focus();
    ['pointerdown', 'touchstart', 'touchend', 'focus'].forEach((evt) => {
      input?.addEventListener(evt, () => unlockAudio(), { passive: true });
      passageWrap?.addEventListener(evt, () => unlockAudio(), { passive: true });
    });

    input?.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        newRace(state.text);
        return;
      }
      if (state.done || e.ctrlKey || e.metaKey || e.altKey) return;
      unlockAudio();
      if (e.key === 'Backspace' || e.key === 'Delete') {
        if (!state.typed.length && !input.value.length) return;
        armPendingKey('del');
        triggerKeySfx('keyBackspace');
        return;
      }
      if (e.repeat) return;
      if (e.key && e.key !== 'Unidentified' && e.key.length === 1) {
        const expected = state.text[state.typed.length];
        armPendingKey('char', e.key);
        if (e.key !== expected) triggerKeySfx('keyError');
        else if (e.key === ' ') triggerKeySfx('keySpace');
        else triggerKeySfx('key');
      }
    });

    input?.addEventListener('beforeinput', (e) => {
      if (state.done || pendingKey) return;
      unlockAudio();
      if (e.inputType === 'deleteContentBackward' || e.inputType === 'deleteWordBackward') {
        armPendingKey('del');
        triggerKeySfx('keyBackspace');
        return;
      }
      if (e.data && e.data.length === 1) {
        const expected = state.text[state.typed.length];
        armPendingKey('char', e.data);
        if (e.data !== expected) triggerKeySfx('keyError');
        else if (e.data === ' ') triggerKeySfx('keySpace');
        else triggerKeySfx('key');
      }
    });

    input?.addEventListener('input', (e) => {
      if (state.done) return;
      const alreadyPlayed = Boolean(pendingKey);
      pendingKey = null;
      if (pendingKeyTimer) {
        window.clearTimeout(pendingKeyTimer);
        pendingKeyTimer = null;
      }
      const prevLen = state.typed.length;
      if (!state.startedAt) {
        state.startedAt = Date.now();
        interval = window.setInterval(refreshLive, 120);
      }
      state.typed = e.target.value.slice(0, state.text.length);
      if (e.target.value.length > state.text.length) e.target.value = state.typed;

      if (!alreadyPlayed) {
        if (state.typed.length > prevLen) {
          const lastIdx = state.typed.length - 1;
          const ch = state.typed[lastIdx];
          const expected = state.text[lastIdx];
          if (ch !== expected) triggerKeySfx('keyError');
          else if (ch === ' ') triggerKeySfx('keySpace');
          else triggerKeySfx('key');
        } else if (state.typed.length < prevLen) {
          triggerKeySfx('keyBackspace');
        }
      }

      refreshLive();
      if (state.typed.length >= state.text.length) finishRace();
    });
  };

  newRace();
  return stopTimer;
}
