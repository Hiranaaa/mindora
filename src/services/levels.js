import { escapeHtml } from '../utils/helpers.js';
import { t } from './i18n.js';
import { readStorage, STORAGE_KEYS, writeStorage } from './storage.js';

export const MAX_GAME_LEVEL = 10;

export const LEVELED_GAMES = new Set([
  'memory-match',
  'memory-battle',
  'sudoku',
  'math-challenge',
  'quiz-battle',
  'typing-race',
  'word-scramble',
  'number-sequence',
  'shape-rotation',
  'spot-difference',
  'iq-logic',
  'visual-search',
  'attention-challenge',
  'reaction-test'
]);

export function isLeveledGame(gameId) {
  return LEVELED_GAMES.has(gameId);
}

const LEVEL_SPECS = [
  { level: 1, tier: 'easy', aiSkill: 0.16, aiDelayMult: 1.2, xpMult: 1.0, badgeClass: 'badge--teal' },
  { level: 2, tier: 'easy', aiSkill: 0.28, aiDelayMult: 1.12, xpMult: 1.1, badgeClass: 'badge--teal' },
  { level: 3, tier: 'medium', aiSkill: 0.40, aiDelayMult: 1.04, xpMult: 1.2, badgeClass: 'badge--navy' },
  { level: 4, tier: 'medium', aiSkill: 0.52, aiDelayMult: 0.98, xpMult: 1.3, badgeClass: 'badge--navy' },
  { level: 5, tier: 'medium', aiSkill: 0.62, aiDelayMult: 0.92, xpMult: 1.4, badgeClass: 'badge--navy' },
  { level: 6, tier: 'hard', aiSkill: 0.72, aiDelayMult: 0.85, xpMult: 1.55, badgeClass: 'badge--yellow' },
  { level: 7, tier: 'hard', aiSkill: 0.80, aiDelayMult: 0.80, xpMult: 1.7, badgeClass: 'badge--yellow' },
  { level: 8, tier: 'hard', aiSkill: 0.88, aiDelayMult: 0.74, xpMult: 1.85, badgeClass: 'badge--yellow' },
  { level: 9, tier: 'master', aiSkill: 0.94, aiDelayMult: 0.68, xpMult: 2.0, badgeClass: 'badge--pink' },
  { level: 10, tier: 'master', aiSkill: 1.0, aiDelayMult: 0.62, xpMult: 2.2, badgeClass: 'badge--pink' }
];

function clampLevel(val) {
  const n = Math.round(Number(val) || 1);
  return Math.max(1, Math.min(MAX_GAME_LEVEL, n));
}

function readAllLevels() {
  const raw = readStorage(STORAGE_KEYS.GAME_LEVELS, {});
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
}

export function getLevelSpec(level = 1) {
  const idx = clampLevel(level) - 1;
  const base = LEVEL_SPECS[idx];
  return {
    ...base,
    tierLabel: t(`level.tier.${base.tier}`),
    shortLabel: t('level.short', { level: base.level })
  };
}

export function getGameLevelState(gameId) {
  const all = readAllLevels();
  const entry = all[gameId];
  const unlockedLevel = clampLevel(entry?.unlockedLevel || 1);
  const currentLevel = Math.min(unlockedLevel, clampLevel(entry?.currentLevel || 1));
  return {
    gameId,
    currentLevel,
    unlockedLevel,
    winsAtLevel: entry?.winsAtLevel && typeof entry.winsAtLevel === 'object' ? { ...entry.winsAtLevel } : {}
  };
}

export function setGameLevel(gameId, level) {
  const all = readAllLevels();
  const prev = getGameLevelState(gameId);
  const requested = clampLevel(level);
  // Players can freely switch to any unlocked level OR back to Level 1 (Easy) anytime;
  // jumping above unlockedLevel is clamped cleanly unless unlocked.
  const nextCurrent = Math.min(prev.unlockedLevel, requested);
  const updated = {
    unlockedLevel: prev.unlockedLevel,
    currentLevel: nextCurrent,
    winsAtLevel: prev.winsAtLevel
  };
  all[gameId] = updated;
  writeStorage(STORAGE_KEYS.GAME_LEVELS, all);
  return { gameId, ...updated };
}

