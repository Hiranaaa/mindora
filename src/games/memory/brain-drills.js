import { getTrophyIllustrationSvg } from '../../components/game-art.js';
import { showToast } from '../../components/toast.js';
import { recordCompletedGame } from '../../services/guest.js';
import { escapeHtml, formatNumber, iconSvg } from '../../utils/helpers.js';
import { playTone } from '../../utils/sound.js';

function mistakeBadgeHtml(mistakes, maxMistakes = 3, label = 'Mistakes') {
  const cls = mistakes >= maxMistakes - 1 ? 'badge--danger' : 'badge--neutral';
  return `<span class="badge ${cls} tabular-nums" id="drill-mistakes-badge">${escapeHtml(label)}: ${mistakes}/${maxMistakes}</span>`;
}

function renderOutcomeCard(container, {
  game,
  won = true,
  badgeText = '',
  title,
  metricLabel,
  onReplay,
  backHref = '#/brain-training'
}) {
  container.innerHTML = `
    <div class="bento-card" style="max-width:540px;margin-inline:auto;text-align:center;display:flex;flex-direction:column;align-items:center;gap:16px;">
      ${won ? getTrophyIllustrationSvg() : ''}
      <span class="badge ${won ? 'badge--purple' : 'badge--danger'}">${escapeHtml(badgeText || (won ? game.title : 'OUT OF CHANCES'))}</span>
      <h1 class="section-h2">${escapeHtml(title)}</h1>
      <p class="tabular-nums" style="font-size:1.05rem;font-weight:700;color:${won ? 'var(--brand-navy)' : 'var(--ink-secondary)'};">${escapeHtml(metricLabel)}</p>
      <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;">
        <button type="button" class="btn btn--primary" id="drill-replay">${iconSvg('refresh', 16)}<span>${won ? 'Play Again' : 'Try Again'}</span></button>
        <a href="${escapeHtml(backHref)}" class="btn btn--secondary">Back to Hub</a>
      </div>
    </div>
  `;
  container.querySelector('#drill-replay')?.addEventListener('click', onReplay);
}

