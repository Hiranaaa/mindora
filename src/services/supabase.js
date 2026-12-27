/**
 * MINDORA Tabletop Arena / Local Room Service
 * Operates cleanly in Local AI & Pass-and-Play Mode with per-game seat/clock contracts.
 */

import { getGameById } from '../utils/constants.js';
import { generateRoomCode } from '../utils/helpers.js';
import { ensureGuestProfile } from './guest.js';
import { DEMO_PUBLIC_ROOMS, SIMULATED_BOT_PEERS } from './mock-data.js';
import { STORAGE_KEYS, readStorage, unlockAchievement, writeStorage } from './storage.js';

const ARENA_GAME_CONFIGS = {
  chess: {
    maxSeats: 2,
    controlType: 'chess_clock',
    defaults: { clockMinutes: 10, opponentMode: 'bot', turnTimer: 60, aiPace: 'standard' }
  },
  'quiz-battle': {
    maxSeats: 4,
    controlType: 'quiz_timer',
    defaults: { turnTimer: 12, clockMinutes: 10, opponentMode: 'bot', aiPace: 'standard' }
  },
  'uno-2v2': {
    maxSeats: 4,
    controlType: 'ai_pace',
    defaults: { aiPace: 'standard', turnTimer: 30, clockMinutes: 10, opponentMode: 'bot' }
  },
  ludo: {
    maxSeats: 4,
    controlType: 'ai_pace',
    defaults: { aiPace: 'standard', turnTimer: 30, clockMinutes: 10, opponentMode: 'bot' }
  },
  'memory-battle': {
    maxSeats: 2,
    controlType: 'ai_pace',
    defaults: { aiPace: 'standard', opponentMode: 'bot', turnTimer: 30, clockMinutes: 10 }
  },
  'typing-race': {
    maxSeats: 3,
    controlType: 'ai_pace',
    defaults: { aiPace: 'standard', turnTimer: 30, clockMinutes: 10, opponentMode: 'bot' }
  }
};

export function getArenaGameConfig(gameId) {
  return ARENA_GAME_CONFIGS[gameId] || {
    maxSeats: 4,
    controlType: 'ai_pace',
    defaults: { aiPace: 'standard', turnTimer: 30, clockMinutes: 10, opponentMode: 'bot' }
  };
}

export function isSupabaseConfigured() {
  return Boolean(import.meta.env?.VITE_SUPABASE_URL && import.meta.env?.VITE_SUPABASE_ANON_KEY);
}

export function getRealtimeStatusLabel() {
  return isSupabaseConfigured()
    ? 'Online Multiplayer Connected'
    : 'Local AI & Pass-and-Play Tables';
}

function getAllSimulatedRooms() {
  const customRooms = readStorage(STORAGE_KEYS.ACTIVE_ROOM, []);
  return Array.isArray(customRooms) ? customRooms : [];
}

function saveCustomRooms(rooms) {
  writeStorage(STORAGE_KEYS.ACTIVE_ROOM, rooms);
}

export function listPublicRooms() {
  const custom = getAllSimulatedRooms().filter((r) => r.visibility === 'public' && r.status === 'waiting');
  const combined = [...custom];
  DEMO_PUBLIC_ROOMS.forEach((demo) => {
    if (!combined.some((r) => r.code === demo.code)) {
      const cfg = getArenaGameConfig(demo.gameId);
      combined.push({
        ...cfg.defaults,
        ...structuredClone(demo),
        maxSeats: cfg.maxSeats
      });
    }
  });
  return combined;
}

export function getRoomByCode(code) {
  const normalized = String(code || '').trim().toUpperCase();
  if (!normalized) return null;

  const custom = getAllSimulatedRooms().find((r) => r.code === normalized);
  if (custom) return custom;

  const demo = DEMO_PUBLIC_ROOMS.find((r) => r.code === normalized);
  if (!demo) return null;
  const cfg = getArenaGameConfig(demo.gameId);
  return { ...cfg.defaults, ...structuredClone(demo), maxSeats: cfg.maxSeats };
}

export function createPrivateRoom({
  gameId = 'uno-2v2',
  turnTimer,
  clockMinutes,
  aiPace,
  opponentMode,
  visibility = 'private',
  autoFillBots = true
} = {}) {
  const profile = ensureGuestProfile();
  const game = getGameById(gameId) || getGameById('uno-2v2');
  const cfg = getArenaGameConfig(game.id);
  const code = generateRoomCode();

  const resolvedOpponent = opponentMode || cfg.defaults.opponentMode;
  const players = [
    {
      id: profile.id,
      username: profile.username,
      avatarId: profile.avatarId,
      team: game.id === 'uno-2v2' ? 'A' : null,
      isHost: true,
      isBot: false,
      ready: true
    }
  ];

  if (autoFillBots && resolvedOpponent !== 'local') {
    const bot = SIMULATED_BOT_PEERS[0];
    players.push({
      id: bot.id,
      username: bot.username,
      avatarId: bot.avatarId,
      team: game.id === 'uno-2v2' ? 'B' : null,
      isHost: false,
      isBot: true,
      ready: true
    });
  }

  const room = {
    code,
    gameId: game.id,
    gameTitle: game.title,
    hostName: profile.username,
    maxSeats: cfg.maxSeats,
    turnTimer: Number(turnTimer) || cfg.defaults.turnTimer,
    clockMinutes: Number(clockMinutes) || cfg.defaults.clockMinutes,
    aiPace: aiPace || cfg.defaults.aiPace,
    opponentMode: resolvedOpponent,
    visibility,
    status: 'waiting',
    createdAt: Date.now(),
    players
  };

  const rooms = getAllSimulatedRooms().filter((r) => r.code !== code);
  saveCustomRooms([room, ...rooms].slice(0, 10));
  unlockAchievement('room-host');
  return room;
}

