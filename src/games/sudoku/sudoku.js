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
import { launchConfetti } from '../../utils/fx.js';
import { escapeHtml, formatTime, iconSvg } from '../../utils/helpers.js';
import { playTone } from '../../utils/sound.js';
import { evaluateCompletedUnits, generateUniqueSudoku } from './sudoku-engine.js';

export function mountSudokuGame(container, { game, isDaily = false, shellControl = null, onFinish, presetPuzzle = null } = {}) {
  let activeLevel = getGameLevelState('sudoku').currentLevel;
  let state = null;
  let timerInterval = null;
  let feedbackTimeout = null;
  let lastRenderedAnimSeq = 0;
  let lastPaused = null;

  shellControl?.hideTimer?.();

  const clearFeedbackTimer = () => {
    if (feedbackTimeout) window.clearTimeout(feedbackTimeout);
    feedbackTimeout = null;
  };

  const initGame = (levelOrPuzzle = activeLevel, customPuzzle = null) => {
    clearFeedbackTimer();
    lastRenderedAnimSeq = 0;
    lastPaused = null;
    container.innerHTML = '';
    const numericLevel = typeof levelOrPuzzle === 'number' ? levelOrPuzzle : activeLevel;
    activeLevel = numericLevel;
    const { initial, solution } = customPuzzle
      ? {
          initial: customPuzzle.initial.map((r) => [...r]),
          solution: customPuzzle.solution.map((r) => [...r])
        }
      : generateUniqueSudoku(activeLevel);

    shellControl?.markFinished?.(false);
    state = {
      level: activeLevel,
      initial,
      solution,
      grid: initial.map((row) => [...row]),
      notes: Array.from({ length: 9 }, () => Array.from({ length: 9 }, () => new Set())),
      selected: { row: 0, col: 0 },
      notesMode: false,
      mistakes: 0,
      maxMistakes: 3,
      hintsLeft: 3,
      paused: false,
      seconds: 0,
      status: 'playing', // playing | won | lost
      undoStack: [],
      redoStack: [],
      lastAdvance: null,
      feedback: {
        kind: 'idle', // 'idle' | 'correct' | 'wrong' | 'complete'
        message: t('sudoku.feedbackReady'),
        cellKey: null,
        completedCells: new Set(),
        errorUnitCells: new Set(),
        animSeq: 0
      }
    };
    render();
  };

  const snapshot = () => ({
    grid: state.grid.map((r) => [...r]),
    notes: state.notes.map((row) => row.map((set) => new Set(set)))
  });

  const restoreSnapshot = (snap) => {
    state.grid = snap.grid.map((r) => [...r]);
    state.notes = snap.notes.map((row) => row.map((set) => new Set(set)));
  };

  const isCellGiven = (r, c) => state.initial[r][c] !== 0;

  const countRemaining = (digit) => {
    let placed = 0;
    for (let r = 0; r < 9; r += 1) {
      for (let c = 0; c < 9; c += 1) {
        if (state.grid[r][c] === digit && state.solution[r][c] === digit) placed += 1;
      }
    }
    return Math.max(0, 9 - placed);
  };

  const checkSolved = () => {
    for (let r = 0; r < 9; r += 1) {
      for (let c = 0; c < 9; c += 1) {
        if (state.grid[r][c] !== state.solution[r][c]) return false;
      }
    }
    return true;
  };

  const scheduleReactionClear = () => {
    clearFeedbackTimer();
    feedbackTimeout = window.setTimeout(() => {
      if (!state || state.status !== 'playing') return;
      state.feedback.cellKey = null;
      state.feedback.completedCells = new Set();
      state.feedback.errorUnitCells = new Set();
      render();
    }, 1150);
  };

  const unitLabelText = (units) => {
    if (units.length >= 2) return t('sudoku.unitMulti', { count: units.length });
    if (units[0] === 'row') return t('sudoku.unitRow');
    if (units[0] === 'col') return t('sudoku.unitCol');
    return t('sudoku.unitBox');
  };

  const unitErrorText = (units) => {
    const isId = getLanguage() === 'id';
    if (units.includes('row') && units.includes('col')) {
      return isId ? 'Baris & kolom terisi, tapi masih ada angka yang salah!' : 'Row & column filled, but contain a mistake!';
    }
    if (units.includes('row')) {
      return isId ? 'Baris terisi penuh, tapi masih ada angka yang salah!' : 'Row is filled, but contains a wrong digit!';
    }
    if (units.includes('col')) {
      return isId ? 'Kolom terisi penuh, tapi masih ada angka yang salah!' : 'Column is filled, but contains a wrong digit!';
    }
    return isId ? 'Kotak 3×3 terisi penuh, tapi masih ada angka yang salah!' : '3×3 Box is filled, but contains a wrong digit!';
  };

  const placeDigit = (digit, { forceValue = false, fromHint = false } = {}) => {
    if (state.status !== 'playing' || state.paused) return;
    const { row, col } = state.selected;
    if (isCellGiven(row, col)) return;

    if (state.notesMode && !forceValue) {
      if (state.grid[row][col] !== 0) return;
      state.undoStack.push(snapshot());
      state.redoStack = [];
      if (state.notes[row][col].has(digit)) {
        state.notes[row][col].delete(digit);
      } else {
        state.notes[row][col].add(digit);
      }
      state.feedback = {
        kind: 'idle',
        message: t('sudoku.feedbackNote', { digit }),
        cellKey: null,
        completedCells: new Set(),
        errorUnitCells: new Set(),
        animSeq: state.feedback?.animSeq || 0
      };
      playTone('tap');
      render();
      return;
    }

    if (state.grid[row][col] === digit) return;

    state.undoStack.push(snapshot());
    state.redoStack = [];
    state.notes[row][col].clear();
    state.grid[row][col] = digit;

    const unitEval = evaluateCompletedUnits(state.grid, state.solution, row, col);

    if (digit !== state.solution[row][col]) {
      state.mistakes += 1;
      playTone(state.mistakes >= state.maxMistakes ? 'lose' : 'error');

      const hasUnitErr = unitEval.errorUnits.length > 0;
      state.feedback = {
        kind: 'wrong',
        message: hasUnitErr
          ? unitErrorText(unitEval.errorUnits)
          : t('sudoku.feedbackWrong', { digit, count: state.mistakes, max: state.maxMistakes }),
        cellKey: `${row}-${col}`,
        completedCells: new Set(),
        errorUnitCells: unitEval.errorUnitCells,
        animSeq: (state.feedback?.animSeq || 0) + 1
      };

      if (hasUnitErr) {
        showToast({ message: state.feedback.message, type: 'warning' });
      }

      if (state.mistakes >= state.maxMistakes) {
        state.status = 'lost';
        clearFeedbackTimer();
        shellControl?.markFinished?.(true);
        recordCompletedGame({
          gameId: 'sudoku',
          gameTitle: game.title,
          category: game.category,
          mode: `Solo · Lv.${state.level}`,
          result: 'loss',
          score: 0,
          xpEarned: 15,
          durationSec: state.seconds,
          isDaily
        });
        if (typeof onFinish === 'function') onFinish();
      } else {
        scheduleReactionClear();
      }
      render();
      return;
    }

    // Correct digit placed! Clear matching pencil notes in row, col, and 3x3 box
    const boxR = Math.floor(row / 3) * 3;
    const boxC = Math.floor(col / 3) * 3;
    for (let i = 0; i < 9; i += 1) {
      state.notes[row][i].delete(digit);
      state.notes[i][col].delete(digit);
    }
    for (let r = boxR; r < boxR + 3; r += 1) {
      for (let c = boxC; c < boxC + 3; c += 1) {
        state.notes[r][c].delete(digit);
      }
    }

    const completedAnyUnit = unitEval.validUnits.length > 0;
    if (completedAnyUnit) {
      const unitMsg = unitLabelText(unitEval.validUnits);
      state.feedback = {
        kind: 'complete',
        message: unitMsg,
        cellKey: `${row}-${col}`,
        completedCells: unitEval.completedCells,
        errorUnitCells: new Set(),
        animSeq: (state.feedback?.animSeq || 0) + 1
      };
      playTone('rowComplete');
      showToast({ message: unitMsg, type: 'success' });
    } else {
      state.feedback = {
        kind: 'correct',
        message: fromHint ? t('sudoku.feedbackHint') : t('sudoku.feedbackCorrect', { digit }),
        cellKey: `${row}-${col}`,
        completedCells: new Set(),
        errorUnitCells: new Set(),
        animSeq: (state.feedback?.animSeq || 0) + 1
      };
      playTone('success');
    }

    if (checkSolved()) {
      state.status = 'won';
      clearFeedbackTimer();
      shellControl?.markFinished?.(true);
      playTone('win');
      const spec = getLevelSpec(state.level);
      const adv = advanceGameLevelOnWin('sudoku', state.level);
      state.lastAdvance = adv;
      if (adv.newlyUnlocked) {
        showToast({ message: t('level.unlockedToast', { level: adv.unlockedLevel }), type: 'success' });
      }
      const xpEarned = Math.round(game.xpBase * spec.xpMult) + Math.max(0, 3 - state.mistakes) * 10;
      const score = Math.max(250, Math.round((1200 - state.seconds * 2 - state.mistakes * 120) * spec.xpMult));

      const summary = recordCompletedGame({
        gameId: 'sudoku',
        gameTitle: game.title,
        category: game.category,
        mode: `Solo · Lv.${state.level}`,
        result: 'win',
        score,
        xpEarned,
        durationSec: state.seconds,
        isDaily
      });
      summary.newlyUnlocked.forEach((ach) => {
        showToast({ message: `Achievement Unlocked: ${ach.title}`, type: 'info' });
      });
      if (typeof onFinish === 'function') onFinish();
    } else {
      scheduleReactionClear();
    }

    render();
    if (state.status === 'won') {
      launchConfetti(container.querySelector('.sudoku-result-card'));
    }
  };

  const eraseCell = () => {
    if (state.status !== 'playing' || state.paused) return;
    const { row, col } = state.selected;
    if (isCellGiven(row, col)) return;
    if (state.grid[row][col] === 0 && state.notes[row][col].size === 0) return;

    state.undoStack.push(snapshot());
    state.redoStack = [];
    state.grid[row][col] = 0;
    state.notes[row][col].clear();
    state.feedback = {
      kind: 'idle',
      message: t('sudoku.feedbackReady'),
      cellKey: null,
      completedCells: new Set(),
      errorUnitCells: new Set(),
      animSeq: state.feedback?.animSeq || 0
    };
    playTone('erase');
    render();
  };

  const useHint = () => {
    if (state.status !== 'playing' || state.paused || state.hintsLeft <= 0) return;
    let target = state.selected;
    if (state.grid[target.row][target.col] === state.solution[target.row][target.col]) {
      const empties = [];
      for (let r = 0; r < 9; r += 1) {
        for (let c = 0; c < 9; c += 1) {
          if (state.grid[r][c] !== state.solution[r][c]) empties.push({ row: r, col: c });
        }
      }
      if (!empties.length) return;
      target = empties[Math.floor(Math.random() * empties.length)];
    }

    state.selected = target;
    state.hintsLeft -= 1;
    placeDigit(state.solution[target.row][target.col], { forceValue: true, fromHint: true });
    showToast({ message: t('sudoku.feedbackHint'), type: 'info' });
  };

  const handleKeydown = (e) => {
    if (!state || state.status !== 'playing') return;
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target?.tagName)) return;

    if (e.key >= '1' && e.key <= '9') {
      e.preventDefault();
      placeDigit(Number(e.key));
    } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
      e.preventDefault();
      eraseCell();
    } else if (e.key.toLowerCase() === 'n') {
      e.preventDefault();
      state.notesMode = !state.notesMode;
      render();
    } else if (e.key.toLowerCase() === 'p') {
      e.preventDefault();
      state.paused = !state.paused;
      if (state.paused) shellControl?.pauseTimer?.();
      else shellControl?.resumeTimer?.();
      render();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      state.selected.row = (state.selected.row + 8) % 9;
      render();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      state.selected.row = (state.selected.row + 1) % 9;
      render();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      state.selected.col = (state.selected.col + 8) % 9;
      render();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      state.selected.col = (state.selected.col + 1) % 9;
      render();
    }
  };

  const render = () => {
    const isId = getLanguage() === 'id';
    if (state.status !== 'playing') {
      const won = state.status === 'won';
      const nextLv = won ? state.lastAdvance?.nextLevel : null;
      container.innerHTML = `
        <div class="bento-card sudoku-result-card animate-pop" style="max-width:560px;margin-inline:auto;text-align:center;display:flex;flex-direction:column;align-items:center;gap:18px;">
          ${won ? getTrophyIllustrationSvg() : ''}
          <span class="badge ${won ? 'badge--teal' : 'badge--danger'}">${won ? (isId ? 'PUZZLE SELESAI' : 'PUZZLE SOLVED') : (isId ? 'TERLALU BANYAK SALAH' : 'TOO MANY MISTAKES')}</span>
          <h1 class="section-h2">${won ? escapeHtml(t('sudoku.solvedTitle', { level: state.level })) : escapeHtml(t('sudoku.failedTitle'))}</h1>
          <p style="color:var(--ink-secondary);">
            ${won
              ? (isId
                  ? `Menyelesaikan Sudoku Lv.${state.level} dalam ${formatTime(state.seconds)} dengan ${state.mistakes} kesalahan.`
                  : `Solved Level ${state.level} 9×9 grid in ${formatTime(state.seconds)} with ${state.mistakes} mistake${state.mistakes === 1 ? '' : 's'}.`)
              : (isId
                  ? 'Kamu mencapai 3 kesalahan di papan ini. Coba papan baru atau turun ke Level Mudah.'
                  : 'You reached 3 mistakes on this grid. Try a fresh board or switch to an easier level.')}
          </p>
          <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;">
            ${nextLv ? renderNextLevelButton(nextLv, 'sudoku-next-level') : ''}
            <button type="button" class="btn btn--primary" id="sudoku-replay">${iconSvg('refresh', 16)}<span>${escapeHtml(t('sudoku.newPuzzle', { level: state.level }))}</span></button>
            <a href="#/games" class="btn btn--secondary">${escapeHtml(t('play.backToGames'))}</a>
          </div>
        </div>
      `;
      container.querySelector('#sudoku-next-level')?.addEventListener('click', () => {
        if (nextLv) {
          setGameLevel('sudoku', nextLv);
          activeLevel = nextLv;
          initGame(nextLv);
        }
      });
      container.querySelector('#sudoku-replay')?.addEventListener('click', () => initGame(state.level));
      return;
    }

    let root = container.querySelector('#sudoku-root');
    if (!root) {
      const cellsShell = [];
      for (let r = 0; r < 9; r += 1) {
        for (let c = 0; c < 9; c += 1) {
          cellsShell.push(`<button type="button" class="sudoku-cell" data-row="${r}" data-col="${c}"></button>`);
        }
      }
      const padShell = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `
        <button type="button" class="sudoku-pad-btn" data-pad-digit="${d}">
          <span>${d}</span>
          <span class="sudoku-pad-btn__rem"></span>
        </button>
      `).join('');

      container.innerHTML = `
        <div class="arena-split arena-split--sudoku" id="sudoku-root">
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div class="arena-hud-bar" style="gap:8px;padding:8px 10px;">
              <div style="flex:1 1 210px;">
                ${renderLevelBar('sudoku', { activeLevel: state.level, compact: true })}
              </div>
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <span id="sudoku-mistakes-badge" class="badge badge--neutral tabular-nums" style="font-size:0.74rem;padding:4px 8px;"></span>
                <span class="timer-badge" id="sudoku-timer" style="padding:4px 8px;font-size:0.8rem;">${iconSvg('clock', 13)} <span id="sudoku-time-val">${formatTime(state.seconds)}</span></span>
                <button type="button" class="btn btn--secondary btn--sm" id="sudoku-pause-btn" style="padding:0 10px;min-height:30px;font-size:0.78rem;">
                  <span id="sudoku-pause-icon" style="display:inline-flex;">${iconSvg(state.paused ? 'play' : 'pause', 13)}</span>
                  <span id="sudoku-pause-label"></span>
                </button>
              </div>
            </div>

            <div class="sudoku-wrap" id="sudoku-wrap-root">
              <div id="sudoku-feedback-bar" class="sudoku-feedback-bar" role="status" aria-live="polite">
                <span id="sudoku-fb-glyph" aria-hidden="true"></span>
                <span id="sudoku-fb-msg"></span>
              </div>

              <div class="sudoku-grid" id="sudoku-grid-root" role="grid" aria-label="9 by 9 Sudoku board">
                ${cellsShell.join('')}
              </div>
            </div>
          </div>

          <aside class="arena-panel">
            <div>
              <p class="eyebrow" style="margin-bottom:10px;">${escapeHtml(t('sudoku.tools'))}</p>
              <div class="sudoku-tools-row">
                <button type="button" class="sudoku-tool-btn" id="sudoku-undo">
                  ${iconSvg('undo', 16)}<span>${escapeHtml(t('sudoku.undo'))}</span>
                </button>
                <button type="button" class="sudoku-tool-btn" id="sudoku-redo">
                  ${iconSvg('redo', 16)}<span>${escapeHtml(t('sudoku.redo'))}</span>
                </button>
                <button type="button" class="sudoku-tool-btn" id="sudoku-erase">
                  ${iconSvg('erase', 16)}<span>${escapeHtml(t('sudoku.erase'))}</span>
                </button>
                <button type="button" class="sudoku-tool-btn" id="sudoku-notes">
                  ${iconSvg('pencil', 16)}<span id="sudoku-notes-label"></span>
                </button>
                <button type="button" class="sudoku-tool-btn" id="sudoku-hint">
                  ${iconSvg('bulb', 16)}<span id="sudoku-hint-label"></span>
                </button>
              </div>
            </div>

            <div>
              <p class="eyebrow" style="margin-bottom:10px;">${escapeHtml(t('sudoku.numPad'))}</p>
              <div class="sudoku-pad" id="sudoku-pad-root">${padShell}</div>
            </div>

            <button type="button" class="btn btn--secondary btn--full" id="sudoku-restart">
              ${iconSvg('refresh', 16)}
              <span>${escapeHtml(t('sudoku.newPuzzle', { level: state.level }))}</span>
            </button>
          </aside>
        </div>
      `;

      root = container.querySelector('#sudoku-root');

      bindLevelBar(container, 'sudoku', (picked) => {
        activeLevel = picked;
        initGame(picked);
      });

      root.querySelector('#sudoku-grid-root')?.addEventListener('click', (e) => {
        const cellBtn = e.target.closest('.sudoku-cell');
        if (!cellBtn) return;
        state.selected = {
          row: Number(cellBtn.getAttribute('data-row')),
          col: Number(cellBtn.getAttribute('data-col'))
        };
        playTone('tap');
        render();
      });

      root.querySelector('#sudoku-pad-root')?.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-pad-digit]');
        if (!btn || btn.disabled) return;
        placeDigit(Number(btn.getAttribute('data-pad-digit')));
      });

      root.querySelector('#sudoku-undo')?.addEventListener('click', () => {
        if (!state.undoStack.length || state.paused) return;
        state.redoStack.push(snapshot());
        restoreSnapshot(state.undoStack.pop());
        state.feedback = {
          kind: 'idle',
          message: t('sudoku.feedbackReady'),
          cellKey: null,
          completedCells: new Set(),
          errorUnitCells: new Set(),
          animSeq: state.feedback?.animSeq || 0
        };
        playTone('tap');
        render();
      });

      root.querySelector('#sudoku-redo')?.addEventListener('click', () => {
        if (!state.redoStack.length || state.paused) return;
        state.undoStack.push(snapshot());
        restoreSnapshot(state.redoStack.pop());
        state.feedback = {
          kind: 'idle',
          message: t('sudoku.feedbackReady'),
          cellKey: null,
          completedCells: new Set(),
          errorUnitCells: new Set(),
          animSeq: state.feedback?.animSeq || 0
        };
        playTone('tap');
        render();
      });

      root.querySelector('#sudoku-erase')?.addEventListener('click', eraseCell);
      root.querySelector('#sudoku-notes')?.addEventListener('click', () => {
        state.notesMode = !state.notesMode;
        playTone('tap');
        render();
      });
      root.querySelector('#sudoku-hint')?.addEventListener('click', useHint);
      root.querySelector('#sudoku-pause-btn')?.addEventListener('click', () => {
        state.paused = !state.paused;
        if (state.paused) shellControl?.pauseTimer?.();
        else shellControl?.resumeTimer?.();
        render();
      });
      root.querySelector('#sudoku-restart')?.addEventListener('click', () => initGame(state.level));
    }

    const sel = state.selected;
    const selectedVal = state.grid[sel.row][sel.col];
    const selBoxR = Math.floor(sel.row / 3);
    const selBoxC = Math.floor(sel.col / 3);
    const fb = state.feedback;
    const gridEl = root.querySelector('#sudoku-grid-root');
    const animChanged = fb.animSeq !== lastRenderedAnimSeq;

    if (animChanged && gridEl) {
      const prevAnimCells = gridEl.querySelectorAll('.is-just-correct, .is-just-wrong, .is-unit-complete, .is-unit-error');
      if (prevAnimCells.length) {
        prevAnimCells.forEach((el) => {
          el.classList.remove('is-just-correct', 'is-just-wrong', 'is-unit-complete', 'is-unit-error');
        });
        void gridEl.offsetWidth;
      }
    }

    gridEl?.querySelectorAll('.sudoku-cell').forEach((cellBtn) => {
      const r = Number(cellBtn.getAttribute('data-row'));
      const c = Number(cellBtn.getAttribute('data-col'));
      const key = `${r}-${c}`;
      const val = state.grid[r][c];
      const given = isCellGiven(r, c);
      const isSelected = r === sel.row && c === sel.col;
      const isPeer = !isSelected && (
        r === sel.row
        || c === sel.col
        || (Math.floor(r / 3) === selBoxR && Math.floor(c / 3) === selBoxC)
      );
      const isSameDigit = !isSelected && selectedVal !== 0 && val === selectedVal;
      const isError = val !== 0 && val !== state.solution[r][c];
      const isVerifiedUser = !given && val !== 0 && val === state.solution[r][c];
      const isJustCorrect = fb.cellKey === key && (fb.kind === 'correct' || fb.kind === 'complete');
      const isJustWrong = fb.cellKey === key && fb.kind === 'wrong';
      const isUnitComplete = fb.completedCells.has(key);
      const isUnitError = fb.errorUnitCells.has(key);

      let contentKey = 'e';
      if (val !== 0) {
        contentKey = `v:${val}`;
      } else if (state.notes[r][c].size > 0) {
        contentKey = `n:${[...state.notes[r][c]].sort().join(',')}`;
      }

      if (cellBtn.dataset.contentKey !== contentKey) {
        cellBtn.dataset.contentKey = contentKey;
        if (val !== 0) {
          cellBtn.textContent = String(val);
        } else if (state.notes[r][c].size > 0) {
          cellBtn.innerHTML = `<div class="sudoku-notes-grid">${[1, 2, 3, 4, 5, 6, 7, 8, 9]
            .map((n) => `<span>${state.notes[r][c].has(n) ? n : ''}</span>`)
            .join('')}</div>`;
        } else {
          cellBtn.textContent = '';
        }
      }

      const nextClasses = [
        'sudoku-cell',
        given ? 'is-given' : '',
        isVerifiedUser ? 'is-verified-user' : '',
        isPeer ? 'is-peer' : '',
        isSameDigit ? 'is-same-digit' : '',
        isSelected ? 'is-selected' : '',
        isJustCorrect ? 'is-just-correct' : '',
        isError ? 'is-error' : '',
        isJustWrong ? 'is-just-wrong' : '',
        isUnitComplete ? 'is-unit-complete' : '',
        isUnitError ? 'is-unit-error' : ''
      ].filter(Boolean).join(' ');

      if (cellBtn.className !== nextClasses) {
        cellBtn.className = nextClasses;
      }

      const nextAria = `Row ${r + 1} Column ${c + 1}${val ? `, value ${val}` : ', empty'}`;
      if (cellBtn.getAttribute('aria-label') !== nextAria) {
        cellBtn.setAttribute('aria-label', nextAria);
      }
    });

    lastRenderedAnimSeq = fb.animSeq;

    const fbBarClass = fb.kind === 'complete'
      ? 'is-complete'
      : fb.kind === 'correct'
        ? 'is-correct'
        : fb.kind === 'wrong'
          ? 'is-wrong'
          : '';
    const fbGlyph = fb.kind === 'complete' ? '✨' : fb.kind === 'correct' ? '✓' : fb.kind === 'wrong' ? '✕' : '•';

    const fbBarEl = root.querySelector('#sudoku-feedback-bar');
    if (fbBarEl) {
      const nextFbClass = `sudoku-feedback-bar ${fbBarClass}`.trim();
      if (fbBarEl.className !== nextFbClass) fbBarEl.className = nextFbClass;
      const glyphEl = fbBarEl.querySelector('#sudoku-fb-glyph');
      const msgEl = fbBarEl.querySelector('#sudoku-fb-msg');
      if (glyphEl && glyphEl.textContent !== fbGlyph) glyphEl.textContent = fbGlyph;
      if (msgEl && msgEl.textContent !== fb.message) msgEl.textContent = fb.message;
    }

    const mistakesEl = root.querySelector('#sudoku-mistakes-badge');
    if (mistakesEl) {
      mistakesEl.className = `badge ${state.mistakes >= 2 ? 'badge--danger' : 'badge--neutral'} tabular-nums`;
      mistakesEl.textContent = t('sudoku.mistakes', { count: state.mistakes, max: state.maxMistakes });
    }

    const timeValEl = root.querySelector('#sudoku-time-val');
    if (timeValEl) timeValEl.textContent = formatTime(state.seconds);

    if (lastPaused !== state.paused) {
      const pauseIconEl = root.querySelector('#sudoku-pause-icon');
      if (pauseIconEl) pauseIconEl.innerHTML = iconSvg(state.paused ? 'play' : 'pause', 13);
      lastPaused = state.paused;
    }
    const pauseLabelEl = root.querySelector('#sudoku-pause-label');
    if (pauseLabelEl) {
      pauseLabelEl.textContent = state.paused ? t('sudoku.resume') : t('sudoku.pause');
    }

    const wrapEl = root.querySelector('#sudoku-wrap-root');
    const existingCover = wrapEl?.querySelector('.sudoku-pause-cover');
    if (state.paused) {
      if (!existingCover && wrapEl) {
        const cover = document.createElement('div');
        cover.className = 'sudoku-pause-cover';
        cover.innerHTML = `
          <span class="badge badge--purple">${isId ? 'Game Dijeda' : 'Game Paused'}</span>
          <h2 class="section-h2">${escapeHtml(t('sudoku.pausedTitle'))}</h2>
          <p id="sudoku-pause-stats" class="tabular-nums" style="color:var(--ink-secondary);">${formatTime(state.seconds)} · ${escapeHtml(t('sudoku.mistakes', { count: state.mistakes, max: state.maxMistakes }))}</p>
          <div style="display:flex;gap:12px;">
            <button type="button" class="btn btn--primary" id="sudoku-resume-overlay">${iconSvg('play', 16)}<span>${escapeHtml(t('sudoku.resumeBtn'))}</span></button>
            <button type="button" class="btn btn--secondary" id="sudoku-restart-overlay">${escapeHtml(t('play.restart'))}</button>
          </div>
        `;
        cover.querySelector('#sudoku-resume-overlay')?.addEventListener('click', () => {
          state.paused = false;
          shellControl?.resumeTimer?.();
          render();
        });
        cover.querySelector('#sudoku-restart-overlay')?.addEventListener('click', () => initGame(state.level));
        wrapEl.appendChild(cover);
      } else if (existingCover) {
        const statsEl = existingCover.querySelector('#sudoku-pause-stats');
        if (statsEl) statsEl.textContent = `${formatTime(state.seconds)} · ${t('sudoku.mistakes', { count: state.mistakes, max: state.maxMistakes })}`;
      }
    } else if (existingCover) {
      existingCover.remove();
    }

    const undoBtn = root.querySelector('#sudoku-undo');
    if (undoBtn) undoBtn.disabled = state.undoStack.length === 0;
    const redoBtn = root.querySelector('#sudoku-redo');
    if (redoBtn) redoBtn.disabled = state.redoStack.length === 0;

    const notesBtn = root.querySelector('#sudoku-notes');
    if (notesBtn) {
      notesBtn.classList.toggle('is-active', state.notesMode);
      notesBtn.setAttribute('aria-pressed', state.notesMode ? 'true' : 'false');
      const notesLabel = notesBtn.querySelector('#sudoku-notes-label');
      if (notesLabel) notesLabel.textContent = state.notesMode ? t('sudoku.notesOn') : t('sudoku.notesOff');
    }

    const hintBtn = root.querySelector('#sudoku-hint');
    if (hintBtn) {
      hintBtn.disabled = state.hintsLeft <= 0;
      const hintLabel = hintBtn.querySelector('#sudoku-hint-label');
      if (hintLabel) hintLabel.textContent = t('sudoku.hint', { count: state.hintsLeft });
    }

    root.querySelectorAll('[data-pad-digit]').forEach((btn) => {
      const d = Number(btn.getAttribute('data-pad-digit'));
      const rem = countRemaining(d);
      btn.disabled = rem === 0 && !state.notesMode;
      const remEl = btn.querySelector('.sudoku-pad-btn__rem');
      if (remEl) remEl.textContent = t('sudoku.left', { count: rem });
    });
  };

  initGame(activeLevel, presetPuzzle);

  document.addEventListener('keydown', handleKeydown);
  timerInterval = window.setInterval(() => {
    if (!state || state.status !== 'playing' || state.paused) return;
    state.seconds += 1;
    const tEl = container.querySelector('#sudoku-time-val');
    if (tEl) tEl.textContent = formatTime(state.seconds);
  }, 1000);

  return () => {
    clearFeedbackTimer();
    document.removeEventListener('keydown', handleKeydown);
    window.clearInterval(timerInterval);
  };
}
