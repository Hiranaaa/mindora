import { describe, it, expect, beforeEach } from 'vitest';
import {
  QUESTION_SETS,
  WORD_SCRAMBLE_BANK,
  generateSpotDifferenceRound,
  generateVisualSearchRound
} from '../src/games/memory/brain-drills-engine.js';
import { mountQuestionSeries } from '../src/games/memory/brain-drills.js';
import { QUIZ_BANK } from '../src/games/quiz/quiz.js';

describe('Brain Drills & Quiz Battle QA', () => {
  beforeEach(() => localStorage.clear());

  it('has fixed Shape Rotation Q4 answer (UP-RIGHT) and expanded valid banks', () => {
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
    expect(QUIZ_BANK.length).toBeGreaterThanOrEqual(20);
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
});
