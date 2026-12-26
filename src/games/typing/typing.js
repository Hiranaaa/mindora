import { getAvatarSvg, getTrophyIllustrationSvg } from '../../components/game-art.js';
import { showToast } from '../../components/toast.js';
import { ensureGuestProfile, recordCompletedGame } from '../../services/guest.js';
import { escapeHtml, formatNumber, iconSvg } from '../../utils/helpers.js';
import { playTone } from '../../utils/sound.js';

const WORD_POOL = [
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

const SENTENCES = [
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

const LENGTHS = {
  short: { label: 'Short', words: 15, chars: 90 },
  medium: { label: 'Medium', words: 25, chars: 170 },
  long: { label: 'Long', words: 40, chars: 290 }
};

const RIVALS = [
  { name: 'Sora-309', avatarId: 'avatar-04', baseWpm: 38 },
  { name: 'Kai-714', avatarId: 'avatar-07', baseWpm: 52 }
];

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildText(style, lengthKey, previous = '') {
  const len = LENGTHS[lengthKey] || LENGTHS.short;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    let text = '';
    if (style === 'words') {
      text = shuffle(WORD_POOL).slice(0, len.words).join(' ');
    } else {
      for (const sentence of shuffle(SENTENCES)) {
        if (text.length >= len.chars) break;
        text += (text ? ' ' : '') + sentence;
      }
    }
    if (text !== previous) return text;
  }
  return previous;
}

const TYPING_PACE_MULT = { relaxed: 0.78, standard: 1, snappy: 1.25 };

export function mountTypingRace(container, { game, roomConfig = null, shellControl = null, onFinish } = {}) {
  const profile = ensureGuestProfile();
  const paceMult = TYPING_PACE_MULT[roomConfig?.aiPace] || 1;
  const lobbyBots = (roomConfig?.players || []).filter((p) => p.isBot);
  const rivalsSpec = RIVALS.map((r, idx) => ({
    name: lobbyBots[idx]?.username || r.name,
    avatarId: lobbyBots[idx]?.avatarId || r.avatarId,
    baseWpm: Math.round(r.baseWpm * paceMult)
  }));
  const settings = { style: 'sentences', length: 'short' };
  let state = null;
  let interval = null;

  shellControl?.hideTimer?.();

  const stopTimer = () => {
    if (interval) window.clearInterval(interval);
    interval = null;
  };

  const newRace = (text) => {
    stopTimer();
    shellControl?.markFinished?.(false);
    const raceText = text || buildText(settings.style, settings.length, state?.text || '');
    state = {
      text: raceText,
      typed: '',
      startedAt: null,
      done: false,
      rivals: rivalsSpec.map((r) => {
        const wpm = Math.max(20, Math.round(r.baseWpm + (Math.random() * 14 - 7)));
        return { ...r, wpm, finishAt: raceText.length / ((wpm * 5) / 60), pct: 0 };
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

  const settingsHtml = () => `
    <div class="tr-settings">
      <div class="tr-settings__group" role="group" aria-label="Text style">
        ${[['sentences', 'Sentences'], ['words', 'Random Words']].map(([id, label]) => `
          <button type="button" class="filter-pill ${settings.style === id ? 'is-active' : ''}" data-tr-style="${id}" aria-pressed="${settings.style === id}">${label}</button>
        `).join('')}
      </div>
      <div class="tr-settings__group" role="group" aria-label="Text length">
        ${Object.entries(LENGTHS).map(([id, l]) => `
          <button type="button" class="filter-pill ${settings.length === id ? 'is-active' : ''}" data-tr-length="${id}" aria-pressed="${settings.length === id}">${l.label}</button>
        `).join('')}
      </div>
      <button type="button" class="btn btn--secondary btn--sm" id="tr-new-text">${iconSvg('refresh', 14)}<span>New Text</span></button>
    </div>
  `;

  const bindSettings = () => {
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

    const t = elapsedSec();
    const correct = countCorrect(state.typed, state.text);
    const wpm = t > 0.8 ? Math.round(correct / 5 / (t / 60)) : 0;
    const acc = state.typed.length ? Math.round((correct / state.typed.length) * 100) : 100;

    const set = (id, val) => {
      const el = container.querySelector(id);
      if (el) el.textContent = val;
    };
    set('#tr-wpm', String(wpm));
    set('#tr-acc', `${acc}%`);
    set('#tr-time', `${t.toFixed(1)}s`);

    const myPct = Math.min(100, (state.typed.length / state.text.length) * 100);
    const me = container.querySelector('#tr-bar-me');
    if (me) me.style.width = `${myPct}%`;
    set('#tr-pct-me', `${Math.round(myPct)}%`);

    state.rivals.forEach((r, i) => {
      r.pct = state.startedAt ? Math.min(100, (t / r.finishAt) * 100) : 0;
      const bar = container.querySelector(`#tr-bar-${i}`);
      if (bar) bar.style.width = `${r.pct}%`;
      set(`#tr-pct-${i}`, `${Math.round(r.pct)}%`);
    });
  };

  const finishRace = () => {
    stopTimer();
    state.done = true;
    shellControl?.markFinished?.(true);
    const t = Math.max(1, elapsedSec());
    const correct = countCorrect(state.typed, state.text);
    const wpm = Math.round(correct / 5 / (t / 60));
    const accuracy = Math.round((correct / state.text.length) * 100);
    const rank = 1 + state.rivals.filter((r) => r.finishAt < t).length;
    const won = rank === 1;
    playTone(won ? 'win' : 'success');

    const summary = recordCompletedGame({
      gameId: game.id,
      gameTitle: game.title,
      category: game.category,
      mode: `${settings.style === 'words' ? 'Words' : 'Sentences'} · ${LENGTHS[settings.length].label}`,
      result: won ? 'win' : 'complete',
      score: wpm,
      accuracy,
      xpEarned: won ? game.xpBase : 40,
      durationSec: Math.round(t)
    });
    summary.newlyUnlocked.forEach((ach) => showToast({ message: `Achievement Unlocked: ${ach.title}`, type: 'info' }));
    if (typeof onFinish === 'function') onFinish();

    const best = summary.stats.perGameStats[game.id]?.bestScore || wpm;
    renderResult({ wpm, accuracy, time: t, rank, best, xp: won ? game.xpBase : 40 });
  };

  const renderResult = ({ wpm, accuracy, time, rank, best, xp }) => {
    const ordinal = ['1st', '2nd', '3rd'][rank - 1] || `${rank}th`;
    container.innerHTML = `
      <div class="tr-arena">
        ${settingsHtml()}
        <div class="bento-card tr-result">
          ${getTrophyIllustrationSvg()}
          <span class="badge ${rank === 1 ? 'badge--teal' : 'badge--neutral'}">${ordinal} place of 3 · +${xp} XP</span>
          <h1 class="section-h2 tabular-nums">${formatNumber(wpm)} WPM</h1>
          <div class="tr-result__stats">
            <div class="stat-card"><span class="stat-card__label">Accuracy</span><span class="stat-card__value">${accuracy}%</span></div>
            <div class="stat-card"><span class="stat-card__label">Time</span><span class="stat-card__value">${time.toFixed(1)}s</span></div>
            <div class="stat-card"><span class="stat-card__label">Personal Best</span><span class="stat-card__value">${formatNumber(best)}</span></div>
          </div>
          <div class="tr-result__actions">
            <button type="button" class="btn btn--primary btn--lg" id="tr-next">${iconSvg('refresh', 16)}<span>New Text</span></button>
            <button type="button" class="btn btn--secondary btn--lg" id="tr-retry">Retry Same Text</button>
            <a href="#/games" class="btn btn--ghost btn--lg">Back to Games</a>
          </div>
        </div>
      </div>
    `;
    bindSettings();
    const sameText = state.text;
    container.querySelector('#tr-next')?.addEventListener('click', () => newRace());
    container.querySelector('#tr-retry')?.addEventListener('click', () => newRace(sameText));
  };

  const lane = (name, avatarId, barId, pctId, isMe) => `
    <div class="tr-lane ${isMe ? 'is-me' : ''}">
      ${getAvatarSvg(avatarId, 'avatar--sm')}
      <span class="tr-lane__name">${escapeHtml(name)}${isMe ? ' (You)' : ''}</span>
      <div class="xp-bar__track tr-lane__track"><div id="${barId}" class="xp-bar__fill ${isMe ? 'xp-bar__fill--teal' : ''}" style="width:0%;"></div></div>
      <span id="${pctId}" class="tr-lane__pct tabular-nums">0%</span>
    </div>
  `;

  const renderRace = () => {
    container.innerHTML = `
      <div class="tr-arena">
        ${settingsHtml()}

        <div class="tr-stats">
          <div class="stat-card"><span class="stat-card__label">WPM</span><span class="stat-card__value" id="tr-wpm">0</span></div>
          <div class="stat-card"><span class="stat-card__label">Accuracy</span><span class="stat-card__value" id="tr-acc">100%</span></div>
          <div class="stat-card"><span class="stat-card__label">Time</span><span class="stat-card__value" id="tr-time">0.0s</span></div>
        </div>

        <div class="bento-card tr-lanes">
          ${lane(profile.username, profile.avatarId, 'tr-bar-me', 'tr-pct-me', true)}
          ${state.rivals.map((r, i) => lane(r.name, r.avatarId, `tr-bar-${i}`, `tr-pct-${i}`, false)).join('')}
        </div>

        <label class="tr-passage-wrap" for="tr-input">
          <div id="tr-passage" class="tr-passage" aria-label="Text to type">${passageHtml()}</div>
        </label>

        <div class="field-group">
          <label for="tr-input" class="sr-only">Type the passage here</label>
          <input id="tr-input" type="text" class="input-control tr-input" placeholder="Click here and start typing — the race begins with your first key" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" />
          <p class="tr-hint">Wrong letters turn red but you can keep going or use Backspace to fix them. Finish the whole text to end the race.</p>
        </div>
      </div>
    `;
    bindSettings();

    const input = container.querySelector('#tr-input');
    input?.focus();
    input?.addEventListener('input', (e) => {
      if (state.done) return;
      if (!state.startedAt) {
        state.startedAt = Date.now();
        interval = window.setInterval(refreshLive, 120);
      }
      state.typed = e.target.value.slice(0, state.text.length);
      if (e.target.value.length > state.text.length) e.target.value = state.typed;
      refreshLive();
      if (state.typed.length >= state.text.length) finishRace();
    });
    input?.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        newRace(state.text);
      }
    });
  };

  newRace();
  return stopTimer;
}