/* 1. REACTION TEST */
export function mountReactionTest(container, { game, onFinish } = {}) {
  const MAX_FALSE_STARTS = 3;
  let phase = 'idle'; // idle | waiting | ready | early | done | lost
  let trials = [];
  let falseStarts = 0;
  let goTimestamp = 0;
  let waitTimeout = null;

  const clearWait = () => {
    if (waitTimeout) window.clearTimeout(waitTimeout);
    waitTimeout = null;
  };

  const startRound = () => {
    clearWait();
    phase = 'waiting';
    render();
    const delay = 1300 + Math.floor(Math.random() * 2000);
    waitTimeout = window.setTimeout(() => {
      phase = 'ready';
      goTimestamp = performance.now();
      playTone('success');
      render();
    }, delay);
  };

  const restart = () => {
    clearWait();
    trials = [];
    falseStarts = 0;
    phase = 'idle';
    render();
  };

  const render = () => {
    if (phase === 'done') {
      const avg = Math.round(trials.reduce((a, b) => a + b, 0) / trials.length);
      renderOutcomeCard(container, {
        game,
        won: true,
        badgeText: game.title,
        title: `Average Reflex: ${avg} ms`,
        metricLabel: `Trials: ${trials.map((t) => `${t}ms`).join(' • ')}`,
        onReplay: restart
      });
      return;
    }

    if (phase === 'lost') {
      renderOutcomeCard(container, {
        game,
        won: false,
        badgeText: 'TOO MANY FALSE STARTS',
        title: 'Out of Chances',
        metricLabel: `Reached ${MAX_FALSE_STARTS}/${MAX_FALSE_STARTS} false starts. Wait for Teal before tapping.`,
        onReplay: restart
      });
      return;
    }

    const chancesLeft = MAX_FALSE_STARTS - falseStarts;
    const panelBg = phase === 'ready'
      ? 'var(--accent-teal)'
      : phase === 'waiting'
        ? 'var(--brand-navy)'
        : phase === 'early'
          ? 'var(--status-danger)'
          : 'var(--bg-surface)';
    const panelColor = phase === 'idle' ? 'var(--ink-primary)' : '#FFFFFF';
    const prompt = phase === 'idle'
      ? 'Click anywhere here to begin 5 reflex trials'
      : phase === 'waiting'
        ? 'Hold steady... Wait for Teal!'
        : phase === 'ready'
          ? 'TAP NOW!'
          : `Too early! ${chancesLeft} chance${chancesLeft === 1 ? '' : 's'} left — click to retry trial`;

    container.innerHTML = `
      <div class="math-arena">
        <div class="arena-hud-bar">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="badge badge--teal tabular-nums">Trial ${Math.min(5, trials.length + 1)} / 5</span>
            ${mistakeBadgeHtml(falseStarts, MAX_FALSE_STARTS, 'False Starts')}
          </div>
          <span class="tabular-nums" style="font-size:0.875rem;color:var(--ink-secondary);">
            Last: ${trials.length ? `${trials[trials.length - 1]} ms` : '—'}
          </span>
        </div>

        <button
          type="button"
          id="reflex-pad"
          class="reflex-pad"
          style="border-radius:var(--radius-xl);border:2px solid var(--ink-primary);background-color:${panelBg};color:${panelColor};font-family:var(--font-display);font-size:clamp(1.35rem,3vw,2rem);font-weight:800;padding:24px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;"
        >
          <span>${prompt}</span>
        </button>
      </div>
    `;

    container.querySelector('#reflex-pad')?.addEventListener('click', () => {
      if (phase === 'idle' || phase === 'early') {
        startRound();
      } else if (phase === 'waiting') {
        clearWait();
        falseStarts += 1;
        playTone('error');
        if (falseStarts >= MAX_FALSE_STARTS) {
          phase = 'lost';
          const summary = recordCompletedGame({
            gameId: game.id,
            gameTitle: game.title,
            category: game.category,
            mode: '5 Trials',
            result: 'loss',
            score: 0,
            xpEarned: 15,
            durationSec: 12
          });
          summary.newlyUnlocked.forEach((a) => showToast({ message: `Achievement Unlocked: ${a.title}`, type: 'info' }));
          if (typeof onFinish === 'function') onFinish();
        } else {
          phase = 'early';
        }
        render();
      } else if (phase === 'ready') {
        const ms = Math.max(85, Math.round(performance.now() - goTimestamp));
        trials.push(ms);
        playTone('tap');
        if (trials.length >= 5) {
          phase = 'done';
          const avg = Math.round(trials.reduce((a, b) => a + b, 0) / trials.length);
          const summary = recordCompletedGame({
            gameId: game.id,
            gameTitle: game.title,
            category: game.category,
            mode: '5 Trials',
            result: 'win',
            score: Math.max(100, 700 - avg),
            xpEarned: game.xpBase,
            durationSec: 18
          });
          summary.newlyUnlocked.forEach((a) => showToast({ message: `Achievement Unlocked: ${a.title}`, type: 'info' }));
          if (typeof onFinish === 'function') onFinish();
          render();
        } else {
          startRound();
        }
      }
    });
  };

  render();
  return clearWait;
}

