import { getTrophyIllustrationSvg } from '../../components/game-art.js';
import { showToast } from '../../components/toast.js';
import { recordCompletedGame } from '../../services/guest.js';
import { escapeHtml, formatTime, iconSvg } from '../../utils/helpers.js';
import { playTone } from '../../utils/sound.js';

const BASE_SOLUTION = [
  [5, 3, 4, 6, 7, 8, 9, 1, 2],
  [6, 7, 2, 1, 9, 5, 3, 4, 8],
  [1, 9, 8, 3, 4, 2, 5, 6, 7],
  [8, 5, 9, 7, 6, 1, 4, 2, 3],
  [4, 2, 6, 8, 5, 3, 7, 9, 1],
  [7, 1, 3, 9, 2, 4, 8, 5, 6],
  [9, 6, 1, 5, 3, 7, 2, 8, 4],
  [2, 8, 7, 4, 1, 9, 6, 3, 5],
  [3, 4, 5, 2, 8, 6, 1, 7, 9]
];

const CLUES_BY_DIFF = {
  easy: 42,
  medium: 33,
  hard: 26
};

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateSudokuPuzzle(difficulty = 'medium') {
  const digitsMap = shuffleArray([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const bandOrder = shuffleArray([0, 1, 2]);
  const stackOrder = shuffleArray([0, 1, 2]);

  const rowOrder = bandOrder.flatMap((b) => shuffleArray([0, 1, 2]).map((r) => b * 3 + r));
  const colOrder = stackOrder.flatMap((s) => shuffleArray([0, 1, 2]).map((c) => s * 3 + c));

  const solution = Array.from({ length: 9 }, (_, r) =>
    Array.from({ length: 9 }, (_, c) => digitsMap[BASE_SOLUTION[rowOrder[r]][colOrder[c]] - 1])
  );

  const totalClues = CLUES_BY_DIFF[difficulty] || 33;
  const indices = shuffleArray(Array.from({ length: 81 }, (_, i) => i));
  const clueSet = new Set(indices.slice(0, totalClues));

  const initial = Array.from({ length: 9 }, (_, r) =>
    Array.from({ length: 9 }, (_, c) => (clueSet.has(r * 9 + c) ? solution[r][c] : 0))
  );

  return { initial, solution };
}

export function mountSudokuGame(container, { game, isDaily = false, onFinish } = {}) {
  let state = null;
  let timerInterval = null;

  const initGame = (difficulty = 'medium') => {
    const { initial, solution } = generateSudokuPuzzle(difficulty);
    state = {
      difficulty,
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
      redoStack: []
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

  const placeDigit = (digit) => {
    if (state.status !== 'playing' || state.paused) return;
    const { row, col } = state.selected;
    if (isCellGiven(row, col)) return;

    if (state.notesMode) {
      if (state.grid[row][col] !== 0) return;
      state.undoStack.push(snapshot());
      state.redoStack = [];
      if (state.notes[row][col].has(digit)) {
        state.notes[row][col].delete(digit);
      } else {
        state.notes[row][col].add(digit);
      }
      playTone('tap');
      render();
      return;
    }

    if (state.grid[row][col] === digit) return;

    state.undoStack.push(snapshot());
    state.redoStack = [];
    state.notes[row][col].clear();
    state.grid[row][col] = digit;

    if (digit !== state.solution[row][col]) {
      state.mistakes += 1;
      playTone('error');
      if (state.mistakes >= state.maxMistakes) {
        state.status = 'lost';
        recordCompletedGame({
          gameId: 'sudoku',
          gameTitle: game.title,
          category: game.category,
          mode: `Solo (${state.difficulty})`,
          result: 'loss',
          score: 0,
          xpEarned: 15,
          durationSec: state.seconds,
          isDaily
        });
        if (typeof onFinish === 'function') onFinish();
      }
      render();
      return;
    }

    // Clear matching pencil notes in row, col, and 3x3 box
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

    playTone('success');

    if (checkSolved()) {
      state.status = 'won';
      playTone('win');
      const diffBonus = state.difficulty === 'hard' ? 40 : state.difficulty === 'medium' ? 20 : 0;
      const xpEarned = game.xpBase + diffBonus + Math.max(0, 3 - state.mistakes) * 10;
      const score = Math.max(200, 1200 - state.seconds * 2 - state.mistakes * 120 + diffBonus * 5);

      const summary = recordCompletedGame({
        gameId: 'sudoku',
        gameTitle: game.title,
        category: game.category,
        mode: `Solo (${state.difficulty})`,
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
    }

    render();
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
    playTone('tap');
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
    placeDigit(state.solution[target.row][target.col]);
    showToast({ message: 'Hint placed!', type: 'info' });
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
    if (state.status !== 'playing') {
      const won = state.status === 'won';
      container.innerHTML = `
        <div class="bento-card" style="max-width:560px;margin-inline:auto;text-align:center;display:flex;flex-direction:column;align-items:center;gap:18px;">
          ${won ? getTrophyIllustrationSvg() : ''}
          <span class="badge ${won ? 'badge--teal' : 'badge--danger'}">${won ? 'PUZZLE SOLVED' : 'TOO MANY MISTAKES'}</span>
          <h1 class="section-h2">${won ? 'Sudoku Complete!' : 'Out of Chances'}</h1>
          <p style="color:var(--ink-secondary);">
            ${won
              ? `Solved ${state.difficulty} 9x9 grid in ${formatTime(state.seconds)} with ${state.mistakes} mistake${state.mistakes === 1 ? '' : 's'}.`
              : 'You reached 3 mistakes on this grid. Try a fresh board or drop down a difficulty.'}
          </p>
          <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;">
            <button type="button" class="btn btn--primary" id="sudoku-replay">${iconSvg('refresh', 16)}<span>Play New Grid</span></button>
            <a href="#/games" class="btn btn--secondary">Back to Games</a>
          </div>
        </div>
      `;
      container.querySelector('#sudoku-replay')?.addEventListener('click', () => initGame(state.difficulty));
      return;
    }

    const sel = state.selected;
    const selectedVal = state.grid[sel.row][sel.col];
    const selBoxR = Math.floor(sel.row / 3);
    const selBoxC = Math.floor(sel.col / 3);

    const cellsHtml = [];
    for (let r = 0; r < 9; r += 1) {
      for (let c = 0; c < 9; c += 1) {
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

        let inner = '';
        if (val !== 0) {
          inner = String(val);
        } else if (state.notes[r][c].size > 0) {
          inner = `<div class="sudoku-notes-grid">${[1, 2, 3, 4, 5, 6, 7, 8, 9]
            .map((n) => `<span>${state.notes[r][c].has(n) ? n : ''}</span>`)
            .join('')}</div>`;
        }

        const classes = [
          'sudoku-cell',
          given ? 'is-given' : '',
          isPeer ? 'is-peer' : '',
          isSameDigit ? 'is-same-digit' : '',
          isSelected ? 'is-selected' : '',
          isError ? 'is-error' : ''
        ].filter(Boolean).join(' ');

        cellsHtml.push(`
          <button
            type="button"
            class="${classes}"
            data-row="${r}"
            data-col="${c}"
            aria-label="Row ${r + 1} Column ${c + 1}${val ? `, value ${val}` : ', empty'}"
          >${inner}</button>
        `);
      }
    }

    const padHtml = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => {
      const rem = countRemaining(d);
      return `
        <button type="button" class="sudoku-pad-btn" data-pad-digit="${d}" ${rem === 0 && !state.notesMode ? 'disabled' : ''}>
          <span>${d}</span>
          <span class="sudoku-pad-btn__rem">${rem} left</span>
        </button>
      `;
    }).join('');

    container.innerHTML = `
      <div class="arena-split arena-split--sudoku">
        <div style="display:flex;flex-direction:column;gap:14px;">
          <div class="arena-hud-bar">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              ${['easy', 'medium', 'hard'].map((d) => `
                <button type="button" class="btn btn--sm ${state.difficulty === d ? 'btn--primary' : 'btn--secondary'}" data-diff="${d}" style="text-transform:capitalize;">
                  ${escapeHtml(d)}
                </button>
              `).join('')}
            </div>
            <div style="display:flex;align-items:center;gap:12px;">
              <span class="badge ${state.mistakes >= 2 ? 'badge--danger' : 'badge--neutral'} tabular-nums">
                Mistakes: ${state.mistakes}/${state.maxMistakes}
              </span>
              <span class="timer-badge" id="sudoku-timer">${iconSvg('clock', 15)} <span id="sudoku-time-val">${formatTime(state.seconds)}</span></span>
              <button type="button" class="btn btn--secondary btn--sm" id="sudoku-pause-btn">
                ${iconSvg(state.paused ? 'play' : 'pause', 14)}
                <span>${state.paused ? 'Resume' : 'Pause'}</span>
              </button>
            </div>
          </div>

          <div class="sudoku-wrap">
            <div class="sudoku-grid" role="grid" aria-label="9 by 9 Sudoku board">
              ${cellsHtml.join('')}
            </div>
            ${state.paused ? `
              <div class="sudoku-pause-cover">
                <span class="badge badge--purple">Game Paused</span>
                <h2 class="section-h2">Grid Hidden While Paused</h2>
                <p class="tabular-nums" style="color:var(--ink-secondary);">Elapsed Time: ${formatTime(state.seconds)} • Mistakes: ${state.mistakes}/${state.maxMistakes}</p>
                <div style="display:flex;gap:12px;">
                  <button type="button" class="btn btn--primary" id="sudoku-resume-overlay">${iconSvg('play', 16)}<span>Resume Game</span></button>
                  <button type="button" class="btn btn--secondary" id="sudoku-restart-overlay">Restart</button>
                </div>
              </div>
            ` : ''}
          </div>
        </div>

        <aside class="arena-panel">
          <div>
            <p class="eyebrow" style="margin-bottom:10px;">Tools</p>
            <div class="sudoku-tools-row">
              <button type="button" class="sudoku-tool-btn" id="sudoku-undo" ${state.undoStack.length ? '' : 'disabled'}>
                ${iconSvg('undo', 16)}<span>Undo</span>
              </button>
              <button type="button" class="sudoku-tool-btn" id="sudoku-redo" ${state.redoStack.length ? '' : 'disabled'}>
                ${iconSvg('redo', 16)}<span>Redo</span>
              </button>
              <button type="button" class="sudoku-tool-btn" id="sudoku-erase">
                ${iconSvg('erase', 16)}<span>Erase</span>
              </button>
              <button type="button" class="sudoku-tool-btn ${state.notesMode ? 'is-active' : ''}" id="sudoku-notes" aria-pressed="${state.notesMode ? 'true' : 'false'}">
                ${iconSvg('pencil', 16)}<span>Notes ${state.notesMode ? 'ON' : 'OFF'}</span>
              </button>
              <button type="button" class="sudoku-tool-btn" id="sudoku-hint" ${state.hintsLeft <= 0 ? 'disabled' : ''}>
                ${iconSvg('bulb', 16)}<span>Hint (${state.hintsLeft})</span>
              </button>
            </div>
          </div>

          <div>
            <p class="eyebrow" style="margin-bottom:10px;">Number Pad</p>
            <div class="sudoku-pad">${padHtml}</div>
          </div>

          <button type="button" class="btn btn--secondary btn--full" id="sudoku-restart">
            ${iconSvg('refresh', 16)}
            <span>New ${escapeHtml(state.difficulty)} Puzzle</span>
          </button>
        </aside>
      </div>
    `;

    // Wire events
    container.querySelectorAll('.sudoku-cell').forEach((cellBtn) => {
      cellBtn.addEventListener('click', () => {
        state.selected = {
          row: Number(cellBtn.getAttribute('data-row')),
          col: Number(cellBtn.getAttribute('data-col'))
        };
        render();
      });
    });

    container.querySelectorAll('[data-pad-digit]').forEach((btn) => {
      btn.addEventListener('click', () => placeDigit(Number(btn.getAttribute('data-pad-digit'))));
    });

    container.querySelectorAll('[data-diff]').forEach((btn) => {
      btn.addEventListener('click', () => initGame(btn.getAttribute('data-diff')));
    });

    container.querySelector('#sudoku-undo')?.addEventListener('click', () => {
      if (!state.undoStack.length || state.paused) return;
      state.redoStack.push(snapshot());
      restoreSnapshot(state.undoStack.pop());
      playTone('tap');
      render();
    });

    container.querySelector('#sudoku-redo')?.addEventListener('click', () => {
      if (!state.redoStack.length || state.paused) return;
      state.undoStack.push(snapshot());
      restoreSnapshot(state.redoStack.pop());
      playTone('tap');
      render();
    });

    container.querySelector('#sudoku-erase')?.addEventListener('click', eraseCell);
    container.querySelector('#sudoku-notes')?.addEventListener('click', () => {
      state.notesMode = !state.notesMode;
      playTone('tap');
      render();
    });
    container.querySelector('#sudoku-hint')?.addEventListener('click', useHint);
    container.querySelector('#sudoku-pause-btn')?.addEventListener('click', () => {
      state.paused = !state.paused;
      render();
    });
    container.querySelector('#sudoku-resume-overlay')?.addEventListener('click', () => {
      state.paused = false;
      render();
    });
    container.querySelector('#sudoku-restart')?.addEventListener('click', () => initGame(state.difficulty));
    container.querySelector('#sudoku-restart-overlay')?.addEventListener('click', () => initGame(state.difficulty));
  };

  initGame('medium');

  document.addEventListener('keydown', handleKeydown);
  timerInterval = window.setInterval(() => {
    if (!state || state.status !== 'playing' || state.paused) return;
    state.seconds += 1;
    const tEl = container.querySelector('#sudoku-time-val');
    if (tEl) tEl.textContent = formatTime(state.seconds);
  }, 1000);

  return () => {
    document.removeEventListener('keydown', handleKeydown);
    window.clearInterval(timerInterval);
  };
}
