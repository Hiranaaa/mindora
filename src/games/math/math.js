import { getTrophyIllustrationSvg } from '../../components/game-art.js';
import { showToast } from '../../components/toast.js';
import { recordCompletedGame } from '../../services/guest.js';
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
import { launchConfetti, popCalloutBadge } from '../../utils/fx.js';
import { escapeHtml, formatNumber, formatTime, iconSvg } from '../../utils/helpers.js';
import { playTone } from '../../utils/sound.js';

function createEquation(level = 1) {
  const rand = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
  let prompt = '';
  let answer = 0;

  if (level <= 2) {
    const ops = ['+', '-'];
    const op = ops[rand(0, 1)];
    const hiBound = level === 1 ? 24 : 42;
    const a = rand(4, hiBound);
    const b = rand(3, Math.max(8, hiBound - 6));
    if (op === '+') {
      prompt = `${a} + ${b} = ?`;
      answer = a + b;
    } else {
      const hi = Math.max(a, b);
      const lo = Math.min(a, b);
      prompt = `${hi} - ${lo} = ?`;
      answer = hi - lo;
    }
  } else if (level <= 5) {
    const type = rand(0, 2);
    if (type === 0) {
      const a = rand(5, 11 + level);
      const b = rand(3, 8 + Math.floor(level / 2));
      prompt = `${a} × ${b} = ?`;
      answer = a * b;
    } else if (type === 1) {
      const a = rand(22, 65 + level * 6);
      const b = rand(14, 48 + level * 5);
      prompt = `${a} + ${b} = ?`;
      answer = a + b;
    } else {
      const a = rand(55, 110 + level * 8);
      const b = rand(16, 48 + level * 3);
      prompt = `${a} - ${b} = ?`;
      answer = a - b;
    }
  } else if (level <= 8) {
    const type = rand(0, 2);
    if (type === 0) {
      const a = rand(11, 18 + (level - 5) * 2);
      const b = rand(5, 11);
      const c = rand(6, 22);
      prompt = `${a} × ${b} - ${c} = ?`;
      answer = a * b - c;
    } else if (type === 1) {
      const b = rand(4, 12);
      const q = rand(7, 18 + level);
      const a = b * q;
      const c = rand(6, 24);
      prompt = `${a} ÷ ${b} + ${c} = ?`;
      answer = q + c;
    } else {
      const a = rand(11, 19);
      const b = rand(11, 16);
      prompt = `${a} × ${b} = ?`;
      answer = a * b;
    }
  } else {
    // Master Lv.9-10
    const type = rand(0, 2);
    if (type === 0) {
      const a = rand(14, 26);
      const b = rand(7, 14);
      const c = rand(12, 38);
      prompt = `${a} × ${b} - ${c} = ?`;
      answer = a * b - c;
    } else if (type === 1) {
      const b = rand(6, 15);
      const q = rand(12, 28);
      const a = b * q;
      const c = rand(15, 45);
      prompt = `${a} ÷ ${b} + ${c} = ?`;
      answer = q + c;
    } else {
      const a = rand(13, 24);
      const b = rand(12, 19);
      const c = rand(5, 25);
      prompt = `${a} × ${b} + ${c} = ?`;
      answer = a * b + c;
    }
  }

  const optionsSet = new Set([answer]);
  const decoyDeltas = level <= 2
    ? [-10, 10, -2, 2, -1, 1, 3, -3]
    : [-10, 10, 20, -20, -2, 2, -1, 1, 4, -4];
  const shuffledDeltas = decoyDeltas.slice().sort(() => Math.random() - 0.5);
  for (const delta of shuffledDeltas) {
    if (optionsSet.size >= 4) break;
    const candidate = answer + delta;
    if (candidate >= 0) optionsSet.add(candidate);
  }
  while (optionsSet.size < 4) {
    const spread = level <= 2 ? 6 : 12;
    const delta = rand(1, spread) * (Math.random() < 0.5 ? -1 : 1);
    const candidate = answer + delta;
    if (candidate >= 0) optionsSet.add(candidate);
  }
  const options = Array.from(optionsSet).sort(() => Math.random() - 0.5);
  return { prompt, answer, options };
}

