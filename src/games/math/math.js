import { getTrophyIllustrationSvg } from '../../components/game-art.js';
import { showToast } from '../../components/toast.js';
import { recordCompletedGame } from '../../services/guest.js';
import { escapeHtml, formatNumber, formatTime, iconSvg } from '../../utils/helpers.js';
import { playTone } from '../../utils/sound.js';

function createEquation(difficulty = 'medium') {
  const rand = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
  let prompt = '';
  let answer = 0;

  if (difficulty === 'easy') {
    const ops = ['+', '-'];
    const op = ops[rand(0, 1)];
    const a = rand(6, 38);
    const b = rand(4, 29);
    if (op === '+') {
      prompt = `${a} + ${b} = ?`;
      answer = a + b;
    } else {
      const hi = Math.max(a, b);
      const lo = Math.min(a, b);
      prompt = `${hi} - ${lo} = ?`;
      answer = hi - lo;
    }
  } else if (difficulty === 'hard') {
    const type = rand(0, 2);
    if (type === 0) {
      const a = rand(12, 24);
      const b = rand(6, 13);
      const c = rand(8, 25);
      prompt = `${a} × ${b} - ${c} = ?`;
      answer = a * b - c;
    } else if (type === 1) {
      const b = rand(4, 12);
      const q = rand(8, 24);
      const a = b * q;
      const c = rand(7, 25);
      prompt = `${a} ÷ ${b} + ${c} = ?`;
      answer = q + c;
    } else {
      const a = rand(11, 19);
      const b = rand(11, 16);
      prompt = `${a} × ${b} = ?`;
      answer = a * b;
    }
  } else {
    const type = rand(0, 2);
    if (type === 0) {
      const a = rand(7, 16);
      const b = rand(4, 9);
      prompt = `${a} × ${b} = ?`;
      answer = a * b;
    } else if (type === 1) {
      const a = rand(24, 85);
      const b = rand(15, 65);
      prompt = `${a} + ${b} = ?`;
      answer = a + b;
    } else {
      const a = rand(65, 130);
      const b = rand(18, 54);
      prompt = `${a} - ${b} = ?`;
      answer = a - b;
    }
  }

  const optionsSet = new Set([answer]);
  while (optionsSet.size < 4) {
    const delta = rand(1, 12) * (Math.random() < 0.5 ? -1 : 1);
    const candidate = answer + delta;
    if (candidate >= 0) optionsSet.add(candidate);
  }
  const options = Array.from(optionsSet).sort(() => Math.random() - 0.5);
  return { prompt, answer, options };
}