export function joinRoomByCode(rawCode) {
  const code = String(rawCode || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length !== 6) {
    return { ok: false, error: 'Table code must be exactly 6 letters or digits (e.g. MND482).' };
  }

  const room = getRoomByCode(code);
  if (!room) {
    return {
      ok: false,
      error: `Table "${code}" was not found. Double-check the code or try MND482 / QUIZ99.`
    };
  }

  const profile = ensureGuestProfile();
  const alreadyIn = room.players.some((p) => p.id === profile.id);
  if (!alreadyIn) {
    if (room.players.length >= room.maxSeats) {
      return { ok: false, error: `Table "${code}" is currently full (${room.maxSeats}/${room.maxSeats}).` };
    }
    const teamACount = room.players.filter((p) => p.team === 'A').length;
    const teamBCount = room.players.filter((p) => p.team === 'B').length;
    const assignedTeam = room.gameId === 'uno-2v2' ? (teamACount <= teamBCount ? 'A' : 'B') : null;

    room.players.push({
      id: profile.id,
      username: profile.username,
      avatarId: profile.avatarId,
      team: assignedTeam,
      isHost: false,
      isBot: false,
      ready: true
    });
  }

  persistRoomUpdate(room);
  unlockAchievement('room-host');
  return { ok: true, room };
}

export function persistRoomUpdate(room) {
  const rooms = getAllSimulatedRooms().filter((r) => r.code !== room.code);
  saveCustomRooms([room, ...rooms].slice(0, 10));
  return room;
}

export function toggleGuestReadyInRoom(code) {
  const room = getRoomByCode(code);
  if (!room) return null;
  const profile = ensureGuestProfile();
  const seat = room.players.find((p) => p.id === profile.id);
  if (seat) {
    seat.ready = !seat.ready;
    persistRoomUpdate(room);
  }
  return room;
}

export function addSimulatedPeerToRoom(code) {
  const room = getRoomByCode(code);
  if (!room) return { ok: false, error: 'Table no longer exists.' };
  if (room.players.length >= room.maxSeats) {
    return { ok: false, error: 'All seats are occupied.' };
  }

  const available = SIMULATED_BOT_PEERS.find((b) => !room.players.some((p) => p.id === b.id))
    || {
      id: `bot-${Date.now().toString(36)}-${room.players.length}`,
      username: `ArenaAI-${100 + room.players.length * 111}`,
      avatarId: 'avatar-06',
      isBot: true
    };

  const teamACount = room.players.filter((p) => p.team === 'A').length;
  const teamBCount = room.players.filter((p) => p.team === 'B').length;

  room.players.push({
    id: available.id,
    username: available.username,
    avatarId: available.avatarId,
    team: room.gameId === 'uno-2v2' ? (teamACount <= teamBCount ? 'A' : 'B') : null,
    isHost: false,
    isBot: true,
    ready: true
  });

  persistRoomUpdate(room);
  return { ok: true, room };
}

export function fillRoomWithBots(code) {
  let room = getRoomByCode(code);
  if (!room) return null;
  if (room.opponentMode === 'local') return room;
  while (room.players.length < room.maxSeats) {
    const res = addSimulatedPeerToRoom(code);
    if (!res.ok) break;
    room = res.room;
  }
  return room;
}

export function leaveRoomByCode(code) {
  const rooms = getAllSimulatedRooms().filter((r) => r.code !== String(code).toUpperCase());
  saveCustomRooms(rooms);
}

export function saveMatchResultRecord(resultPayload) {
  const id = resultPayload.matchId || `MND-${Math.floor(100 + Math.random() * 899)}`;
  const record = {
    matchId: id,
    timestamp: Date.now(),
    ...resultPayload
  };
  const all = readStorage(STORAGE_KEYS.MATCH_RESULTS, []);
  writeStorage(STORAGE_KEYS.MATCH_RESULTS, [record, ...all].slice(0, 20));
  return record;
}

export function getMatchResultById(matchId) {
  const all = readStorage(STORAGE_KEYS.MATCH_RESULTS, []);
  return all.find((item) => item.matchId === matchId) || all[0] || null;
}
