import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  QUESTION_SETS,
  WORD_SCRAMBLE_BANK,
  WORD_SCRAMBLE_BANK_ID,
  generateSpotDifferenceRound,
  generateVisualSearchRound
} from '../src/games/memory/brain-drills-engine.js';
import {
  mountAttentionChallenge,
  mountQuestionSeries,
  mountReactionTest,
  mountWordScramble
} from '../src/games/memory/brain-drills.js';
import { mountQuizBattle, QUIZ_BANK } from '../src/games/quiz/quiz.js';
import { mountTypingRace } from '../src/games/typing/typing.js';
import { setLanguage } from '../src/services/i18n.js';
import { getHistory } from '../src/services/storage.js';

describe('Brain Drills & Quiz Battle QA', () => {
  beforeEach(() => {
    localStorage.clear();
    setLanguage('en');
    document.body.innerHTML = '<div id="toast-root"></div>';
  });

  afterEach(() => {
    vi.useRealTimers();
    setLanguage('en');
  });

  it('has fixed Shape Rotation Q4 answer (UP-RIGHT) and expanded valid bilingual banks', () => {
    expect(QUESTION_SETS['shape-rotation'].length).toBeGreaterThanOrEqual(8);
    expect(QUESTION_SETS['number-sequence'].length).toBeGreaterThanOrEqual(10);
    expect(QUESTION_SETS['iq-logic'].length).toBeGreaterThanOrEqual(10);
    const triQ = QUESTION_SETS['shape-rotation'].find((x) => x.q.includes('right triangle'));
    expect(triQ).toBeDefined();
    expect(triQ.opts[triQ.ans]).toBe('UP-RIGHT');
    Object.values(QUESTION_SETS).flat().forEach((item) => {
      expect(item.ans).toBeGreaterThanOrEqual(0);
      expect(item.ans).toBeLessThan(item.opts.length);
    });
    expect(WORD_SCRAMBLE_BANK.length).toBeGreaterThanOrEqual(25);
    expect(WORD_SCRAMBLE_BANK_ID.length).toBeGreaterThanOrEqual(25);
    expect(QUIZ_BANK.length).toBeGreaterThanOrEqual(24);
    QUIZ_BANK.forEach((item) => {
      expect(item.qId).toBeTruthy();
      expect(item.optionsId).toHaveLength(4);
    });
  });

  it('generates color-blind safe Spot the Difference changing both shape and color', () => {
    const r = generateSpotDifferenceRound(0);
    const diffs = r.leftTiles.map((t, i) => i).filter(
      (i) => r.leftTiles[i].shape !== r.rightTiles[i].shape || r.leftTiles[i].color !== r.rightTiles[i].color
    );
    expect(diffs).toEqual([r.diffIndex]);
    expect(r.leftTiles[r.diffIndex].shape).not.toBe(r.rightTiles[r.diffIndex].shape);
    expect(r.leftTiles[r.diffIndex].color).not.toBe(r.rightTiles[r.diffIndex].color);
  });

  it('generates Visual Search round with exactly one unique target tile', () => {
    const r = generateVisualSearchRound(2);
    const matches = r.tiles.filter((t) => t.shape === r.target.shape && t.color === r.target.color);
    expect(matches).toHaveLength(1);
  });

  it('supports keyboard 1-4 selection in mountQuestionSeries', () => {
    const root = document.createElement('div');
    const cleanup = mountQuestionSeries(root, {
      game: { id: 'number-sequence', title: 'Number Sequence', category: 'logic', xpBase: 50 }
    });
    document.dispatchEvent(new KeyboardEvent('keydown', { key: '1', bubbles: true }));
    const selectedBtns = root.querySelectorAll('[data-qs-opt].is-correct, [data-qs-opt].is-wrong');
    expect(selectedBtns.length).toBeGreaterThanOrEqual(1);
    cleanup();
  });

  it('records exactly 1 history entry on a 3-mistake loss in mountQuestionSeries (no double-recording)', () => {
    vi.useFakeTimers();
    const root = document.createElement('div');
    const game = { id: 'number-sequence', title: 'Number Sequence', category: 'logic', xpBase: 50 };
    const cleanup = mountQuestionSeries(root, { game });

    for (let wrongCount = 0; wrongCount < 3; wrongCount += 1) {
      const promptText = root.querySelector('h1.section-h2')?.textContent?.trim() || '';
      const matched = QUESTION_SETS['number-sequence'].find((q) => q.q === promptText);
      expect(matched).toBeDefined();
      const wrongIdx = (matched.ans + 1) % matched.opts.length;
      root.querySelector(`[data-qs-opt="${wrongIdx}"]`)?.click();
      vi.advanceTimersByTime(500);
    }

    vi.advanceTimersByTime(1000);
    expect(getHistory()).toHaveLength(1);
    expect(getHistory()[0].result).toBe('loss');
    cleanup();
  });

  it('uses consistent high-contrast Gold cue copy across Reaction Test waiting and false-start states', () => {
    const root = document.createElement('div');
    const cleanup = mountReactionTest(root, {
      game: { id: 'reaction-test', title: 'Reaction Test', category: 'brain', xpBase: 45 }
    });
    root.querySelector('#reflex-pad').click();
    expect(root.querySelector('#reflex-pad').textContent).toContain('Gold');
    root.querySelector('#reflex-pad').click();
    root.querySelector('#reflex-pad').click();
    root.querySelector('#reflex-pad').click();
    root.querySelector('#reflex-pad').click();
    root.querySelector('#reflex-pad').click();
    expect(root.textContent).toContain('Wait for Gold');
    expect(root.textContent).not.toContain('Wait for Green');
    expect(root.textContent).not.toContain('Wait for Teal');
    cleanup();
  });

  it('renders Indonesian trivia, Stroop colors, Word Scramble hints, and Typing Race SFX toggle in ID mode', () => {
    setLanguage('id');

    const quizRoot = document.createElement('div');
    const cleanQuiz = mountQuizBattle(quizRoot, {
      game: { id: 'quiz-battle', title: 'Quiz Battle', category: 'multiplayer', xpBase: 80 }
    });
    expect(quizRoot.textContent).toContain('Ronde 1');
    const qText = quizRoot.querySelector('h1.section-h2').textContent.trim();
    expect(QUIZ_BANK.some((item) => item.qId === qText)).toBe(true);
    cleanQuiz();

    const stroopRoot = document.createElement('div');
    const cleanStroop = mountAttentionChallenge(stroopRoot, {
      game: { id: 'attention-challenge', title: 'Attention Challenge', category: 'brain', xpBase: 55 }
    });
    expect(stroopRoot.textContent).toContain('HIJAU');
    expect(stroopRoot.textContent).toContain('MERAH');
    cleanStroop();

    const wsRoot = document.createElement('div');
    const cleanWs = mountWordScramble(wsRoot, {
      game: { id: 'word-scramble', title: 'Word Scramble', category: 'logic', xpBase: 55 }
    });
    expect(wsRoot.textContent).toContain('Petunjuk:');
    expect(WORD_SCRAMBLE_BANK_ID.some((w) => wsRoot.textContent.includes(w.hint))).toBe(true);
    cleanWs();

    const trRoot = document.createElement('div');
    const cleanTr = mountTypingRace(trRoot, {
      game: { id: 'typing-race', title: 'Typing Race', category: 'brain', xpBase: 65 }
    });
    const sfxBtn = trRoot.querySelector('#tr-sfx-toggle');
    expect(sfxBtn).not.toBeNull();
    expect(sfxBtn.textContent).toContain('SFX Keyboard');
    const input = trRoot.querySelector('#tr-input');
    input.value = 'a';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(trRoot.querySelector('#tr-passage')).not.toBeNull();
    cleanTr();
  });
});