/* 2. ATTENTION CHALLENGE (STROOP) */
export function mountAttentionChallenge(container, { game, onFinish } = {}) {
  const ITEMS = [
    { name: 'NAVY', hex: '#253C78' },
    { name: 'TEAL', hex: '#249FA0' },
    { name: 'PURPLE', hex: '#7255D9' },
    { name: 'RED', hex: '#C93B48' }
  ];
  const MAX_MISTAKES = 3;
  let round = 0;
  let correct = 0;
  let mistakes = 0;
  let lockedChoice = null;
  let flashTimeout = null;
  let current = null;

  const clearTimer = () => {
    if (flashTimeout) window.clearTimeout(flashTimeout);
    flashTimeout = null;
  };

  const nextRound = () => {
    if (mistakes >= MAX_MISTAKES) {
      const acc = round > 0 ? Math.round((correct / round) * 100) : 0;
      const summary = recordCompletedGame({
        gameId: game.id,
        gameTitle: game.title,
        category: game.category,
        mode: 'Stroop Focus',
        result: 'loss',
        score: correct * 80,
        accuracy: acc,
        xpEarned: 15,
        durationSec: 20
      });
      summary.newlyUnlocked.forEach((a) => showToast({ message: `Achievement Unlocked: ${a.title}`, type: 'info' }));
      if (typeof onFinish === 'function') onFinish();
      renderOutcomeCard(container, {
        game,
        won: false,
        badgeText: 'TOO MANY MISTAKES',
        title: 'Out of Chances',
        metricLabel: `Reached ${MAX_MISTAKES}/${MAX_MISTAKES} mistakes at Round ${round} / 10 (${correct} correct).`,
        onReplay: restart
      });
      return;
    }

    if (round >= 10) {
      const acc = Math.round((correct / 10) * 100);
      const summary = recordCompletedGame({
        gameId: game.id,
        gameTitle: game.title,
        category: game.category,
        mode: 'Stroop Focus',
        result: 'win',
        score: correct * 100,
        accuracy: acc,
        xpEarned: game.xpBase,
        durationSec: 30
      });
      summary.newlyUnlocked.forEach((a) => showToast({ message: `Achievement Unlocked: ${a.title}`, type: 'info' }));
      if (typeof onFinish === 'function') onFinish();
      renderOutcomeCard(container, {
        game,
        won: true,
        badgeText: 'FOCUS COMPLETE',
        title: `Focus Accuracy: ${acc}%`,
        metricLabel: `${correct} of 10 ink colors matched (${mistakes}/${MAX_MISTAKES} mistakes)`,
        onReplay: restart
      });
      return;
    }

    const wordItem = ITEMS[Math.floor(Math.random() * ITEMS.length)];
    const inkItem = ITEMS[Math.floor(Math.random() * ITEMS.length)];
    current = { word: wordItem.name, inkName: inkItem.name, inkHex: inkItem.hex };
    lockedChoice = null;
    render();
  };

  const restart = () => {
    clearTimer();
    round = 0;
    correct = 0;
    mistakes = 0;
    lockedChoice = null;
    nextRound();
  };

  const render = () => {
    container.innerHTML = `
      <div class="math-arena">
        <div class="arena-hud-bar">
          <span class="badge badge--purple tabular-nums">Round ${round + 1} / 10</span>
          <div style="display:flex;gap:8px;align-items:center;">
            ${mistakeBadgeHtml(mistakes, MAX_MISTAKES)}
            <span class="badge badge--teal tabular-nums">Correct: ${correct}</span>
          </div>
        </div>

        <div class="math-prompt-box">
          <span class="eyebrow">Tap the INK COLOR (Ignore the written word)</span>
          <div class="math-equation" style="margin-top:16px;color:${current.inkHex};">${current.word}</div>
        </div>

        <div class="answer-grid-2x2">
          ${ITEMS.map((item) => {
            let cls = '';
            if (lockedChoice !== null) {
              if (item.name === current.inkName) cls = 'is-correct';
              else if (item.name === lockedChoice) cls = 'is-wrong';
            }
            return `
              <button type="button" class="answer-tile ${cls}" data-stroop="${item.name}" ${lockedChoice !== null ? 'disabled' : ''}>
                <span style="width:20px;height:20px;border-radius:6px;background-color:${item.hex};"></span>
                <span style="flex:1;text-align:center;">${item.name}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;

    container.querySelectorAll('[data-stroop]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (lockedChoice !== null) return;
        const picked = btn.getAttribute('data-stroop');
        lockedChoice = picked;
        if (picked === current.inkName) {
          correct += 1;
          playTone('success');
        } else {
          mistakes += 1;
          playTone('error');
        }
        render();
        flashTimeout = window.setTimeout(() => {
          round += 1;
          nextRound();
        }, 320);
      });
    });
  };

  restart();
  return clearTimer;
}

