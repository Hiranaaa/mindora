import { getTrophyIllustrationSvg } from '../../components/game-art.js';
import { showToast } from '../../components/toast.js';
import { recordCompletedGame } from '../../services/guest.js';
import { escapeHtml, formatNumber, iconSvg } from '../../utils/helpers.js';
import { playTone } from '../../utils/sound.js';
import {
  drawQuestions,
  drawWords,
  generateSpotDifferenceRound,
  generateVisualSearchRound,
  renderDrillShapeSvg
} from './brain-drills-engine.js';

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
      <p class="tabular-nums" style="font-size:1.05rem;font-weight:700;color:${won ? 'var(--brand-primary)' : 'var(--ink-secondary)'};">${escapeHtml(metricLabel)}</p>
      <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;">
        <button type="button" class="btn btn--primary" id="drill-replay">${iconSvg('refresh', 16)}<span>${won ? 'Play Again' : 'Try Again'}</span></button>
        <a href="${escapeHtml(backHref)}" class="btn btn--secondary">Back to Hub</a>
      </div>
    </div>
  `;
  container.querySelector('#drill-replay')?.addEventListener('click', onReplay);
}

/* 1. REACTION TEST */
export function mountReactionTest(container, { game, shellControl = null, onFinish } = {}) {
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
    shellControl?.markFinished?.(false);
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
        metricLabel: `Reached ${MAX_FALSE_STARTS}/${MAX_FALSE_STARTS} false starts. Wait for Gold before tapping.`,
        onReplay: restart
      });
      return;
    }

    const chancesLeft = MAX_FALSE_STARTS - falseStarts;
    const panelBg = phase === 'ready'
      ? 'var(--accent-gold)'
      : phase === 'waiting'
        ? 'var(--ink-primary)'
        : phase === 'early'
          ? 'var(--status-danger)'
          : 'var(--bg-surface)';
    const panelColor = phase === 'idle' || phase === 'ready' ? 'var(--ink-primary)' : '#FFFDF9';
    const cueIcon = phase === 'ready' ? 'bolt' : phase === 'waiting' ? 'clock' : phase === 'early' ? 'alert' : 'play';
    const prompt = phase === 'idle'
      ? 'Click anywhere here to begin 5 reflex trials'
      : phase === 'waiting'
        ? 'Hold steady... Wait for Gold!'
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
          style="border-radius:var(--radius-xl);border:2.5px solid var(--ink-primary);background-color:${panelBg};color:${panelColor};font-family:var(--font-display);font-size:clamp(1.35rem,3vw,2rem);font-weight:700;padding:24px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;"
        >
          ${iconSvg(cueIcon === 'bolt' ? 'flame' : cueIcon, 34)}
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
          shellControl?.markFinished?.(true);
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
          shellControl?.markFinished?.(true);
          const avg = Math.round(trials.reduce((a, b) => a + b, 0) / trials.length);
          const summary = recordCompletedGame({
            gameId: game.id,
            gameTitle: game.title,
            category: game.category,
            mode: '5 Trials',
            result: 'win',
            score: Math.max(100, 700 - avg),
            accuracy: Math.max(40, Math.min(100, Math.round(120 - avg / 5))),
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

  restart();
  return clearWait;
}

/* 2. ATTENTION CHALLENGE (STROOP) */
export function mountAttentionChallenge(container, { game, shellControl = null, onFinish } = {}) {
  const ITEMS = [
    { name: 'FOREST', hex: '#1E4D3B' },
    { name: 'GOLD', hex: '#B87B14' },
    { name: 'INDIGO', hex: '#394E7A' },
    { name: 'BERRY', hex: '#B83A4B' }
  ];
  const MAX_MISTAKES = 3;
  let round = 0;
  let correct = 0;
  let mistakes = 0;
  let lockedChoice = null;
  let flashTimeout = null;
  let current = null;
  let finished = false;

  const clearTimer = () => {
    if (flashTimeout) window.clearTimeout(flashTimeout);
    flashTimeout = null;
  };

  const submitChoice = (picked) => {
    if (finished || lockedChoice !== null || !current) return;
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
  };

  const handleKeydown = (e) => {
    if (finished || lockedChoice !== null) return;
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target?.tagName)) return;
    if (['1', '2', '3', '4'].includes(e.key)) {
      e.preventDefault();
      const item = ITEMS[Number(e.key) - 1];
      if (item) submitChoice(item.name);
    }
  };

  const nextRound = () => {
    if (mistakes >= MAX_MISTAKES) {
      finished = true;
      shellControl?.markFinished?.(true);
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
      finished = true;
      shellControl?.markFinished?.(true);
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
    finished = false;
    shellControl?.markFinished?.(false);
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
          <span class="eyebrow">Tap the INK COLOR (Ignore the written word · Keys 1–4)</span>
          <div class="math-equation" style="margin-top:16px;color:${current.inkHex};">${current.word}</div>
        </div>

        <div class="answer-grid-2x2">
          ${ITEMS.map((item, idx) => {
            let cls = '';
            if (lockedChoice !== null) {
              if (item.name === current.inkName) cls = 'is-correct';
              else if (item.name === lockedChoice) cls = 'is-wrong';
            }
            return `
              <button type="button" class="answer-tile ${cls}" data-stroop="${item.name}" ${lockedChoice !== null ? 'disabled' : ''}>
                <span class="keycap-hint">${idx + 1}</span>
                <span style="width:18px;height:18px;border-radius:5px;background-color:${item.hex};flex-shrink:0;"></span>
                <span style="flex:1;text-align:center;">${item.name}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;

    container.querySelectorAll('[data-stroop]').forEach((btn) => {
      btn.addEventListener('click', () => submitChoice(btn.getAttribute('data-stroop')));
    });
  };

  restart();
  document.addEventListener('keydown', handleKeydown);
  return () => {
    clearTimer();
    document.removeEventListener('keydown', handleKeydown);
  };
}