export function advanceGameLevelOnWin(gameId, completedLevel) {
  const all = readAllLevels();
  const prev = getGameLevelState(gameId);
  const lv = clampLevel(completedLevel || prev.currentLevel);
  const winsAtLevel = { ...prev.winsAtLevel, [lv]: (prev.winsAtLevel[lv] || 0) + 1 };
  const targetUnlock = Math.min(MAX_GAME_LEVEL, Math.max(prev.unlockedLevel, lv + 1));
  const newlyUnlocked = targetUnlock > prev.unlockedLevel;
  const nextLevel = lv < MAX_GAME_LEVEL ? lv + 1 : null;

  const updated = {
    unlockedLevel: targetUnlock,
    currentLevel: prev.currentLevel,
    winsAtLevel
  };
  all[gameId] = updated;
  writeStorage(STORAGE_KEYS.GAME_LEVELS, all);

  return {
    gameId,
    completedLevel: lv,
    unlockedLevel: targetUnlock,
    currentLevel: prev.currentLevel,
    nextLevel,
    newlyUnlocked
  };
}

export function renderLevelBar(gameId, { activeLevel, unlockedLevel, compact = false } = {}) {
  if (!isLeveledGame(gameId)) return '';
  const state = getGameLevelState(gameId);
  const current = clampLevel(activeLevel ?? state.currentLevel);
  const unlocked = Math.max(current, clampLevel(unlockedLevel ?? state.unlockedLevel));
  const spec = getLevelSpec(current);

  const options = [];
  for (let lv = 1; lv <= MAX_GAME_LEVEL; lv += 1) {
    const lvSpec = getLevelSpec(lv);
    const locked = lv > unlocked;
    options.push(
      `<option value="${lv}" ${lv === current ? 'selected' : ''} ${locked ? 'disabled' : ''}>Lv. ${lv} · ${escapeHtml(lvSpec.tierLabel)}${locked ? ` ${escapeHtml(t('level.lockedSuffix'))}` : ''}</option>`
    );
  }

  return `
    <div class="level-control-bar ${compact ? 'level-control-bar--compact' : ''}" data-level-bar="${escapeHtml(gameId)}">
      <span class="badge ${spec.badgeClass} tabular-nums level-control-bar__badge">
        ${escapeHtml(spec.shortLabel)} &middot; ${escapeHtml(spec.tierLabel)}
      </span>
      <select class="select-control level-control-bar__select" data-game-level-select="${escapeHtml(gameId)}" aria-label="${escapeHtml(t('level.selectAria'))}">
        ${options.join('')}
      </select>
      ${current > 1 ? `
        <button type="button" class="btn btn--ghost btn--sm level-control-bar__easy" data-game-level-easy="${escapeHtml(gameId)}" title="${escapeHtml(t('level.easyShortcut'))}">
          ${escapeHtml(t('level.easyShortcut'))}
        </button>
      ` : ''}
    </div>
  `;
}

export function bindLevelBar(container, gameId, onSelectLevel) {
  if (!isLeveledGame(gameId)) return;
  const select = container.querySelector(`[data-game-level-select="${gameId}"]`);
  select?.addEventListener('change', (e) => {
    const picked = clampLevel(e.target.value);
    setGameLevel(gameId, picked);
    onSelectLevel(picked);
  });

  const easyBtn = container.querySelector(`[data-game-level-easy="${gameId}"]`);
  easyBtn?.addEventListener('click', () => {
    setGameLevel(gameId, 1);
    onSelectLevel(1);
  });
}

export function renderNextLevelButton(nextLevel, btnId = 'game-next-level-btn') {
  if (!nextLevel) return '';
  return `<button type="button" class="btn btn--highlight" id="${escapeHtml(btnId)}" data-next-level="${nextLevel}">${escapeHtml(t('level.nextCta', { level: nextLevel }))} &rarr;</button>`;
}