/* 3. VISUAL SEARCH */
export function mountVisualSearch(container, { game, onFinish } = {}) {
  const SYMBOLS = ['▲', '●', '■', '◆', '★'];
  const MAX_MISTAKES = 3;
  let round = 0;
  let score = 0;
  let mistakes = 0;
  let targetIdx = 0;
  let targetSym = '▲';
  let decoySym = '●';
  let grid = [];
  let wrongIndices = new Set();

  const next = () => {
    if (mistakes >= MAX_MISTAKES) {
      const summary = recordCompletedGame({
        gameId: game.id,
        gameTitle: game.title,
        category: game.category,
        mode: 'Perception',
        result: 'loss',
        score,
        xpEarned: 15,
        durationSec: 20
      });
      summary.newlyUnlocked.forEach((a) => showToast({ message: `Achievement Unlocked: ${a.title}`, type: 'info' }));
      if (typeof onFinish === 'function') onFinish();
      renderOutcomeCard(container, {
        game,
        won: false,
        badgeText: 'TOO MANY MISTAKES',
        title: 'Out of Chances',
        metricLabel: `Reached ${MAX_MISTAKES}/${MAX_MISTAKES} mistakes on Round ${round + 1} / 6 (Score: ${formatNumber(score)}).`,
        onReplay: restart
      });
      return;
    }

    if (round >= 6) {
      const summary = recordCompletedGame({
        gameId: game.id,
        gameTitle: game.title,
        category: game.category,
        mode: 'Perception',
        result: 'win',
        score,
        xpEarned: game.xpBase,
        durationSec: 25
      });
      summary.newlyUnlocked.forEach((a) => showToast({ message: `Achievement Unlocked: ${a.title}`, type: 'info' }));
      if (typeof onFinish === 'function') onFinish();
      renderOutcomeCard(container, {
        game,
        won: true,
        badgeText: 'PERCEPTION CLEARED',
        title: 'Visual Search Cleared!',
        metricLabel: `Score: ${formatNumber(score)} pts • ${mistakes}/${MAX_MISTAKES} mistakes`,
        onReplay: restart
      });
      return;
    }

    const shuffled = [...SYMBOLS].sort(() => Math.random() - 0.5);
    targetSym = shuffled[0];
    decoySym = shuffled[1];
    targetIdx = Math.floor(Math.random() * 20);
    grid = Array.from({ length: 20 }, (_, i) => (i === targetIdx ? targetSym : decoySym));
    wrongIndices = new Set();
    render();
  };

  const restart = () => {
    round = 0;
    score = 0;
    mistakes = 0;
    wrongIndices = new Set();
    next();
  };

  const render = () => {
    container.innerHTML = `
      <div class="math-arena">
        <div class="arena-hud-bar">
          <span class="badge badge--purple tabular-nums">Round ${round + 1} / 6</span>
          <span class="badge badge--navy">Find Target: <strong style="font-size:1.1rem;margin-left:4px;">${targetSym}</strong></span>
          <div style="display:flex;gap:8px;align-items:center;">
            ${mistakeBadgeHtml(mistakes, MAX_MISTAKES)}
            <span class="badge badge--teal tabular-nums" id="vs-score-badge">Score: ${score}</span>
          </div>
        </div>

        <div class="bento-card visual-search-grid">
          ${grid.map((sym, idx) => {
            const isWrong = wrongIndices.has(idx);
            return `
              <button
                type="button"
                class="btn btn--secondary visual-search-cell"
                data-vs-idx="${idx}"
                ${isWrong ? 'disabled style="border-color:var(--status-danger);background-color:var(--status-danger-soft);"' : ''}
              >
                ${sym}
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;

    container.querySelectorAll('[data-vs-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-vs-idx'));
        if (idx === targetIdx) {
          score += 120;
          round += 1;
          playTone('success');
          next();
        } else if (!wrongIndices.has(idx)) {
          wrongIndices.add(idx);
          mistakes += 1;
          score = Math.max(0, score - 25);
          playTone('error');
          if (mistakes >= MAX_MISTAKES) {
            next();
          } else {
            const rem = MAX_MISTAKES - mistakes;
            showToast({ message: `Wrong symbol — ${rem} chance${rem === 1 ? '' : 's'} left`, type: 'warning' });
            render();
          }
        }
      });
    });
  };

  restart();
  return () => {};
}