/* 3. VISUAL SEARCH */
export function mountVisualSearch(container, { game, shellControl = null, onFinish } = {}) {
  const MAX_MISTAKES = 3;
  const TOTAL_ROUNDS = 6;
  let round = 0;
  let score = 0;
  let mistakes = 0;
  let currentRound = null;
  let wrongIndices = new Set();

  const next = () => {
    if (mistakes >= MAX_MISTAKES) {
      shellControl?.markFinished?.(true);
      const summary = recordCompletedGame({
        gameId: game.id,
        gameTitle: game.title,
        category: game.category,
        mode: 'Perception',
        result: 'loss',
        score,
        accuracy: Math.round((round / Math.max(1, round + mistakes)) * 100),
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
        metricLabel: `Reached ${MAX_MISTAKES}/${MAX_MISTAKES} mistakes on Round ${round + 1} / ${TOTAL_ROUNDS} (Score: ${formatNumber(score)}).`,
        onReplay: restart
      });
      return;
    }

    if (round >= TOTAL_ROUNDS) {
      shellControl?.markFinished?.(true);
      const accuracy = Math.round((TOTAL_ROUNDS / (TOTAL_ROUNDS + mistakes)) * 100);
      const summary = recordCompletedGame({
        gameId: game.id,
        gameTitle: game.title,
        category: game.category,
        mode: 'Perception',
        result: 'win',
        score,
        accuracy,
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

    currentRound = generateVisualSearchRound(round);
    wrongIndices = new Set();
    render();
  };

  const restart = () => {
    round = 0;
    score = 0;
    mistakes = 0;
    wrongIndices = new Set();
    shellControl?.markFinished?.(false);
    next();
  };

  const render = () => {
    container.innerHTML = `
      <div class="math-arena">
        <div class="arena-hud-bar">
          <span class="badge badge--purple tabular-nums">Round ${round + 1} / ${TOTAL_ROUNDS}</span>
          <span class="badge badge--navy" style="gap:8px;padding:4px 12px;">
            <span>Find Target:</span>
            ${renderDrillShapeSvg(currentRound.target.shape, currentRound.target.color, 22)}
          </span>
          <div style="display:flex;gap:8px;align-items:center;">
            ${mistakeBadgeHtml(mistakes, MAX_MISTAKES)}
            <span class="badge badge--teal tabular-nums" id="vs-score-badge">Score: ${score}</span>
          </div>
        </div>

        <div class="bento-card visual-search-grid" style="grid-template-columns:repeat(${currentRound.cols}, minmax(0, 1fr));">
          ${currentRound.tiles.map((tile, idx) => {
            const isWrong = wrongIndices.has(idx);
            return `
              <button
                type="button"
                class="btn btn--secondary visual-search-cell"
                data-vs-idx="${idx}"
                aria-label="${tile.shape} tile ${idx + 1}"
                ${isWrong ? 'disabled style="border-color:var(--status-danger);background-color:var(--status-danger-soft);opacity:0.5;"' : ''}
              >
                ${renderDrillShapeSvg(tile.shape, tile.color, 30)}
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;

    container.querySelectorAll('[data-vs-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-vs-idx'));
        if (idx === currentRound.targetIdx) {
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
            showToast({ message: `Not the exact shape + color — ${rem} chance${rem === 1 ? '' : 's'} left`, type: 'warning' });
            render();
          }
        }
      });
    });
  };

  restart();
  return () => {};
}

