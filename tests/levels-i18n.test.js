import { describe, it, expect, beforeEach } from 'vitest';
import { getLanguage, setLanguage, toggleLanguage, t, getLocalizedGame } from '../src/services/i18n.js';
import {
  MAX_GAME_LEVEL,
  LEVELED_GAMES,
  isLeveledGame,
  getGameLevelState,
  setGameLevel,
  advanceGameLevelOnWin,
  getLevelSpec,
  renderLevelBar
} from '../src/services/levels.js';
import { getSettings, resetAllLocalProgress } from '../src/services/storage.js';
import { GAMES_CATALOG } from '../src/utils/constants.js';

describe('Bilingual i18n service (EN / ID)', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.setAttribute('lang', 'en');
  });

  it('defaults to English and persists toggling between EN and ID', () => {
    expect(getLanguage()).toBe('en');
    expect(t('nav.home')).toBe('Home');

    const next = toggleLanguage();
    expect(next).toBe('id');
    expect(getLanguage()).toBe('id');
    expect(getSettings().language).toBe('id');
    expect(document.documentElement.getAttribute('lang')).toBe('id');
    expect(t('nav.home')).toBe('Beranda');

    setLanguage('en');
    expect(getLanguage()).toBe('en');
    expect(document.documentElement.getAttribute('lang')).toBe('en');
  });

  it('supports variable interpolation and localized game rules/descriptions', () => {
    setLanguage('id');
    expect(t('level.nextCta', { level: 3 })).toContain('3');
    const chess = GAMES_CATALOG.find((g) => g.id === 'chess');
    const loc = getLocalizedGame(chess);
    expect(loc.description.length).toBeGreaterThan(10);
    expect(Array.isArray(loc.rules)).toBe(true);
    expect(loc.rules.length).toBeGreaterThanOrEqual(2);
  });
});

describe('Progressive Game Level 1-10 service', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('applies levels only to progression games (memory, sudoku, brain drills, typing) and excludes classic board/card tables', () => {
    expect(LEVELED_GAMES.has('memory-match')).toBe(true);
    expect(LEVELED_GAMES.has('memory-battle')).toBe(true);
    expect(LEVELED_GAMES.has('sudoku')).toBe(true);
    expect(LEVELED_GAMES.has('math-challenge')).toBe(true);
    expect(LEVELED_GAMES.has('typing-race')).toBe(true);

    expect(isLeveledGame('uno')).toBe(false);
    expect(isLeveledGame('uno-2v2')).toBe(false);
    expect(isLeveledGame('checkers')).toBe(false);
    expect(isLeveledGame('chess')).toBe(false);
    expect(isLeveledGame('ludo')).toBe(false);
    expect(isLeveledGame('connect-four')).toBe(false);
    expect(isLeveledGame('tic-tac-toe')).toBe(false);

    expect(renderLevelBar('checkers')).toBe('');
    expect(renderLevelBar('uno')).toBe('');
  });

  it('starts every leveled game at Level 1 (Easy) and unlocks the next level on win up to MAX_GAME_LEVEL', () => {
    const initial = getGameLevelState('memory-match');
    expect(initial.currentLevel).toBe(1);
    expect(initial.unlockedLevel).toBe(1);

    const afterWin1 = advanceGameLevelOnWin('memory-match', 1);
    expect(afterWin1.unlockedLevel).toBe(2);
    expect(afterWin1.nextLevel).toBe(2);
    expect(afterWin1.newlyUnlocked).toBe(true);

    // Unlock up to 10 and ensure cap at MAX_GAME_LEVEL (10)
    let state;
    for (let lv = 2; lv <= MAX_GAME_LEVEL; lv += 1) {
      state = advanceGameLevelOnWin('memory-match', lv);
    }
    expect(state.unlockedLevel).toBe(MAX_GAME_LEVEL);
    expect(state.nextLevel).toBeNull();
  });

  it('allows freely switching back to Level 1 (Easy) without losing unlocked highest level', () => {
    advanceGameLevelOnWin('sudoku', 1);
    advanceGameLevelOnWin('sudoku', 2);
    advanceGameLevelOnWin('sudoku', 3);
    expect(getGameLevelState('sudoku').unlockedLevel).toBe(4);

    // Freely pick Easy Level 1
    const picked = setGameLevel('sudoku', 1);
    expect(picked.currentLevel).toBe(1);
    expect(picked.unlockedLevel).toBe(4);

    // Winning Level 1 again does NOT downgrade unlockedLevel
    const replayWin = advanceGameLevelOnWin('sudoku', 1);
    expect(replayWin.unlockedLevel).toBe(4);
    expect(replayWin.newlyUnlocked).toBe(false);
    expect(replayWin.nextLevel).toBe(2);
  });

  it('scales difficulty tier, AI skill, and XP multiplier monotonically from Lv.1 to Lv.10 and clears on reset', () => {
    const lv1 = getLevelSpec(1);
    const lv5 = getLevelSpec(5);
    const lv10 = getLevelSpec(10);
    expect(lv1.tier).toBe('easy');
    expect(lv5.tier).toBe('medium');
    expect(lv10.tier).toBe('master');
    expect(lv1.aiSkill).toBeLessThan(lv5.aiSkill);
    expect(lv5.aiSkill).toBeLessThan(lv10.aiSkill);
    expect(lv1.xpMult).toBeLessThan(lv10.xpMult);

    const html = renderLevelBar('sudoku', { activeLevel: 2, unlockedLevel: 4 });
    expect(html).toContain('data-game-level-select');
    expect(html).toContain('Lv. 2');

    resetAllLocalProgress();
    expect(getGameLevelState('sudoku').unlockedLevel).toBe(1);
  });
});