/* 4. NUMBER SEQUENCE + IQ & LOGIC + SHAPE ROTATION (SHARED STRUCTURED MULTI-ROUND ENGINE) */
const QUESTION_SETS = {
  'number-sequence': [
    { q: '3, 7, 15, 31, ?', opts: ['47', '59', '63', '65'], ans: 2 },
    { q: '2, 6, 12, 20, 30, ?', opts: ['40', '42', '44', '38'], ans: 1 },
    { q: '81, 27, 9, 3, ?', opts: ['0', '1', '2', '1.5'], ans: 1 },
    { q: '5, 11, 17, 23, ?', opts: ['27', '28', '29', '31'], ans: 2 },
    { q: '1, 1, 2, 3, 5, 8, ?', opts: ['11', '12', '13', '15'], ans: 2 },
    { q: '4, 9, 16, 25, 36, ?', opts: ['45', '47', '49', '52'], ans: 2 }
  ],
  'iq-logic': [
    { q: 'All Bloops are Razzies. All Razzies are Lazzies. Therefore all Bloops are definitely:', opts: ['Lazzies', 'Not Razzies', 'Bigger than Razzies', 'None of these'], ans: 0 },
    { q: 'Which number does not belong in the group: 16, 25, 36, 48, 64?', opts: ['16', '25', '48', '64'], ans: 2 },
    { q: 'If CLOCK is coded as 3-12-15-3-11, what is the code for MIND?', opts: ['13-9-14-4', '12-8-13-3', '14-9-15-4', '13-10-14-5'], ans: 0 },
    { q: 'A clock shows 3:15. What is the acute angle between the hour and minute hands?', opts: ['0°', '7.5°', '15°', '22.5°'], ans: 1 },
    { q: 'Next letter in sequence: Z, X, V, T, R, ?', opts: ['Q', 'P', 'O', 'N'], ans: 1 },
    { q: 'If 5 machines take 5 minutes to make 5 widgets, how long do 100 machines take to make 100 widgets?', opts: ['100 minutes', '20 minutes', '5 minutes', '1 minute'], ans: 2 }
  ],
  'shape-rotation': [
    {
      q: 'An L-shaped tile points UP-RIGHT. Rotate it 90° clockwise. Which direction does the tip point?',
      opts: ['DOWN-RIGHT', 'UP-LEFT', 'DOWN-LEFT', 'UP-RIGHT'],
      ans: 0,
      svg: '<svg width="72" height="72" viewBox="0 0 72 72"><rect x="16" y="12" width="16" height="44" fill="#253C78"/><rect x="16" y="12" width="38" height="16" fill="#7255D9"/></svg>'
    },
    {
      q: 'An arrow points NORTH (Up). Rotate it 180° clockwise, then 90° counter-clockwise. Final direction?',
      opts: ['North', 'East', 'South', 'West'],
      ans: 1,
      svg: '<svg width="72" height="72" viewBox="0 0 72 72"><polygon points="36,10 56,34 44,34 44,60 28,60 28,34 16,34" fill="#7255D9"/></svg>'
    },
    {
      q: 'How many faces of a solid painted 3x3x3 cube have exact 2 painted sides?',
      opts: ['8', '12', '6', '16'],
      ans: 1,
      svg: '<svg width="72" height="72" viewBox="0 0 72 72"><rect x="16" y="16" width="40" height="40" rx="6" fill="#EEF1F7" stroke="#253C78" stroke-width="3"/><line x1="29" y1="16" x2="29" y2="56" stroke="#253C78" stroke-width="2"/><line x1="43" y1="16" x2="43" y2="56" stroke="#253C78" stroke-width="2"/><line x1="16" y1="29" x2="56" y2="29" stroke="#253C78" stroke-width="2"/><line x1="16" y1="43" x2="56" y2="43" stroke="#253C78" stroke-width="2"/></svg>'
    },
    {
      q: 'A right triangle sits on its bottom leg facing RIGHT. Flip it horizontally, then rotate 180°. Tip faces:',
      opts: ['UP-RIGHT', 'DOWN-RIGHT', 'UP-LEFT', 'DOWN-LEFT'],
      ans: 1,
      svg: '<svg width="72" height="72" viewBox="0 0 72 72"><polygon points="16,56 16,16 56,56" fill="#249FA0"/></svg>'
    }
  ]
};