/* 4. NUMBER SEQUENCE + IQ & LOGIC + SHAPE ROTATION */
export function mountQuestionSeries(container, { game, shellControl = null, onFinish } = {}) {
  const MAX_MISTAKES = 3;
  const backHref = game.category === 'brain' ? '#/brain-training' : '#/games';
  let bank = [];
  let idx = 0;
  let correct = 0;
  let mistakes = 0;
  let lockedChoice = null;
  let flashTimeout = null;
  let finished = false;

  const clearTimer = () => {
    if (flashTimeout) window.clearTimeout(flashTimeout);
    flashTimeout = null;
  };

  const submitAnswer = (picked) => {
    if (finished || lockedChoice !== null) return;
    const item = bank[idx];
    if (!item || picked < 0 || picked >= item.opts.length) return;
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
  };

  const handleKeydown = (e) => {
    if (finished || lockedChoice !== null) return;
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target?.tagName)) return;
    if (['1', '2', '3', '4'].includes(e.key)) {
      e.preventDefault();
      submitAnswer(Number(e.key) - 1);
    }
  };

  const restart = () => {
    clearTimer();
    bank = drawQuestions(game.id, 6);
    idx = 0;
    correct = 0;
    mistakes = 0;
    lockedChoice = null;
    finished = false;
    shellControl?.markFinished?.(false);
    render();
  };

  const render = () => {
    if (lockedChoice === null && mistakes >= MAX_MISTAKES) {
      if (finished) return;
      finished = true;
      shellControl?.markFinished?.(true);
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

    if (lockedChoice === null && idx >= bank.length) {
      if (finished) return;
      finished = true;
      shellControl?.markFinished?.(true);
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
      btn.addEventListener('click', () => submitAnswer(Number(btn.getAttribute('data-qs-opt'))));
    });
  };

  restart();
  document.addEventListener('keydown', handleKeydown);
  return () => {
    clearTimer();
    document.removeEventListener('keydown', handleKeydown);
  };
}

