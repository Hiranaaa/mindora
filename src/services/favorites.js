import { STORAGE_KEYS, readStorage, writeStorage } from './storage.js';
import { getGameById } from '../utils/constants.js';

export function getFavorites() {
  const list = readStorage(STORAGE_KEYS.FAVORITES, []);
  if (!Array.isArray(list)) return [];
  return list.filter((id) => typeof id === 'string' && Boolean(getGameById(id)));
}

export function isFavorite(gameId) {
  if (!gameId) return false;
  return getFavorites().includes(gameId);
}

export function toggleFavorite(gameId) {
  if (!gameId || !getGameById(gameId)) {
    return { saved: false, items: getFavorites() };
  }
  const current = getFavorites();
  const exists = current.includes(gameId);
  const next = exists
    ? current.filter((id) => id !== gameId)
    : [gameId, ...current].slice(0, 21);
  writeStorage(STORAGE_KEYS.FAVORITES, next);
  window.dispatchEvent(new CustomEvent('mindora:favorites-changed', { detail: { items: next, gameId, saved: !exists } }));
  return { saved: !exists, items: next };
}

export function clearFavorites() {
  writeStorage(STORAGE_KEYS.FAVORITES, []);
  window.dispatchEvent(new CustomEvent('mindora:favorites-changed', { detail: { items: [], gameId: null, saved: false } }));
  return [];
}