export function mountMathChallenge(container, { game, isDaily = false, shellControl = null, onFinish } = {}) {
  let activeLevel = getGameLevelState('math-challenge').currentLevel;
  let inputMode = 'choices'; // 'choices' | 'typed'
  let state = null;
  let interval = null;
  let flashTimeout = null;

  shellControl?.hideTimer?.();

  const clearTimers = () => {
    if (interval) window.clearInterval(interval);
    if (flashTimeout) window.clearTimeout(flashTimeout);
    interval = null;
    flashTimeout = null;
  };

  const startSprint = (level = activeLevel) => {
    clearTimers();
    activeLevel = level;
    shellControl?.markFinished?.(false);
    state = {
      level: activeLevel,
      duration: 60,
      timeLeft: 60,
      score: 0,
      streak: 0,
      bestStreak: 0,
      correct: 0,
      total: 0,
      mistakes: 0,
      maxMistakes: 3,
      questionIndex: 1,
      current: createEquation(activeLevel),
      lockedChoice: null,
      typedBuffer: '',
      typedState: '', // '' | 'correct' | 'wrong'
      lastPenaltyPop: false,
      lastAdvance: null,
      status: 'playing' // playing | won | lost
    };

    interval = window.setInterval(() => {
      if (!state || state.status !== 'playing') return;
      state.timeLeft -= 1;
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        finishSprint('won');
        return;
      }
      const timerEl = container.querySelector('#math-time-val');
      const barEl = container.querySelector('#math-bar-fill');
      if (timerEl) timerEl.textContent = formatTime(state.timeLeft);
      if (barEl) {
        const pct = Math.round((state.timeLeft / state.duration) * 100);
        barEl.style.width = `${pct}%`;
        barEl.style.backgroundColor = state.timeLeft <= 10 ? 'var(--status-danger)' : state.timeLeft <= 20 ? 'var(--accent-yellow)' : 'var(--accent-teal)';
      }
    }, 1000);

    render();
  };

  const finishSprint = (outcome = 'won') => {
    clearTimers();
    state.status = outcome;
    shellControl?.markFinished?.(true);
    const isLoss = outcome === 'lost';
    const spec = getLevelSpec(state.level);
    const accuracy = state.total > 0 ? Math.round((state.correct / state.total) * 100) : 0;
    const passedStage = !isLoss && (state.correct >= 4 || state.score >= 300);

    if (passedStage) {
      state.lastAdvance = advanceGameLevelOnWin('math-challenge', state.level);
      if (state.lastAdvance.newlyUnlocked) {
        showToast({ message: t('level.unlockedToast', { level: state.lastAdvance.unlockedLevel }), type: 'success' });
      }
    }

    const xpEarned = isLoss
      ? 15
      : Math.max(25, Math.min(180, Math.round((state.score / 18) * spec.xpMult) + (isDaily ? 40 : 15)));

    playTone(isLoss ? 'lose' : 'win');

    const summary = recordCompletedGame({
      gameId: 'math-challenge',
      gameTitle: game.title,
      category: game.category,
      mode: isDaily ? 'Daily Sprint' : `Sprint · Lv.${state.level}`,
      result: isLoss ? 'loss' : (passedStage ? 'win' : 'complete'),
      score: state.score,
      accuracy,
      xpEarned,
      durationSec: Math.max(1, state.duration - state.timeLeft),
      isDaily
    });
    summary.newlyUnlocked.forEach((ach) => {
      showToast({ message: `Achievement Unlocked: ${ach.title}`, type: 'info' });
    });
    if (typeof onFinish === 'function') onFinish();
    render();
    if (!isLoss) launchConfetti(container.querySelector('.math-result-card'));
  };

  const updateTypedDisplay = () => {
    const el = container.querySelector('#math-typed-val');
    if (el && state) {
      el.textContent = state.typedBuffer || '?';
    }
  };

  const evaluateAnswer = (pickedVal, choiceIndex = -1) => {
    if (!state || state.status !== 'playing' || state.lockedChoice !== null || state.typedState) return;
    const isCorrect = pickedVal === state.current.answer;

    state.lockedChoice = choiceIndex;
    if (inputMode === 'typed') {
      state.typedState = isCorrect ? 'correct' : 'wrong';
    }
    state.total += 1;

    if (isCorrect) {
      state.correct += 1;
      state.streak += 1;
      state.bestStreak = Math.max(state.bestStreak, state.streak);
      const mult = Math.min(4, 1 + Math.floor(state.streak / 3));
      const modeMult = inputMode === 'typed' ? 1.25 : 1;
      const lvMult = Math.round((70 + state.level * 12) * modeMult);
      state.score += lvMult * mult;
      playTone(state.streak >= 3 ? 'combo' : 'success');
    } else {
      state.streak = 0;
      state.mistakes += 1;
      state.timeLeft = Math.max(0, state.timeLeft - 4);
      state.lastPenaltyPop = true;
      playTone('error');
    }

    render();
    if (state.lastPenaltyPop) {
      state.lastPenaltyPop = false;
      popCalloutBadge(container.querySelector('#math-prompt-card'), '-4s!', 'danger');
    }

    flashTimeout = window.setTimeout(() => {
      if (!state || state.status !== 'playing') return;
      state.lockedChoice = null;
      state.typedState = '';
      state.typedBuffer = '';
      if (state.mistakes >= state.maxMistakes) {
        finishSprint('lost');
        return;
      }
      if (state.timeLeft <= 0) {
        finishSprint('won');
        return;
      }
      state.questionIndex += 1;
      state.current = createEquation(state.level);
      render();
    }, 280);
  };

  const submitAnswer = (pickedIndex) => {
    if (!state || state.status !== 'playing') return;
    const picked = state.current.options[pickedIndex];
    if (picked === undefined) return;
    evaluateAnswer(picked, pickedIndex);
  };

  const submitTyped = () => {
    if (!state || state.status !== 'playing' || !state.typedBuffer.length || state.typedState) return;
    evaluateAnswer(Number(state.typedBuffer), -1);
  };

  const handleNumpadAction = (key) => {
    if (!state || state.status !== 'playing' || state.typedState) return;
    if (key === 'del') {
      if (state.typedBuffer.length > 0) {
        state.typedBuffer = state.typedBuffer.slice(0, -1);
        playTone('tap');
        updateTypedDisplay();
      }
      return;
    }
    if (key === 'submit') {
      submitTyped();
      return;
    }
    if (/^\d$/.test(key) && state.typedBuffer.length < 5) {
      state.typedBuffer = state.typedBuffer === '0' ? key : `${state.typedBuffer}${key}`;
      playTone('tap');
      updateTypedDisplay();
    }
  };

  const handleKeydown = (e) => {
    if (!state || state.status !== 'playing') return;
    if (inputMode === 'typed') {
      if (/^\d$/.test(e.key)) {
        e.preventDefault();
        handleNumpadAction(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleNumpadAction('del');
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleNumpadAction('submit');
      }
      return;
    }
    if (['1', '2', '3', '4'].includes(e.key)) {
      e.preventDefault();
      submitAnswer(Number(e.key) - 1);
    }
  };

  const render = () => {
    const isId = getLanguage() === 'id';
    const accuracy = state.total > 0 ? Math.round((state.correct / state.total) * 100) : 100;

    if (state.status !== 'playing') {
      const won = state.status === 'won';
      const nextLv = won ? state.lastAdvance?.nextLevel : null;
      container.innerHTML = `
        <div class="bento-card math-result-card animate-pop" style="max-width:580px;margin-inline:auto;text-align:center;display:flex;flex-direction:column;align-items:center;gap:18px;">
          ${won ? getTrophyIllustrationSvg() : ''}
          <span class="badge ${won ? 'badge--purple' : 'badge--danger'}">${won ? (isId ? 'SPRINT SELESAI' : 'SPRINT COMPLETE') : (isId ? 'TERLALU BANYAK SALAH' : 'TOO MANY MISTAKES')} · Lv.${state.level}</span>
          <h1 class="section-h2">${won ? `${isId ? 'Skor' : 'Score'}: <span class="tabular-nums">${formatNumber(state.score)}</span>` : (isId ? 'Kesempatan Habis' : 'Out of Chances')}</h1>
          ${!won ? `<p style="color:var(--ink-secondary);">${isId ? `Mencapai ${state.mistakes}/${state.maxMistakes} kesalahan saat sprint 60 detik (Skor: ${formatNumber(state.score)}).` : `Reached ${state.mistakes}/${state.maxMistakes} mistakes during the 60s sprint (Score: ${formatNumber(state.score)}).`}</p>` : ''}
          <div class="grid-cards-3" style="width:100%;gap:12px;">
            <div class="stat-card"><span class="stat-card__label">${isId ? 'Benar' : 'Correct'}</span><span class="stat-card__value">${state.correct}/${state.total}</span></div>
            <div class="stat-card"><span class="stat-card__label">${isId ? 'Akurasi' : 'Accuracy'}</span><span class="stat-card__value">${accuracy}%</span></div>
            <div class="stat-card"><span class="stat-card__label">${isId ? 'Beruntun' : 'Best Streak'}</span><span class="stat-card__value">x${state.bestStreak}</span></div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;">
            ${nextLv ? renderNextLevelButton(nextLv, 'math-next-level') : ''}
            <button type="button" class="btn btn--primary" id="math-replay">${iconSvg('refresh', 16)}<span>${won ? (isId ? 'Main 60d Lagi' : 'Run Another 60s') : escapeHtml(t('play.tryAgain'))}</span></button>
            <a href="#/brain-training" class="btn btn--secondary">${isId ? 'Kembali ke Asah Otak' : 'Back to Brain Hub'}</a>
          </div>
        </div>
      `;
      container.querySelector('#math-next-level')?.addEventListener('click', () => {
        if (nextLv) {
          setGameLevel('math-challenge', nextLv);
          startSprint(nextLv);
        }
      });
      container.querySelector('#math-replay')?.addEventListener('click', () => startSprint(state.level));
      return;
    }

    const barPct = Math.round((state.timeLeft / state.duration) * 100);
    const barColor = state.timeLeft <= 10 ? 'var(--status-danger)' : state.timeLeft <= 20 ? 'var(--accent-yellow)' : 'var(--accent-teal)';
    const numpadKeys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'submit'];

    container.innerHTML = `
      <div class="math-arena">
        ${renderLevelBar('math-challenge', { activeLevel: state.level, compact: true })}

        <div class="difficulty-bar">
          <span class="difficulty-bar__label">${isId ? 'Mode Jawab' : 'Input Mode'}</span>
          <div class="difficulty-pills">
            <button type="button" class="difficulty-pill ${inputMode === 'choices' ? 'is-active' : ''}" data-math-mode="choices">${isId ? '4 Pilihan' : '4 Choices'}</button>
            <button type="button" class="difficulty-pill ${inputMode === 'typed' ? 'is-active' : ''}" data-math-mode="typed">${isId ? 'Ketik Angka (+25%)' : 'Keypad (+25%)'}</button>
          </div>
        </div>

        <div class="arena-hud-bar">
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
            <span class="badge badge--navy tabular-nums">${isId ? 'Skor' : 'Score'}: ${formatNumber(state.score)}</span>
            <span class="badge badge--yellow tabular-nums">${isId ? 'Beruntun' : 'Streak'}: x${state.streak}</span>
            <span class="badge ${state.mistakes >= 2 ? 'badge--danger' : 'badge--neutral'} tabular-nums">${isId ? 'Salah (-4d)' : 'Miss (-4s)'}: ${state.mistakes}/${state.maxMistakes}</span>
          </div>
          <span class="timer-badge" id="math-time-val">${formatTime(state.timeLeft)}</span>
        </div>

        <div class="xp-bar__track" style="height:12px;">
          <div id="math-bar-fill" style="height:100%;width:${barPct}%;background-color:${barColor};transition:width 300ms linear;border-radius:999px;"></div>
        </div>

        <div class="math-prompt-box" id="math-prompt-card" style="position:relative;">
          <span class="eyebrow">${isId ? 'Soal' : 'Question'} ${state.questionIndex}</span>
          <div class="math-equation" style="margin-top:12px;">${escapeHtml(state.current.prompt)}</div>
        </div>

        ${inputMode === 'typed' ? `
          <div class="math-typed-box">
            <div class="math-typed-display ${state.typedState ? `is-${state.typedState}` : ''}" id="math-typed-val" aria-live="polite">
              ${state.typedState === 'wrong' ? `${state.typedBuffer || '0'} → ${state.current.answer}` : (state.typedBuffer || '?')}
            </div>
            <div class="math-numpad">
              ${numpadKeys.map((k) => `
                <button
                  type="button"
                  class="math-numpad-btn ${k === 'submit' ? 'math-numpad-btn--submit' : ''}"
                  data-math-key="${k}"
                  ${state.typedState ? 'disabled' : ''}
                  aria-label="${k === 'del' ? 'Delete' : k === 'submit' ? 'Submit' : k}"
                >${k === 'del' ? '⌫' : k === 'submit' ? '✓' : k}</button>
              `).join('')}
            </div>
          </div>
        ` : `
          <div class="answer-grid-2x2 answer-grid-2x2--compact">
            ${state.current.options.map((opt, idx) => {
              let stateCls = '';
              if (state.lockedChoice !== null) {
                if (opt === state.current.answer) stateCls = 'is-correct';
                else if (idx === state.lockedChoice) stateCls = 'is-wrong';
              }
              return `
                <button type="button" class="answer-tile ${stateCls}" data-math-opt="${idx}" ${state.lockedChoice !== null ? 'disabled' : ''}>
                  <span class="keycap-hint">${idx + 1}</span>
                  <span class="tabular-nums" style="flex:1;text-align:center;font-size:1.4rem;">${opt}</span>
                </button>
              `;
            }).join('')}
          </div>
        `}
      </div>
    `;

    bindLevelBar(container, 'math-challenge', (picked) => startSprint(picked));

    container.querySelectorAll('[data-math-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextMode = btn.getAttribute('data-math-mode');
        if (!nextMode || nextMode === inputMode || state.lockedChoice !== null || state.typedState) return;
        inputMode = nextMode;
        state.typedBuffer = '';
        playTone('click');
        render();
      });
    });

    container.querySelectorAll('[data-math-opt]').forEach((btn) => {
      btn.addEventListener('click', () => submitAnswer(Number(btn.getAttribute('data-math-opt'))));
    });

    container.querySelectorAll('[data-math-key]').forEach((btn) => {
      btn.addEventListener('click', () => handleNumpadAction(btn.getAttribute('data-math-key')));
    });
  };

  startSprint(activeLevel);
  document.addEventListener('keydown', handleKeydown);

  return () => {
    clearTimers();
    document.removeEventListener('keydown', handleKeydown);
  };
}