export function mountQuestionSeries(container, { game, onFinish } = {}) {
  const bank = QUESTION_SETS[game.id] || QUESTION_SETS['number-sequence'];
  const MAX_MISTAKES = 3;
  const backHref = game.category === 'brain' ? '#/brain-training' : '#/games';
  let idx = 0;
  let correct = 0;
  let mistakes = 0;
  let lockedChoice = null;
  let flashTimeout = null;

  const clearTimer = () => {
    if (flashTimeout) window.clearTimeout(flashTimeout);
    flashTimeout = null;
  };

  const restart = () => {
    clearTimer();
    idx = 0;
    correct = 0;
    mistakes = 0;
    lockedChoice = null;
    render();
  };

  const render = () => {
    if (mistakes >= MAX_MISTAKES) {
      const answered = correct + mistakes;
      const acc = answered > 0 ? Math.round((correct / answered) * 100) : 0;
      const summary = recordCompletedGame({
        gameId: game.id,
        gameTitle: game.title,
        category: game.category,
        mode: 'Solo Logic',
        result: 'loss',
        score: correct * 100,
        accuracy: acc,
        xpEarned: 15,
        durationSec: 30
      });
      summary.newlyUnlocked.forEach((a) => showToast({ message: `Achievement Unlocked: ${a.title}`, type: 'info' }));
      if (typeof onFinish === 'function') onFinish();
      renderOutcomeCard(container, {
        game,
        won: false,
        badgeText: 'TOO MANY MISTAKES',
        title: 'Out of Chances',
        metricLabel: `Reached ${MAX_MISTAKES}/${MAX_MISTAKES} mistakes (${correct} / ${bank.length} solved).`,
        onReplay: restart,
        backHref
      });
      return;
    }

    if (idx >= bank.length) {
      const acc = Math.round((correct / bank.length) * 100);
      const summary = recordCompletedGame({
        gameId: game.id,
        gameTitle: game.title,
        category: game.category,
        mode: 'Solo Logic',
        result: 'win',
        score: correct * 150,
        accuracy: acc,
        xpEarned: game.xpBase,
        durationSec: 45
      });
      summary.newlyUnlocked.forEach((a) => showToast({ message: `Achievement Unlocked: ${a.title}`, type: 'info' }));
      if (typeof onFinish === 'function') onFinish();
      renderOutcomeCard(container, {
        game,
        won: true,
        badgeText: 'CHALLENGE COMPLETE',
        title: `${correct} / ${bank.length} Correct (${acc}%)`,
        metricLabel: `Score: ${formatNumber(correct * 150)} pts • ${mistakes}/${MAX_MISTAKES} mistakes`,
        onReplay: restart,
        backHref
      });
      return;
    }

    const item = bank[idx];
    container.innerHTML = `
      <div class="math-arena">
        <div class="arena-hud-bar">
          <span class="badge badge--purple tabular-nums">Puzzle ${idx + 1} / ${bank.length}</span>
          <div style="display:flex;gap:8px;align-items:center;">
            ${mistakeBadgeHtml(mistakes, MAX_MISTAKES)}
            <span class="badge badge--teal tabular-nums">Score: ${correct * 150}</span>
          </div>
        </div>

        <div class="bento-card" style="text-align:center;padding:28px;display:flex;flex-direction:column;align-items:center;gap:14px;">
          ${item.svg ? item.svg : ''}
          <h1 class="section-h2" style="font-size:clamp(1.2rem,2.4vw,1.6rem);">${escapeHtml(item.q)}</h1>
        </div>

        <div class="answer-grid-2x2">
          ${item.opts.map((opt, oIdx) => {
            let cls = '';
            if (lockedChoice !== null) {
              if (oIdx === item.ans) cls = 'is-correct';
              else if (oIdx === lockedChoice) cls = 'is-wrong';
            }
            return `
              <button type="button" class="answer-tile ${cls}" data-qs-opt="${oIdx}" ${lockedChoice !== null ? 'disabled' : ''}>
                <span class="keycap-hint">${oIdx + 1}</span>
                <span style="flex:1;text-align:center;">${escapeHtml(opt)}</span>
              </button>
            `;
          }).join('')}
        </div>

        ${game.id === 'iq-logic' ? `
          <p style="font-size:0.8125rem;color:var(--ink-secondary);text-align:center;">
            For cognitive training &amp; entertainment only — not a clinical psychometric exam.
          </p>
        ` : ''}
      </div>
    `;

    container.querySelectorAll('[data-qs-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (lockedChoice !== null) return;
        const picked = Number(btn.getAttribute('data-qs-opt'));
        lockedChoice = picked;
        if (picked === item.ans) {
          correct += 1;
          playTone('success');
        } else {
          mistakes += 1;
          playTone('error');
        }
        render();
        flashTimeout = window.setTimeout(() => {
          lockedChoice = null;
          if (mistakes < MAX_MISTAKES) idx += 1;
          render();
        }, 420);
      });
    });
  };

  restart();
  return clearTimer;
}