export function mountMathChallenge(container, { game, isDaily = false, shellControl = null, onFinish } = {}) {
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

  const startSprint = (difficulty = 'medium') => {
    clearTimers();
    shellControl?.markFinished?.(false);
    state = {
      difficulty,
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
      current: createEquation(difficulty),
      lockedChoice: null,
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
    const accuracy = state.total > 0 ? Math.round((state.correct / state.total) * 100) : 0;
    const xpEarned = isLoss
      ? 15
      : Math.max(25, Math.min(130, Math.round(state.score / 18) + (isDaily ? 40 : 15)));

    playTone(isLoss ? 'error' : 'win');

    const summary = recordCompletedGame({
      gameId: 'math-challenge',
      gameTitle: game.title,
      category: game.category,
      mode: isDaily ? 'Daily Sprint' : `Sprint (${state.difficulty})`,
      result: isLoss ? 'loss' : (state.score >= 300 ? 'win' : 'complete'),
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
  };

  const submitAnswer = (pickedIndex) => {
    if (!state || state.status !== 'playing' || state.lockedChoice !== null) return;
    const picked = state.current.options[pickedIndex];
    if (picked === undefined) return;

    state.lockedChoice = pickedIndex;
    state.total += 1;

    if (picked === state.current.answer) {
      state.correct += 1;
      state.streak += 1;
      state.bestStreak = Math.max(state.bestStreak, state.streak);
      const mult = Math.min(4, 1 + Math.floor(state.streak / 3));
      const diffMult = state.difficulty === 'hard' ? 140 : state.difficulty === 'medium' ? 100 : 75;
      state.score += diffMult * mult;
      playTone('success');
    } else {
      state.streak = 0;
      state.mistakes += 1;
      playTone('error');
    }

    render();
    flashTimeout = window.setTimeout(() => {
      if (!state || state.status !== 'playing') return;
      state.lockedChoice = null;
      if (state.mistakes >= state.maxMistakes) {
        finishSprint('lost');
        return;
      }
      state.questionIndex += 1;
      state.current = createEquation(state.difficulty);
      render();
    }, 260);
  };

  const handleKeydown = (e) => {
    if (!state || state.status !== 'playing') return;
    if (['1', '2', '3', '4'].includes(e.key)) {
      e.preventDefault();
      submitAnswer(Number(e.key) - 1);
    }
  };

  const render = () => {
    const accuracy = state.total > 0 ? Math.round((state.correct / state.total) * 100) : 100;

    if (state.status !== 'playing') {
      const won = state.status === 'won';
      container.innerHTML = `
        <div class="bento-card" style="max-width:580px;margin-inline:auto;text-align:center;display:flex;flex-direction:column;align-items:center;gap:18px;">
          ${won ? getTrophyIllustrationSvg() : ''}
          <span class="badge ${won ? 'badge--purple' : 'badge--danger'}">${won ? 'SPRINT COMPLETE' : 'TOO MANY MISTAKES'}</span>
          <h1 class="section-h2">${won ? `Score: <span class="tabular-nums">${formatNumber(state.score)}</span>` : 'Out of Chances'}</h1>
          ${!won ? `<p style="color:var(--ink-secondary);">Reached ${state.mistakes}/${state.maxMistakes} mistakes during the 60s sprint (Score: ${formatNumber(state.score)}).</p>` : ''}
          <div class="grid-cards-3" style="width:100%;gap:12px;">
            <div class="stat-card"><span class="stat-card__label">Correct</span><span class="stat-card__value">${state.correct}/${state.total}</span></div>
            <div class="stat-card"><span class="stat-card__label">Accuracy</span><span class="stat-card__value">${accuracy}%</span></div>
            <div class="stat-card"><span class="stat-card__label">Best Streak</span><span class="stat-card__value">x${state.bestStreak}</span></div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;">
            <button type="button" class="btn btn--primary" id="math-replay">${iconSvg('refresh', 16)}<span>${won ? 'Run Another 60s' : 'Try Again'}</span></button>
            <a href="#/brain-training" class="btn btn--secondary">Back to Brain Hub</a>
          </div>
        </div>
      `;
      container.querySelector('#math-replay')?.addEventListener('click', () => startSprint(state.difficulty));
      return;
    }

    const barPct = Math.round((state.timeLeft / state.duration) * 100);
    const barColor = state.timeLeft <= 10 ? 'var(--status-danger)' : state.timeLeft <= 20 ? 'var(--accent-yellow)' : 'var(--accent-teal)';

    container.innerHTML = `
      <div class="math-arena">
        <div class="arena-hud-bar">
          <div style="display:flex;gap:8px;">
            ${['easy', 'medium', 'hard'].map((d) => `
              <button type="button" class="btn btn--sm ${state.difficulty === d ? 'btn--primary' : 'btn--secondary'}" data-math-diff="${d}" style="text-transform:capitalize;">
                ${d}
              </button>
            `).join('')}
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
            <span class="badge badge--navy tabular-nums">Score: ${formatNumber(state.score)}</span>
            <span class="badge badge--yellow tabular-nums">Streak: x${state.streak}</span>
            <span class="badge ${state.mistakes >= 2 ? 'badge--danger' : 'badge--neutral'} tabular-nums">Mistakes: ${state.mistakes}/${state.maxMistakes}</span>
            <span class="timer-badge" id="math-time-val">${formatTime(state.timeLeft)}</span>
          </div>
        </div>

        <div class="xp-bar__track" style="height:12px;">
          <div id="math-bar-fill" style="height:100%;width:${barPct}%;background-color:${barColor};transition:width 300ms linear;border-radius:999px;"></div>
        </div>

        <div class="math-prompt-box">
          <span class="eyebrow">Question ${state.questionIndex}</span>
          <div class="math-equation" style="margin-top:12px;">${escapeHtml(state.current.prompt)}</div>
        </div>

        <div class="answer-grid-2x2">
          ${state.current.options.map((opt, idx) => {
            let stateCls = '';
            if (state.lockedChoice !== null) {
              if (opt === state.current.answer) stateCls = 'is-correct';
              else if (idx === state.lockedChoice) stateCls = 'is-wrong';
            }
            return `
              <button type="button" class="answer-tile ${stateCls}" data-math-opt="${idx}" ${state.lockedChoice !== null ? 'disabled' : ''}>
                <span class="keycap-hint">${idx + 1}</span>
                <span class="tabular-nums" style="flex:1;text-align:center;font-size:1.5rem;">${opt}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;

    container.querySelectorAll('[data-math-diff]').forEach((btn) => {
      btn.addEventListener('click', () => startSprint(btn.getAttribute('data-math-diff')));
    });

    container.querySelectorAll('[data-math-opt]').forEach((btn) => {
      btn.addEventListener('click', () => submitAnswer(Number(btn.getAttribute('data-math-opt'))));
    });
  };

  startSprint('medium');
  document.addEventListener('keydown', handleKeydown);

  return () => {
    clearTimers();
    document.removeEventListener('keydown', handleKeydown);
  };
}