/* 5. WORD SCRAMBLE */
export function mountWordScramble(container, { game, shellControl = null, onFinish } = {}) {
  const MAX_MISTAKES = 3;
  let words = [];
  let idx = 0;
  let correct = 0;
  let mistakes = 0;
  let scrambled = '';
  let lastMissedWord = '';

  const scramble = (w) => {
    const chars = w.split('');
    for (let i = 0; i < 8; i += 1) {
      chars.sort(() => Math.random() - 0.5);
      if (chars.join('') !== w) break;
    }
    return chars.join(' ');
  };

  const restart = () => {
    words = drawWords(5);
    idx = 0;
    correct = 0;
    mistakes = 0;
    lastMissedWord = '';
    scrambled = scramble(words[0].word);
    shellControl?.markFinished?.(false);
    render();
  };

  const render = () => {
    if (mistakes >= MAX_MISTAKES) {
      shellControl?.markFinished?.(true);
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
        metricLabel: `Reached ${MAX_MISTAKES}/${MAX_MISTAKES} mistakes. Answer was "${lastMissedWord}" (${correct}/${words.length} solved).`,
        onReplay: restart,
        backHref: '#/games'
      });
      return;
    }

    if (idx >= words.length) {
      shellControl?.markFinished?.(true);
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
        metricLabel: `${correct} / ${words.length} words solved • ${mistakes}/${MAX_MISTAKES} mistakes`,
        onReplay: restart,
        backHref: '#/games'
      });
      return;
    }

    const item = words[idx];
    container.innerHTML = `
      <div class="math-arena">
        <div class="arena-hud-bar">
          <span class="badge badge--purple tabular-nums">Word ${idx + 1} / ${words.length}</span>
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
        if (idx < words.length) scrambled = scramble(words[idx].word);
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

/* 6. SPOT THE DIFFERENCE (PROCEDURAL SHAPE + COLOR ACCESSIBLE) */
export function mountSpotDifference(container, { game, shellControl = null, onFinish } = {}) {
  const TOTAL_ROUNDS = 5;
  const MAX_MISTAKES = 3;
  let round = 0;
  let mistakes = 0;
  let current = null;
  let wrongIndices = new Set();

  const loadRound = () => {
    current = generateSpotDifferenceRound(round);
    wrongIndices = new Set();
  };

  const restart = () => {
    round = 0;
    mistakes = 0;
    shellControl?.markFinished?.(false);
    loadRound();
    render();
  };

  const render = () => {
    if (mistakes >= MAX_MISTAKES) {
      shellControl?.markFinished?.(true);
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
        metricLabel: `Reached ${MAX_MISTAKES}/${MAX_MISTAKES} mistakes on Board ${round + 1} / ${TOTAL_ROUNDS}.`,
        onReplay: restart,
        backHref: '#/games'
      });
      return;
    }

    if (round >= TOTAL_ROUNDS) {
      shellControl?.markFinished?.(true);
      const summary = recordCompletedGame({
        gameId: 'spot-difference',
        gameTitle: game.title,
        category: game.category,
        mode: 'Visual Comparison',
        result: 'win',
        score: 500 - mistakes * 50,
        xpEarned: game.xpBase,
        durationSec: 25
      });
      summary.newlyUnlocked.forEach((a) => showToast({ message: `Achievement Unlocked: ${a.title}`, type: 'info' }));
      if (typeof onFinish === 'function') onFinish();
      renderOutcomeCard(container, {
        game,
        won: true,
        badgeText: 'BOARDS CLEARED',
        title: 'Sharp Eye! All Differences Found',
        metricLabel: `${TOTAL_ROUNDS} / ${TOTAL_ROUNDS} Boards Cleared • ${mistakes}/${MAX_MISTAKES} mistakes`,
        onReplay: restart,
        backHref: '#/games'
      });
      return;
    }

    const gridCols = `repeat(${current.size}, minmax(0, 1fr))`;

    container.innerHTML = `
      <div class="math-arena">
        <div class="arena-hud-bar">
          <span class="badge badge--purple tabular-nums">Board ${round + 1} / ${TOTAL_ROUNDS}</span>
          <span style="font-size:0.875rem;font-weight:700;color:var(--ink-secondary);">Tap the tile on the RIGHT board whose shape &amp; color differ from the LEFT.</span>
          ${mistakeBadgeHtml(mistakes, MAX_MISTAKES)}
        </div>

        <div class="grid-cards-2">
          <div class="bento-card" style="display:grid;grid-template-columns:${gridCols};gap:10px;">
            ${current.leftTiles.map((tile) => `
              <div class="spot-tile" aria-hidden="true">
                ${renderDrillShapeSvg(tile.shape, tile.color, current.size === 4 ? 28 : 36)}
              </div>
            `).join('')}
          </div>
          <div class="bento-card" style="display:grid;grid-template-columns:${gridCols};gap:10px;">
            ${current.rightTiles.map((tile, i) => {
              const isWrong = wrongIndices.has(i);
              return `
                <button
                  type="button"
                  class="spot-tile spot-tile--btn ${isWrong ? 'is-wrong' : ''}"
                  data-spot-idx="${i}"
                  ${isWrong ? 'disabled' : ''}
                  aria-label="Right board tile ${i + 1}: ${tile.shape}"
                >
                  ${renderDrillShapeSvg(tile.shape, tile.color, current.size === 4 ? 28 : 36)}
                </button>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-spot-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const picked = Number(btn.getAttribute('data-spot-idx'));
        if (picked === current.diffIndex) {
          playTone('success');
          round += 1;
          if (round < TOTAL_ROUNDS) loadRound();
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