/* 5. WORD SCRAMBLE */
export function mountWordScramble(container, { game, onFinish } = {}) {
  const WORDS = [
    { word: 'SUDOKU', hint: '9x9 number puzzle' },
    { word: 'KNIGHT', hint: 'L-jumping Chess piece' },
    { word: 'LOGIC', hint: 'Structured reasoning' },
    { word: 'STREAK', hint: 'Daily play momentum' },
    { word: 'PUZZLE', hint: 'Brain teaser challenge' }
  ];
  const MAX_MISTAKES = 3;
  let idx = 0;
  let correct = 0;
  let mistakes = 0;
  let scrambled = '';
  let lastMissedWord = '';

  const scramble = (w) => {
    const chars = w.split('');
    for (let i = 0; i < 5; i += 1) {
      chars.sort(() => Math.random() - 0.5);
      if (chars.join('') !== w) break;
    }
    return chars.join(' ');
  };

  const restart = () => {
    idx = 0;
    correct = 0;
    mistakes = 0;
    lastMissedWord = '';
    scrambled = scramble(WORDS[0].word);
    render();
  };

  const render = () => {
    if (mistakes >= MAX_MISTAKES) {
      const summary = recordCompletedGame({
        gameId: 'word-scramble',
        gameTitle: game.title,
        category: game.category,
        mode: 'Vocabulary',
        result: 'loss',
        score: correct * 100,
        xpEarned: 15,
        durationSec: 30
      });
      summary.newlyUnlocked.forEach((a) => showToast({ message: `Achievement Unlocked: ${a.title}`, type: 'info' }));
      if (typeof onFinish === 'function') onFinish();
      renderOutcomeCard(container, {
        game,
        won: false,
        badgeText: 'TOO MANY MISTAKES',
        title: 'Out of Chances',
        metricLabel: `Reached ${MAX_MISTAKES}/${MAX_MISTAKES} mistakes. Answer was "${lastMissedWord}" (${correct}/${WORDS.length} solved).`,
        onReplay: restart,
        backHref: '#/games'
      });
      return;
    }

    if (idx >= WORDS.length) {
      const summary = recordCompletedGame({
        gameId: 'word-scramble',
        gameTitle: game.title,
        category: game.category,
        mode: 'Vocabulary',
        result: 'win',
        score: correct * 120,
        xpEarned: game.xpBase,
        durationSec: 40
      });
      summary.newlyUnlocked.forEach((a) => showToast({ message: `Achievement Unlocked: ${a.title}`, type: 'info' }));
      if (typeof onFinish === 'function') onFinish();
      renderOutcomeCard(container, {
        game,
        won: true,
        badgeText: 'VOCABULARY CLEARED',
        title: 'Word Scramble Complete!',
        metricLabel: `${correct} / ${WORDS.length} words solved • ${mistakes}/${MAX_MISTAKES} mistakes`,
        onReplay: restart,
        backHref: '#/games'
      });
      return;
    }

    const item = WORDS[idx];
    container.innerHTML = `
      <div class="math-arena">
        <div class="arena-hud-bar">
          <span class="badge badge--purple tabular-nums">Word ${idx + 1} / ${WORDS.length}</span>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <span class="badge badge--neutral">Hint: ${escapeHtml(item.hint)}</span>
            ${mistakeBadgeHtml(mistakes, MAX_MISTAKES)}
          </div>
        </div>

        <div class="math-prompt-box">
          <span class="eyebrow">Unscramble Letters</span>
          <div class="math-equation" style="margin-top:12px;letter-spacing:0.15em;">${escapeHtml(scrambled)}</div>
        </div>

        <form id="ws-form" style="display:flex;gap:12px;max-width:440px;width:100%;margin-inline:auto;">
          <label for="ws-input" class="sr-only">Your unscrambled word</label>
          <input id="ws-input" type="text" class="input-control input-control--code" placeholder="TYPE ANSWER" autocomplete="off" />
          <button type="submit" class="btn btn--primary">Check</button>
        </form>
        <p id="ws-err" class="field-error" style="min-height:20px;text-align:center;" role="alert"></p>
      </div>
    `;

    const input = container.querySelector('#ws-input');
    const err = container.querySelector('#ws-err');
    input?.focus();
    container.querySelector('#ws-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = (input?.value || '').trim().toUpperCase();
      if (!val) return;
      if (val === item.word) {
        correct += 1;
        playTone('success');
        idx += 1;
        if (idx < WORDS.length) scrambled = scramble(WORDS[idx].word);
        render();
      } else {
        mistakes += 1;
        lastMissedWord = item.word;
        playTone('error');
        if (mistakes >= MAX_MISTAKES) {
          render();
          return;
        }
        const rem = MAX_MISTAKES - mistakes;
        const badgeEl = container.querySelector('#drill-mistakes-badge');
        if (badgeEl) {
          badgeEl.textContent = `Mistakes: ${mistakes}/${MAX_MISTAKES}`;
          badgeEl.className = `badge ${mistakes >= MAX_MISTAKES - 1 ? 'badge--danger' : 'badge--neutral'} tabular-nums`;
        }
        input?.classList.add('is-error');
        if (err) err.textContent = `Not quite — ${rem} chance${rem === 1 ? '' : 's'} left. Check the hint!`;
      }
    });
  };

  restart();
  return () => {};
}

/* 6. SPOT THE DIFFERENCE */
export function mountSpotDifference(container, { game, onFinish } = {}) {
  const ROUNDS = [
    { diffIndex: 4, leftColors: ['#253C78', '#249FA0', '#F4C85C', '#F6A9BD', '#7255D9', '#253C78', '#249FA0', '#F4C85C', '#EEF1F7'], rightSwap: '#F4C85C' },
    { diffIndex: 7, leftColors: ['#7255D9', '#253C78', '#31BFC0', '#F4C85C', '#253C78', '#F6A9BD', '#249FA0', '#253C78', '#7255D9'], rightSwap: '#F6A9BD' },
    { diffIndex: 2, leftColors: ['#F4C85C', '#249FA0', '#253C78', '#7255D9', '#F6A9BD', '#249FA0', '#253C78', '#F4C85C', '#7255D9'], rightSwap: '#7255D9' }
  ];
  const MAX_MISTAKES = 3;
  let round = 0;
  let mistakes = 0;
  let wrongIndices = new Set();

  const restart = () => {
    round = 0;
    mistakes = 0;
    wrongIndices = new Set();
    render();
  };

  const render = () => {
    if (mistakes >= MAX_MISTAKES) {
      const summary = recordCompletedGame({
        gameId: 'spot-difference',
        gameTitle: game.title,
        category: game.category,
        mode: 'Visual Comparison',
        result: 'loss',
        score: round * 100,
        xpEarned: 15,
        durationSec: 20
      });
      summary.newlyUnlocked.forEach((a) => showToast({ message: `Achievement Unlocked: ${a.title}`, type: 'info' }));
      if (typeof onFinish === 'function') onFinish();
      renderOutcomeCard(container, {
        game,
        won: false,
        badgeText: 'TOO MANY MISTAKES',
        title: 'Out of Chances',
        metricLabel: `Reached ${MAX_MISTAKES}/${MAX_MISTAKES} mistakes on Board ${round + 1} / ${ROUNDS.length}.`,
        onReplay: restart,
        backHref: '#/games'
      });
      return;
    }

    if (round >= ROUNDS.length) {
      const summary = recordCompletedGame({
        gameId: 'spot-difference',
        gameTitle: game.title,
        category: game.category,
        mode: 'Visual Comparison',
        result: 'win',
        score: 360 - mistakes * 40,
        xpEarned: game.xpBase,
        durationSec: 20
      });
      summary.newlyUnlocked.forEach((a) => showToast({ message: `Achievement Unlocked: ${a.title}`, type: 'info' }));
      if (typeof onFinish === 'function') onFinish();
      renderOutcomeCard(container, {
        game,
        won: true,
        badgeText: 'BOARDS CLEARED',
        title: 'Sharp Eye! All Differences Found',
        metricLabel: `${ROUNDS.length} / ${ROUNDS.length} Geometric Boards Cleared • ${mistakes}/${MAX_MISTAKES} mistakes`,
        onReplay: restart,
        backHref: '#/games'
      });
      return;
    }

    const r = ROUNDS[round];
    const rightColors = [...r.leftColors];
    rightColors[r.diffIndex] = r.rightSwap;

    container.innerHTML = `
      <div class="math-arena">
        <div class="arena-hud-bar">
          <span class="badge badge--purple tabular-nums">Board ${round + 1} / ${ROUNDS.length}</span>
          <span style="font-size:0.875rem;font-weight:700;color:var(--ink-secondary);">Tap the tile on the RIGHT board that differs from the LEFT.</span>
          ${mistakeBadgeHtml(mistakes, MAX_MISTAKES)}
        </div>

        <div class="grid-cards-2">
          <div class="bento-card" style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;">
            ${r.leftColors.map((hex) => `<div style="aspect-ratio:1/1;border-radius:10px;background-color:${hex};border:1.5px solid #20233A;"></div>`).join('')}
          </div>
          <div class="bento-card" style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;">
            ${rightColors.map((hex, i) => {
              const isWrong = wrongIndices.has(i);
              return `
                <button
                  type="button"
                  data-spot-idx="${i}"
                  ${isWrong ? 'disabled' : ''}
                  style="aspect-ratio:1/1;border-radius:10px;background-color:${hex};border:${isWrong ? '3px solid var(--status-danger)' : '1.5px solid #20233A'};opacity:${isWrong ? '0.45' : '1'};"
                  aria-label="Right board tile ${i + 1}"
                ></button>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-spot-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const picked = Number(btn.getAttribute('data-spot-idx'));
        if (picked === r.diffIndex) {
          playTone('success');
          round += 1;
          wrongIndices = new Set();
          render();
        } else if (!wrongIndices.has(picked)) {
          wrongIndices.add(picked);
          mistakes += 1;
          playTone('error');
          if (mistakes >= MAX_MISTAKES) {
            render();
            return;
          }
          const rem = MAX_MISTAKES - mistakes;
          showToast({ message: `Those tiles match — ${rem} chance${rem === 1 ? '' : 's'} left!`, type: 'warning' });
          render();
        }
      });
    });
  };

  restart();
  return () => {};
}
