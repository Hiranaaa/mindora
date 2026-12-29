import { getSettings } from '../services/storage.js';

let audioCtx = null;
let masterBus = null;
let noiseBufferCache = null;
let keyImpulseCache = null;
let unlockListenersAttached = false;
let toneFiredInCurrentClick = false;
let resetFlagTimer = null;
let htmlSessionPrimed = false;
let webAudioUnlocked = false;
let htmlAudioPool = [];
let htmlPoolCursor = 0;
let activeSoundProfile = 'global';
let activeTypingStyle = 'mechanical';
let keyStrokeSeq = 0;
let pitchStepCursor = 0;
let noteStepCursor = 0;

const waveUriCache = new Map();
const rawSampleCache = new Map();
const rawSampleLoading = new Map();
const decodedSampleCache = new Map();
const decodedSampleLoading = new Map();

// 1-sample silent WAV (unlocked cleanly inside iOS user gestures to switch AVAudioSession to playback)
const SILENT_WAV_URI = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

export const TYPING_SWITCH_STYLES = ['mechanical', 'creamy', 'typewriter'];

export const SAMPLE_FILES = {
  'tr-mech-1': 'tr-mech-1.wav',
  'tr-mech-2': 'tr-mech-2.wav',
  'tr-mech-space': 'tr-mech-space.wav',
  'tr-mech-del': 'tr-mech-del.wav',
  'tr-creamy-1': 'tr-creamy-1.wav',
  'tr-creamy-2': 'tr-creamy-2.wav',
  'tr-creamy-space': 'tr-creamy-space.wav',
  'tr-creamy-del': 'tr-creamy-del.wav',
  'tr-tw-1': 'tr-tw-1.wav',
  'tr-tw-2': 'tr-tw-2.wav',
  'tr-tw-space': 'tr-tw-space.wav',
  'tr-tw-del': 'tr-tw-del.wav',
  'tr-bell': 'tr-bell.wav',
  'card-play': 'card-play.wav',
  'card-slide': 'card-slide.wav',
  'card-shuffle': 'card-shuffle.wav',
  swoosh: 'swoosh.wav',
  pop: 'pop.wav',
  'chess-move': 'chess-move.wav',
  'chess-capture': 'chess-capture.wav',
  'chess-check': 'chess-check.wav',
  'chess-win': 'chess-win.wav',
  'chip-lay': 'chip-lay.wav',
  'chip-clack': 'chip-clack.wav',
  'chip-stack': 'chip-stack.wav',
  'dice-roll': 'dice-roll.wav',
  woodblock: 'woodblock.wav',
  kalimba: 'kalimba.wav',
  'glass-chime': 'glass-chime.wav',
  'bell-ding': 'bell-ding.wav',
  'ceramic-tap': 'ceramic-tap.wav',
  'ui-click': 'ui-click.wav',
  'ui-switch': 'ui-switch.wav',
  'quiz-correct': 'quiz-correct.wav',
  'quiz-wrong': 'quiz-wrong.wav',
  erase: 'erase.wav',
  'ludo-hop': 'ludo-hop.mp3',
  'ludo-knock': 'ludo-knock.mp3',
  'win-fanfare': 'win-fanfare.mp3'
};

const PROFILE_PRELOADS = {
  global: ['ui-click'],
  'typing-race': [
    'tr-mech-1', 'tr-mech-2', 'tr-mech-space', 'tr-mech-del', 'tr-bell',
    'tr-creamy-1', 'tr-creamy-2', 'tr-creamy-space', 'tr-creamy-del',
    'tr-tw-1', 'tr-tw-2', 'tr-tw-space', 'tr-tw-del',
    'ui-click'
  ],
  uno: ['card-play', 'card-slide', 'card-shuffle', 'swoosh', 'pop', 'bell-ding', 'ludo-knock', 'win-fanfare'],
  'uno-2v2': ['card-play', 'card-slide', 'card-shuffle', 'swoosh', 'pop', 'bell-ding', 'ludo-knock', 'win-fanfare'],
  chess: ['chess-move', 'chess-capture', 'chess-check', 'chess-win', 'ceramic-tap'],
  checkers: ['chip-lay', 'chip-clack', 'chip-stack', 'bell-ding', 'win-fanfare'],
  ludo: ['dice-roll', 'ludo-hop', 'ludo-knock', 'woodblock', 'win-fanfare'],
  'tic-tac-toe': ['woodblock', 'pop', 'quiz-correct', 'quiz-wrong'],
  'connect-four': ['chip-clack', 'chip-lay', 'win-fanfare'],
  sudoku: ['ui-click', 'kalimba', 'glass-chime', 'erase', 'woodblock', 'bell-ding'],
  'memory-match': ['card-slide', 'card-shuffle', 'pop', 'bell-ding', 'quiz-correct', 'ceramic-tap', 'win-fanfare'],
  'memory-battle': ['card-slide', 'card-shuffle', 'pop', 'bell-ding', 'quiz-correct', 'ceramic-tap', 'win-fanfare'],
  'math-challenge': ['ui-switch', 'quiz-correct', 'quiz-wrong', 'bell-ding', 'win-fanfare'],
  'quiz-battle': ['ui-click', 'quiz-correct', 'quiz-wrong', 'bell-ding', 'win-fanfare'],
  'spot-difference': ['ceramic-tap', 'bell-ding', 'quiz-wrong', 'win-fanfare'],
  'visual-search': ['ui-switch', 'quiz-correct', 'quiz-wrong', 'win-fanfare'],
  'reaction-test': ['ui-click', 'bell-ding', 'quiz-wrong', 'win-fanfare'],
  'shape-rotation': ['swoosh', 'chip-lay', 'quiz-wrong', 'win-fanfare'],
  'attention-challenge': ['pop', 'quiz-correct', 'quiz-wrong', 'win-fanfare'],
  'word-scramble': ['tr-mech-1', 'tr-mech-2', 'tr-mech-del', 'quiz-correct', 'quiz-wrong', 'win-fanfare'],
  'number-sequence': ['kalimba', 'glass-chime', 'quiz-wrong', 'win-fanfare'],
  'iq-logic': ['kalimba', 'glass-chime', 'quiz-wrong', 'win-fanfare']
};

function canFetchAudioInBrowser(force = false) {
  if (force) return typeof fetch === 'function';
  if (typeof window === 'undefined' || typeof fetch !== 'function') return false;
  if (import.meta?.env?.VITEST) return false;
  return /^https?:$/.test(window.location?.protocol || '');
}

function getSampleUrl(sampleKey) {
  const file = SAMPLE_FILES[sampleKey];
  if (!file) return null;
  if (typeof document !== 'undefined' && document.baseURI) {
    try {
      return new URL(`sfx/${file}`, document.baseURI).href;
    } catch {
      // Fallback below
    }
  }
  return `./sfx/${file}`;
}

function ensureRawSampleLoaded(sampleKey, force = false) {
  if (rawSampleCache.has(sampleKey)) return Promise.resolve(rawSampleCache.get(sampleKey));
  if (rawSampleLoading.has(sampleKey)) return rawSampleLoading.get(sampleKey);
  if (!canFetchAudioInBrowser(force)) return Promise.resolve(null);
  const url = getSampleUrl(sampleKey);
  if (!url) return Promise.resolve(null);

  const p = fetch(url)
    .then((res) => (res && res.ok ? res.arrayBuffer() : null))
    .then((buf) => {
      rawSampleLoading.delete(sampleKey);
      if (buf && buf.byteLength > 0) {
        rawSampleCache.set(sampleKey, buf);
        return buf;
      }
      return null;
    })
    .catch(() => {
      rawSampleLoading.delete(sampleKey);
      return null;
    });

  rawSampleLoading.set(sampleKey, p);
  return p;
}

function decodeSampleBuffer(ctx, sampleKey, force = false) {
  if (!ctx || typeof ctx.decodeAudioData !== 'function') return Promise.resolve(null);
  const existing = decodedSampleCache.get(sampleKey);
  if (existing && existing.ctx === ctx) return Promise.resolve(existing.buffer);
  if (!rawSampleCache.has(sampleKey) && !rawSampleLoading.has(sampleKey) && !canFetchAudioInBrowser(force)) {
    return Promise.resolve(null);
  }
  const loading = decodedSampleLoading.get(sampleKey);
  if (loading && loading.ctx === ctx) return loading.promise;

  const promise = ensureRawSampleLoaded(sampleKey, force)
    .then((raw) => {
      if (!raw || typeof ctx.decodeAudioData !== 'function') return null;
      return ctx.decodeAudioData(raw.slice(0));
    })
    .then((decoded) => {
      decodedSampleLoading.delete(sampleKey);
      if (decoded) {
        decodedSampleCache.set(sampleKey, { ctx, buffer: decoded });
      }
      return decoded || null;
    })
    .catch(() => {
      decodedSampleLoading.delete(sampleKey);
      return null;
    });

  decodedSampleLoading.set(sampleKey, { ctx, promise });
  return promise;
}

export function preloadSoundProfile(profile = activeSoundProfile, { force = false } = {}) {
  const keys = PROFILE_PRELOADS[profile] || PROFILE_PRELOADS.global;
  const ctx = getAudioContext();
  return Promise.all(
    keys.map((key) => (ctx ? decodeSampleBuffer(ctx, key, force) : ensureRawSampleLoaded(key, force)))
  );
}

export function setSoundProfile(profile = 'global') {
  activeSoundProfile = profile || 'global';
  noteStepCursor = 0;
  preloadSoundProfile(activeSoundProfile);
}

export function getSoundProfile() {
  return activeSoundProfile;
}

export function setTypingSwitchStyle(style = 'mechanical') {
  activeTypingStyle = TYPING_SWITCH_STYLES.includes(style) ? style : 'mechanical';
  if (activeSoundProfile === 'typing-race') {
    preloadSoundProfile('typing-race');
  }
}

export function getTypingSwitchStyle() {
  return activeTypingStyle;
}

export function __resetAudioForTest() {
  audioCtx = null;
  masterBus = null;
  noiseBufferCache = null;
  keyImpulseCache = null;
  toneFiredInCurrentClick = false;
  if (resetFlagTimer) clearTimeout(resetFlagTimer);
  resetFlagTimer = null;
  htmlSessionPrimed = false;
  webAudioUnlocked = false;
  htmlAudioPool = [];
  htmlPoolCursor = 0;
  activeSoundProfile = 'global';
  activeTypingStyle = 'mechanical';
  keyStrokeSeq = 0;
  pitchStepCursor = 0;
  noteStepCursor = 0;
  waveUriCache.clear();
  rawSampleCache.clear();
  rawSampleLoading.clear();
  decodedSampleCache.clear();
  decodedSampleLoading.clear();
}

export function didToneFireInCurrentClick() {
  return toneFiredInCurrentClick;
}

function noteToneFired() {
  toneFiredInCurrentClick = true;
  if (resetFlagTimer) clearTimeout(resetFlagTimer);
  resetFlagTimer = setTimeout(() => {
    toneFiredInCurrentClick = false;
    resetFlagTimer = null;
  }, 0);
}

function ensurePlaybackAudioSession() {
  try {
    if (typeof navigator !== 'undefined' && navigator.audioSession && navigator.audioSession.type !== 'playback') {
      navigator.audioSession.type = 'playback';
    }
  } catch {
    // Ignore unsupported audioSession environments
  }
}

function primeHtmlAudioSession() {
  if (htmlSessionPrimed || typeof Audio === 'undefined') return;
  htmlSessionPrimed = true;
  try {
    const el = new Audio(SILENT_WAV_URI);
    el.setAttribute?.('playsinline', '');
    el.volume = 0.01;
    const playRes = el.play?.();
    if (playRes && typeof playRes.catch === 'function') {
      playRes.catch(() => {
        htmlSessionPrimed = false;
      });
    }
  } catch {
    htmlSessionPrimed = false;
  }
}

function encodeMonoWavUri(samples, sampleRate = 22050) {
  const numSamples = samples.length;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);
  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 2, true);
  for (let i = 0; i < numSamples; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, clamped * 0x7fff, true);
  }
  const bytes = new Uint8Array(buffer);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) {
    bin += String.fromCharCode(bytes[i]);
  }
  if (typeof btoa === 'function') {
    return `data:audio/wav;base64,${btoa(bin)}`;
  }
  return SILENT_WAV_URI;
}

function buildFallbackWaveUri(type, profile = 'global') {
  const cacheKey = `${profile}:${activeTypingStyle}:${type}`;
  if (waveUriCache.has(cacheKey)) return waveUriCache.get(cacheKey);
  const sr = 22050;
  let durationSec = 0.085;
  let notes = [{ f0: 540, f1: 720, amp: 0.42, start: 0, len: 0.075, noise: 0 }];

  if (type === 'key' || type === 'keySpace' || type === 'keyBackspace') {
    const isSpace = type === 'keySpace';
    const isBack = type === 'keyBackspace';
    const style = activeTypingStyle;
    const bodyStart = style === 'creamy'
      ? (isSpace ? 138 : isBack ? 185 : 205)
      : style === 'typewriter'
        ? (isSpace ? 210 : isBack ? 320 : 380)
        : (isSpace ? 160 : isBack ? 235 : 265);
    durationSec = isSpace ? 0.045 : 0.036;
    notes = [
      {
        f0: bodyStart,
        f1: bodyStart * 0.36,
        amp: style === 'creamy' ? 0.56 : 0.46,
        start: 0,
        len: isSpace ? 0.034 : 0.024,
        noise: style === 'typewriter' ? 0.85 : style === 'creamy' ? 0.42 : 0.68,
        sharpNoise: true
      }
    ];
    if (isSpace || style === 'typewriter') {
      notes.push({
        f0: bodyStart * 1.45,
        f1: bodyStart * 0.5,
        amp: 0.24,
        start: 0.009,
        len: 0.018,
        noise: 0.45,
        sharpNoise: true
      });
    }
  } else if (type === 'keyError') {
    durationSec = 0.055;
    notes = [
      { f0: 175, f1: 105, amp: 0.42, start: 0, len: 0.048, noise: 0.14, sharpNoise: true }
    ];
  } else if (type === 'error') {
    durationSec = 0.15;
    notes = profile === 'sudoku'
      ? [{ f0: 220, f1: 145, amp: 0.42, start: 0, len: 0.12, noise: 0 }]
      : [{ f0: 245, f1: 145, amp: 0.5, start: 0, len: 0.14, noise: 0.08 }];
  } else if (type === 'cardPlay' || type === 'pieceMove') {
    const isChess = profile === 'chess';
    const isCheckers = profile === 'checkers';
    durationSec = 0.085;
    notes = [
      {
        f0: isChess ? 225 : isCheckers ? 395 : 430,
        f1: isChess ? 76 : isCheckers ? 155 : 180,
        amp: 0.58,
        start: 0,
        len: isChess ? 0.072 : 0.055,
        noise: isChess ? 0.16 : 0.36,
        sharpNoise: true
      }
    ];
  } else if (type === 'cardDraw' || type === 'cardFlip' || type === 'cardDeal' || type === 'shuffle') {
    durationSec = 0.085;
    notes = [{ f0: 510, f1: 880, amp: 0.38, start: 0, len: 0.075, noise: 0.3, sharpNoise: true }];
  } else if (type === 'discDrop') {
    durationSec = 0.16;
    notes = [
      { f0: 660, f1: 240, amp: 0.52, start: 0, len: 0.065, noise: 0.16 },
      { f0: 440, f1: 220, amp: 0.36, start: 0.055, len: 0.06, noise: 0.12 }
    ];
  } else if (type === 'success' || type === 'combo' || type === 'tokenHop' || type === 'wordComplete') {
    durationSec = type === 'combo' ? 0.24 : 0.17;
    notes = [
      { f0: 587.33, f1: 587.33, amp: 0.42, start: 0, len: 0.08, noise: 0 },
      { f0: 880, f1: 987.77, amp: 0.48, start: 0.055, len: 0.11, noise: 0 }
    ];
  } else if (type === 'win' || type === 'rowComplete' || type === 'king' || type === 'uno' || type === 'wild') {
    durationSec = 0.34;
    notes = [
      { f0: 523.25, f1: 523.25, amp: 0.4, start: 0, len: 0.1, noise: 0 },
      { f0: 659.25, f1: 659.25, amp: 0.4, start: 0.07, len: 0.1, noise: 0 },
      { f0: 783.99, f1: 783.99, amp: 0.42, start: 0.14, len: 0.12, noise: 0 },
      { f0: 1046.5, f1: 1046.5, amp: 0.48, start: 0.21, len: 0.13, noise: 0 }
    ];
  } else if (type === 'lose') {
    durationSec = 0.34;
    notes = [
      { f0: 392, f1: 370, amp: 0.42, start: 0, len: 0.11, noise: 0 },
      { f0: 349.23, f1: 330, amp: 0.42, start: 0.1, len: 0.11, noise: 0 },
      { f0: 293.66, f1: 246.94, amp: 0.44, start: 0.2, len: 0.14, noise: 0 }
    ];
  } else if (type === 'capture' || type === 'diceRoll' || type === 'catch') {
    durationSec = 0.16;
    notes = [
      { f0: 520, f1: 210, amp: 0.54, start: 0, len: 0.085, noise: 0.28, sharpNoise: true },
      { f0: 740, f1: 420, amp: 0.36, start: 0.05, len: 0.085, noise: 0.12 }
    ];
  }

  const total = Math.max(1, Math.floor(sr * durationSec));
  const out = new Float32Array(total);
  notes.forEach((n) => {
    const startIdx = Math.floor(n.start * sr);
    const lenIdx = Math.floor(n.len * sr);
    let phase = 0;
    for (let i = 0; i < lenIdx && startIdx + i < total; i += 1) {
      const p = i / lenIdx;
      const decay = n.sharpNoise ? 6.2 : 3.6;
      const env = Math.min(1, i / (sr * 0.0018)) * Math.exp(-p * decay);
      const freq = n.f0 + (n.f1 - n.f0) * p;
      phase += (2 * Math.PI * freq) / sr;
      const sig = Math.sin(phase) + (n.sharpNoise ? 0.15 : 0.3) * Math.sin(phase * 2);
      const noiseEnv = n.sharpNoise ? Math.exp(-p * 15) : Math.exp(-p * 9);
      const click = n.noise ? (Math.random() * 2 - 1) * n.noise * noiseEnv : 0;
      out[startIdx + i] += (sig * n.amp + click) * env;
    }
  });
  const uri = encodeMonoWavUri(out, sr);
  waveUriCache.set(cacheKey, uri);
  return uri;
}

function resolveSampleKeyForAction(type, profile) {
  if (type === 'key' || type === 'keySpace' || type === 'keyBackspace') {
    const prefix = activeTypingStyle === 'creamy'
      ? 'tr-creamy'
      : activeTypingStyle === 'typewriter'
        ? 'tr-tw'
        : 'tr-mech';
    if (type === 'keySpace') return `${prefix}-space`;
    if (type === 'keyBackspace') return `${prefix}-del`;
    keyStrokeSeq = (keyStrokeSeq + 1) % 64;
    return `${prefix}-${(keyStrokeSeq % 2) + 1}`;
  }

  if (type === 'keyError') {
    const prefix = activeTypingStyle === 'creamy'
      ? 'tr-creamy'
      : activeTypingStyle === 'typewriter'
        ? 'tr-tw'
        : 'tr-mech';
    return `${prefix}-del`;
  }

  if (profile === 'typing-race') {
    if (type === 'win' || type === 'success') return 'tr-bell';
    if (type === 'tap' || type === 'click' || type === 'uiTap') return 'ui-click';
  }
  if (profile === 'word-scramble') {
    if (type === 'tap' || type === 'click') return resolveSampleKeyForAction('key', profile);
    if (type === 'success') return 'quiz-correct';
    if (type === 'error') return 'quiz-wrong';
    if (type === 'win') return 'win-fanfare';
  }
  if (profile === 'uno' || profile === 'uno-2v2') {
    if (type === 'cardPlay') return 'card-play';
    if (type === 'cardDraw' || type === 'cardDeal') return 'card-slide';
    if (type === 'shuffle') return 'card-shuffle';
    if (type === 'skip') return 'swoosh';
    if (type === 'wild') return 'bell-ding';
    if (type === 'uno') return 'win-fanfare';
    if (type === 'emote') return 'pop';
    if (type === 'capture' || type === 'catch') return 'ludo-knock';
    if (type === 'win') return 'win-fanfare';
  }
  if (profile === 'chess') {
    if (type === 'uiTap' || type === 'tap') return 'ceramic-tap';
    if (type === 'pieceMove') return 'chess-move';
    if (type === 'capture') return 'chess-capture';
    if (type === 'king') return 'chess-check';
    if (type === 'win') return 'chess-win';
  }
  if (profile === 'checkers') {
    if (type === 'uiTap' || type === 'tap') return 'chip-lay';
    if (type === 'pieceMove') return 'chip-lay';
    if (type === 'capture') return 'chip-clack';
    if (type === 'king') return 'chip-stack';
    if (type === 'win') return 'win-fanfare';
  }
  if (profile === 'ludo') {
    if (type === 'diceRoll') return 'dice-roll';
    if (type === 'tokenHop') return 'ludo-hop';
    if (type === 'capture') return 'ludo-knock';
    if (type === 'success') return 'woodblock';
    if (type === 'king' || type === 'win') return 'win-fanfare';
  }
  if (profile === 'tic-tac-toe') {
    if (type === 'pieceMove') {
      noteStepCursor = (noteStepCursor + 1) % 2;
      return noteStepCursor === 0 ? 'woodblock' : 'pop';
    }
    if (type === 'win' || type === 'success') return 'quiz-correct';
  }
  if (profile === 'connect-four') {
    if (type === 'discDrop') return 'chip-clack';
    if (type === 'win') return 'win-fanfare';
  }
  if (profile === 'sudoku') {
    if (type === 'tap') return 'ui-click';
    if (type === 'erase') return 'erase';
    if (type === 'success') return 'kalimba';
    if (type === 'rowComplete') return 'glass-chime';
    if (type === 'error') return 'woodblock';
    if (type === 'win') return 'bell-ding';
  }
  if (profile === 'memory-match' || profile === 'memory-battle') {
    if (type === 'cardDeal') return 'card-shuffle';
    if (type === 'cardFlip') return 'card-slide';
    if (type === 'success') return 'pop';
    if (type === 'combo') return 'quiz-correct';
    if (type === 'error') return 'ceramic-tap';
    if (type === 'win') return 'win-fanfare';
  }
  if (profile === 'math-challenge') {
    if (type === 'tap' || type === 'click') return 'ui-switch';
    if (type === 'success') return 'quiz-correct';
    if (type === 'combo') return 'bell-ding';
    if (type === 'error') return 'quiz-wrong';
    if (type === 'win') return 'win-fanfare';
  }
  if (profile === 'quiz-battle') {
    if (type === 'tap' || type === 'click') return 'ui-click';
    if (type === 'success' || type === 'combo') return 'quiz-correct';
    if (type === 'error') return 'quiz-wrong';
    if (type === 'win') return 'win-fanfare';
  }
  if (profile === 'spot-difference') {
    if (type === 'success') return 'bell-ding';
    if (type === 'error') return 'quiz-wrong';
    if (type === 'win') return 'win-fanfare';
  }
  if (profile === 'visual-search') {
    if (type === 'success') return 'quiz-correct';
    if (type === 'error') return 'quiz-wrong';
    if (type === 'win') return 'win-fanfare';
  }
  if (profile === 'shape-rotation') {
    if (type === 'success') return 'chip-lay';
    if (type === 'error') return 'quiz-wrong';
    if (type === 'win') return 'win-fanfare';
  }
  if (profile === 'attention-challenge') {
    if (type === 'success') return 'pop';
    if (type === 'error') return 'quiz-wrong';
    if (type === 'win') return 'win-fanfare';
  }
  if (profile === 'number-sequence' || profile === 'iq-logic') {
    if (type === 'success') return 'kalimba';
    if (type === 'error') return 'quiz-wrong';
    if (type === 'win') return 'win-fanfare';
  }
  if (profile === 'reaction-test') {
    if (type === 'tap') return 'ui-click';
    if (type === 'error') return 'quiz-wrong';
    if (type === 'win') return 'win-fanfare';
  }
  if (type === 'erase') return 'erase';
  if (type === 'uiTap' || type === 'nav') return 'ui-click';
  return null;
}

function playHtmlWaveFallback(type, profile) {
  if (typeof Audio === 'undefined') return false;
  try {
    const sampleKey = canFetchAudioInBrowser(false) ? resolveSampleKeyForAction(type, profile) : null;
    const sampleUri = sampleKey ? getSampleUrl(sampleKey) : null;
    const uri = sampleUri || buildFallbackWaveUri(type, profile);
    if (!uri || uri === SILENT_WAV_URI) return false;
    let el = htmlAudioPool[htmlPoolCursor];
    if (!el) {
      el = new Audio();
      el.setAttribute?.('playsinline', '');
      htmlAudioPool[htmlPoolCursor] = el;
    }
    htmlPoolCursor = (htmlPoolCursor + 1) % 6;
    el.pause?.();
    el.src = uri;
    el.currentTime = 0;
    el.volume = 0.85;
    const res = el.play?.();
    if (res && typeof res.catch === 'function') res.catch(() => {});
    return true;
  } catch {
    return false;
  }
}

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
    masterBus = null;
  }
  return audioCtx;
}

function getMasterOutput(ctx) {
  if (masterBus && masterBus.context === ctx) return masterBus.input;
  if (typeof ctx.createDynamicsCompressor === 'function' && typeof ctx.createGain === 'function') {
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.setValueAtTime(-10, ctx.currentTime);
    comp.knee.setValueAtTime(10, ctx.currentTime);
    comp.ratio.setValueAtTime(2.3, ctx.currentTime);
    comp.attack.setValueAtTime(0.002, ctx.currentTime);
    comp.release.setValueAtTime(0.065, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(1.12, ctx.currentTime);

    comp.connect(gain);
    gain.connect(ctx.destination);
    masterBus = { context: ctx, input: comp };
    return comp;
  }
  return ctx.destination;
}

function playSilentUnlockBuffer(ctx) {
  try {
    if (typeof ctx.createBuffer !== 'function' || typeof ctx.createBufferSource !== 'function') return;
    const buffer = ctx.createBuffer(1, 1, Math.max(22050, ctx.sampleRate || 44100));
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(ctx.destination);
    src.start(0);
  } catch {
    // Ignore silent buffer fallback issues
  }
}

export function unlockAudio() {
  ensurePlaybackAudioSession();
  primeHtmlAudioSession();
  const ctx = getAudioContext();
  if (!ctx) return null;
  if (ctx.state === 'running' && webAudioUnlocked) return ctx;
  if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
    webAudioUnlocked = false;
    ctx.resume?.().then(() => {
      if (ctx.state === 'running') {
        webAudioUnlocked = true;
        preloadSoundProfile(activeSoundProfile);
      }
    }).catch(() => {});
  } else if (ctx.state === 'running') {
    webAudioUnlocked = true;
  }
  playSilentUnlockBuffer(ctx);
  preloadSoundProfile(activeSoundProfile);
  return ctx;
}

export function initGlobalAudioUnlock() {
  if (unlockListenersAttached || typeof document === 'undefined') return;
  unlockListenersAttached = true;
  ensurePlaybackAudioSession();
  const handleGesture = () => {
    unlockAudio();
  };
  ['touchend', 'pointerdown', 'touchstart', 'keydown', 'click'].forEach((evt) => {
    document.addEventListener(evt, handleGesture, { capture: true, passive: true });
  });
}

function playSample(ctx, dest, sampleKey, { gain = 0.88, rate = 1.0, delay = 0, lowpassHz = 0 } = {}) {
  const entry = decodedSampleCache.get(sampleKey);
  if (!entry || entry.ctx !== ctx || !entry.buffer || typeof ctx.createBufferSource !== 'function') {
    decodeSampleBuffer(ctx, sampleKey);
    return false;
  }
  const src = ctx.createBufferSource();
  src.buffer = entry.buffer;
  if (src.playbackRate && typeof rate === 'number' && Number.isFinite(rate)) {
    src.playbackRate.value = rate;
  }
  const g = typeof ctx.createGain === 'function' ? ctx.createGain() : null;
  if (g) {
    g.gain.setValueAtTime(gain, ctx.currentTime + delay);
    g.connect(dest);
  }
  const target = g || dest;
  if (lowpassHz > 0 && typeof ctx.createBiquadFilter === 'function') {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(lowpassHz, ctx.currentTime + delay);
    lp.Q.setValueAtTime(0.7, ctx.currentTime + delay);
    src.connect(lp);
    lp.connect(target);
  } else {
    src.connect(target);
  }
  src.start(ctx.currentTime + delay);
  return true;
}

function getNoiseBuffer(ctx) {
  if (noiseBufferCache && noiseBufferCache.sampleRate === ctx.sampleRate) {
    return noiseBufferCache;
  }
  const length = Math.max(1, Math.floor((ctx.sampleRate || 44100) * 0.08));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate || 44100);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.34));
  }
  noiseBufferCache = buffer;
  return buffer;
}

function getKeyImpulseBuffer(ctx) {
  const sr = ctx.sampleRate || 44100;
  if (keyImpulseCache && keyImpulseCache.sampleRate === sr) {
    return keyImpulseCache;
  }
  const length = Math.max(1, Math.floor(sr * 0.028));
  const buffer = ctx.createBuffer(1, length, sr);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    const t = i / sr;
    const stemClick = t < 0.0024 ? Math.exp(-t / 0.00075) : 0;
    const housingScatter = Math.exp(-((t - 0.0055) ** 2) / (2 * 0.0028 ** 2)) * 0.45;
    data[i] = (Math.random() * 2 - 1) * (stemClick + housingScatter);
  }
  keyImpulseCache = buffer;
  return buffer;
}

function spawnOsc(ctx, dest, { type = 'sine', startFreq, endFreq = null, gain = 0.22, delay = 0, duration = 0.14 }) {
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(startFreq, t0);
  if (endFreq && endFreq !== startFreq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + duration);
  }
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + Math.min(0.004, duration * 0.22));
  g.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
  osc.connect(g);
  g.connect(dest);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

function spawnNoise(
  ctx,
  dest,
  { filterType = 'bandpass', freq = 2200, q = 1.4, gain = 0.28, delay = 0, duration = 0.055, impulse = false }
) {
  if (typeof ctx.createBufferSource !== 'function' || typeof ctx.createBuffer !== 'function') return;
  const t0 = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = impulse ? getKeyImpulseBuffer(ctx) : getNoiseBuffer(ctx);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
  g.connect(dest);

  if (typeof ctx.createBiquadFilter === 'function') {
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, t0);
    filter.Q.setValueAtTime(q, t0);
    src.connect(filter);
    filter.connect(g);
  } else {
    src.connect(g);
  }

  src.start(t0);
  src.stop(t0 + duration + 0.015);
}

function playMechanicalKey(ctx, dest, variant = 'key') {
  pitchStepCursor = (pitchStepCursor + 1) % 64;
  const organicCurve = [0.988, 1.008, 0.994, 1.012, 0.986, 1.01, 0.995, 1.006];
  const pitch = organicCurve[pitchStepCursor % organicCurve.length] * (0.994 + Math.random() * 0.012);

  if (variant === 'keyError') {
    const sampleKey = resolveSampleKeyForAction('key', activeSoundProfile);
    if (playSample(ctx, dest, sampleKey, { gain: 0.68, rate: 0.85, lowpassHz: 950 })) {
      return;
    }

    spawnNoise(ctx, dest, { filterType: 'lowpass', freq: 1100, q: 0.8, gain: 0.26, duration: 0.022, impulse: true });
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 175, endFreq: 96, gain: 0.28, duration: 0.048 });
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 138, endFreq: 92, gain: 0.14, delay: 0.014, duration: 0.045 });
    return;
  }

  const sampleKey = resolveSampleKeyForAction(variant, activeSoundProfile);
  if (playSample(ctx, dest, sampleKey, { gain: variant === 'keySpace' ? 0.94 : 0.9, rate: pitch })) {
    return;
  }

  const style = activeTypingStyle;
  if (variant === 'keyBackspace') {
    spawnNoise(ctx, dest, { filterType: 'bandpass', freq: 3150 * pitch, q: 1.7, gain: 0.52, duration: 0.024, impulse: true });
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 235 * pitch, endFreq: 98, gain: 0.42, duration: 0.026 });
    spawnOsc(ctx, dest, { type: 'sine', startFreq: 520 * pitch, endFreq: 280, gain: 0.16, delay: 0.008, duration: 0.016 });
    return;
  }

  if (variant === 'keySpace') {
    const spaceBody = style === 'creamy' ? 142 : style === 'typewriter' ? 215 : 168;
    const spaceClick = style === 'creamy' ? 1480 : style === 'typewriter' ? 3100 : 1950;
    spawnNoise(ctx, dest, { filterType: 'bandpass', freq: spaceClick * pitch, q: 1.35, gain: 0.58, duration: 0.028, impulse: true });
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: spaceBody * pitch, endFreq: 68, gain: 0.52, duration: 0.032 });
    spawnNoise(ctx, dest, { filterType: 'highpass', freq: 2550, q: 1.0, gain: 0.24, delay: 0.009, duration: 0.018, impulse: true });
    return;
  }

  if (style === 'creamy') {
    spawnNoise(ctx, dest, { filterType: 'bandpass', freq: 1850 * pitch, q: 1.3, gain: 0.42, duration: 0.022, impulse: true });
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 215 * pitch, endFreq: 74, gain: 0.52, duration: 0.028 });
    spawnOsc(ctx, dest, { type: 'sine', startFreq: 420 * pitch, endFreq: 180, gain: 0.16, duration: 0.016 });
    return;
  }

  if (style === 'typewriter') {
    spawnNoise(ctx, dest, { filterType: 'bandpass', freq: 4100 * pitch, q: 2.1, gain: 0.68, duration: 0.022, impulse: true });
    spawnNoise(ctx, dest, { filterType: 'highpass', freq: 5200, q: 0.8, gain: 0.34, duration: 0.014, impulse: true });
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 375 * pitch, endFreq: 118, gain: 0.38, duration: 0.022 });
    return;
  }

  spawnNoise(ctx, dest, { filterType: 'bandpass', freq: 3350 * pitch, q: 1.65, gain: 0.6, duration: 0.022, impulse: true });
  spawnNoise(ctx, dest, { filterType: 'highpass', freq: 4500, q: 0.9, gain: 0.28, duration: 0.012, impulse: true });
  spawnOsc(ctx, dest, { type: 'triangle', startFreq: 270 * pitch, endFreq: 92, gain: 0.46, duration: 0.024 });
}

function playArpeggio(ctx, dest, freqs, { type = 'triangle', gain = 0.2, step = 0.065, duration = 0.2 } = {}) {
  freqs.forEach((freq, i) => {
    spawnOsc(ctx, dest, { type, startFreq: freq, gain, delay: i * step, duration });
  });
}

function dispatchSampleFirst(ctx, dest, type, profile) {
  const sampleKey = resolveSampleKeyForAction(type, profile);
  if (!sampleKey) return false;

  if (profile === 'sudoku' && type === 'success') {
    const rates = [1.0, 1.122, 1.26, 1.498, 1.682];
    const rate = rates[noteStepCursor % rates.length];
    noteStepCursor = (noteStepCursor + 1) % rates.length;
    return playSample(ctx, dest, sampleKey, { gain: 0.78, rate });
  }
  if (profile === 'sudoku' && type === 'error') {
    return playSample(ctx, dest, sampleKey, { gain: 0.52, rate: 0.64 });
  }
  if (profile === 'ludo' && type === 'tokenHop') {
    const hopRates = [0.95, 1.03, 1.1, 1.18, 1.25];
    const rate = hopRates[noteStepCursor % hopRates.length];
    noteStepCursor = (noteStepCursor + 1) % hopRates.length;
    return playSample(ctx, dest, sampleKey, { gain: 0.8, rate });
  }
  if (profile === 'chess' && (type === 'uiTap' || type === 'tap')) {
    return playSample(ctx, dest, sampleKey, { gain: 0.42, rate: 0.9 });
  }
  if (profile === 'checkers' && type === 'uiTap') {
    return playSample(ctx, dest, sampleKey, { gain: 0.46, rate: 1.16 });
  }
  if (profile === 'uno' || profile === 'uno-2v2') {
    if (type === 'uno') return playSample(ctx, dest, sampleKey, { gain: 0.82, rate: 1.15 });
    if (type === 'capture' || type === 'catch') {
      const a = playSample(ctx, dest, 'card-play', { gain: 0.7, rate: 0.92 });
      const b = playSample(ctx, dest, sampleKey, { gain: 0.72, rate: 1.0 });
      return a || b;
    }
  }
  if (profile === 'memory-match' || profile === 'memory-battle') {
    if (type === 'cardFlip') return playSample(ctx, dest, sampleKey, { gain: 0.76, rate: 1.14 });
    if (type === 'error') return playSample(ctx, dest, sampleKey, { gain: 0.55, rate: 0.74 });
  }
  if (profile === 'math-challenge' && (type === 'tap' || type === 'click')) {
    return playSample(ctx, dest, sampleKey, { gain: 0.68, rate: 1.18 });
  }
  if (profile === 'connect-four' && type === 'discDrop') {
    return playSample(ctx, dest, sampleKey, { gain: 0.88, rate: 0.92 });
  }
  if (type === 'uiTap' || type === 'nav') {
    return playSample(ctx, dest, sampleKey, { gain: 0.48, rate: type === 'nav' ? 1.08 : 1.0 });
  }

  return playSample(ctx, dest, sampleKey, { gain: 0.86, rate: 1.0 });
}

function dispatchGameTone(ctx, dest, type, profile) {
  if (dispatchSampleFirst(ctx, dest, type, profile)) {
    return true;
  }

  if (profile === 'typing-race') {
    if (type === 'wordComplete') {
      spawnNoise(ctx, dest, { filterType: 'bandpass', freq: 2400, q: 1.5, gain: 0.14, duration: 0.014, impulse: true });
      spawnOsc(ctx, dest, { type: 'sine', startFreq: 880, endFreq: 880, gain: 0.04, duration: 0.036 });
      return true;
    }
    if (type === 'win' || type === 'success') {
      spawnOsc(ctx, dest, { type: 'sine', startFreq: 2093, gain: 0.24, duration: 0.28 });
      spawnOsc(ctx, dest, { type: 'triangle', startFreq: 3135.96, gain: 0.1, duration: 0.2 });
      playArpeggio(ctx, dest, [523.25, 659.25, 783.99, 1046.5], { delay: 0, step: 0.07, gain: 0.18, duration: 0.22 });
      return true;
    }
    if (type === 'tap' || type === 'click' || type === 'uiTap') {
      spawnNoise(ctx, dest, { filterType: 'bandpass', freq: 2600, q: 1.5, gain: 0.18, duration: 0.015, impulse: true });
      spawnOsc(ctx, dest, { type: 'triangle', startFreq: 640, endFreq: 420, gain: 0.15, duration: 0.038 });
      return true;
    }
  }

  if (profile === 'chess') {
    if (type === 'uiTap' || type === 'tap' || type === 'click') {
      spawnNoise(ctx, dest, { filterType: 'bandpass', freq: 1200, q: 1.6, gain: 0.16, duration: 0.016, impulse: true });
      spawnOsc(ctx, dest, { type: 'sine', startFreq: 330, endFreq: 185, gain: 0.18, duration: 0.042 });
      return true;
    }
    if (type === 'pieceMove') {
      spawnNoise(ctx, dest, { filterType: 'bandpass', freq: 980, q: 1.3, gain: 0.24, duration: 0.025, impulse: true });
      spawnOsc(ctx, dest, { type: 'triangle', startFreq: 225, endFreq: 74, gain: 0.42, duration: 0.076 });
      spawnOsc(ctx, dest, { type: 'sine', startFreq: 130, endFreq: 68, gain: 0.26, delay: 0.008, duration: 0.06 });
      return true;
    }
    if (type === 'capture') {
      spawnNoise(ctx, dest, { filterType: 'bandpass', freq: 1580, q: 1.4, gain: 0.36, duration: 0.032, impulse: true });
      spawnOsc(ctx, dest, { type: 'triangle', startFreq: 280, endFreq: 78, gain: 0.44, duration: 0.09 });
      spawnNoise(ctx, dest, { filterType: 'highpass', freq: 2400, q: 1.1, gain: 0.26, delay: 0.015, duration: 0.02, impulse: true });
      return true;
    }
    if (type === 'king') {
      spawnOsc(ctx, dest, { type: 'triangle', startFreq: 587.33, gain: 0.22, duration: 0.2 });
      spawnOsc(ctx, dest, { type: 'triangle', startFreq: 880, gain: 0.24, delay: 0.06, duration: 0.24 });
      spawnOsc(ctx, dest, { type: 'sine', startFreq: 1174.66, gain: 0.18, delay: 0.11, duration: 0.28 });
      return true;
    }
    if (type === 'win') {
      playArpeggio(ctx, dest, [392, 493.88, 587.33, 783.99], { type: 'triangle', step: 0.095, gain: 0.22, duration: 0.3 });
      return true;
    }
    if (type === 'lose') {
      playArpeggio(ctx, dest, [392, 349.23, 311.13, 261.63], { type: 'sine', step: 0.11, gain: 0.2, duration: 0.26 });
      return true;
    }
  }

  if (profile === 'checkers') {
    if (type === 'uiTap' || type === 'tap') {
      spawnNoise(ctx, dest, { filterType: 'bandpass', freq: 2250, q: 1.5, gain: 0.22, duration: 0.016, impulse: true });
      spawnOsc(ctx, dest, { type: 'triangle', startFreq: 480, endFreq: 250, gain: 0.2, duration: 0.036 });
      return true;
    }
    if (type === 'pieceMove') {
      spawnNoise(ctx, dest, { filterType: 'bandpass', freq: 2150, q: 1.5, gain: 0.28, duration: 0.022, impulse: true });
      spawnOsc(ctx, dest, { type: 'triangle', startFreq: 410, endFreq: 155, gain: 0.34, duration: 0.052 });
      return true;
    }
    if (type === 'capture') {
      spawnOsc(ctx, dest, { type: 'triangle', startFreq: 490, endFreq: 205, gain: 0.32, duration: 0.05 });
      spawnNoise(ctx, dest, { filterType: 'bandpass', freq: 2450, q: 1.4, gain: 0.26, delay: 0.045, duration: 0.022, impulse: true });
      spawnOsc(ctx, dest, { type: 'triangle', startFreq: 560, endFreq: 230, gain: 0.3, delay: 0.048, duration: 0.06 });
      return true;
    }
    if (type === 'king') {
      spawnOsc(ctx, dest, { type: 'triangle', startFreq: 420, endFreq: 220, gain: 0.26, duration: 0.045 });
      playArpeggio(ctx, dest, [659.25, 987.77, 1318.51], { type: 'sine', step: 0.06, gain: 0.2, duration: 0.22 });
      return true;
    }
  }

  if (profile === 'ludo') {
    if (type === 'diceRoll') {
      [0, 0.048, 0.095, 0.145, 0.195].forEach((delay, idx) => {
        const pitch = 520 + (idx % 2) * 140 + idx * 30;
        spawnNoise(ctx, dest, { filterType: 'bandpass', freq: 2300 + idx * 140, q: 1.4, gain: 0.24, delay, duration: 0.022, impulse: true });
        spawnOsc(ctx, dest, { type: 'triangle', startFreq: pitch, endFreq: pitch * 0.48, gain: 0.22, delay, duration: 0.045 });
      });
      return true;
    }
    if (type === 'tokenHop') {
      const hopScale = [523.25, 587.33, 659.25, 783.99, 880];
      const f = hopScale[noteStepCursor % hopScale.length];
      noteStepCursor = (noteStepCursor + 1) % hopScale.length;
      spawnOsc(ctx, dest, { type: 'sine', startFreq: f, endFreq: f * 1.28, gain: 0.24, duration: 0.065 });
      return true;
    }
    if (type === 'capture') {
      spawnOsc(ctx, dest, { type: 'triangle', startFreq: 680, endFreq: 165, gain: 0.34, duration: 0.15 });
      spawnOsc(ctx, dest, { type: 'square', startFreq: 310, endFreq: 140, gain: 0.14, delay: 0.03, duration: 0.12 });
      return true;
    }
    if (type === 'king') {
      playArpeggio(ctx, dest, [587.33, 739.99, 880, 1174.66], { type: 'triangle', step: 0.06, gain: 0.22, duration: 0.22 });
      return true;
    }
  }

  if (profile === 'connect-four' && type === 'discDrop') {
    spawnOsc(ctx, dest, { type: 'sine', startFreq: 760, endFreq: 310, gain: 0.18, duration: 0.055 });
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 520, endFreq: 215, gain: 0.32, delay: 0.052, duration: 0.058 });
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 380, endFreq: 240, gain: 0.19, delay: 0.105, duration: 0.045 });
    return true;
  }

  if (profile === 'tic-tac-toe' && type === 'pieceMove') {
    noteStepCursor = (noteStepCursor + 1) % 2;
    const base = noteStepCursor === 0 ? 580 : 690;
    spawnNoise(ctx, dest, { filterType: 'bandpass', freq: 2400, q: 1.5, gain: 0.18, duration: 0.014, impulse: true });
    spawnOsc(ctx, dest, { type: 'sine', startFreq: base, endFreq: base * 1.48, gain: 0.26, duration: 0.06 });
    return true;
  }

  if (profile === 'sudoku') {
    if (type === 'tap' || type === 'erase') {
      spawnOsc(ctx, dest, { type: 'sine', startFreq: type === 'erase' ? 420 : 860, endFreq: type === 'erase' ? 280 : 560, gain: 0.14, duration: 0.036 });
      return true;
    }
    if (type === 'success') {
      const pentatonic = [523.25, 587.33, 659.25, 783.99, 880];
      const note = pentatonic[noteStepCursor % pentatonic.length];
      noteStepCursor = (noteStepCursor + 1) % pentatonic.length;
      spawnOsc(ctx, dest, { type: 'sine', startFreq: note, gain: 0.22, duration: 0.18 });
      spawnOsc(ctx, dest, { type: 'triangle', startFreq: note * 2, gain: 0.08, duration: 0.11 });
      return true;
    }
    if (type === 'rowComplete') {
      playArpeggio(ctx, dest, [523.25, 659.25, 783.99, 987.77, 1174.66], { type: 'sine', step: 0.055, gain: 0.18, duration: 0.26 });
      return true;
    }
    if (type === 'error') {
      spawnOsc(ctx, dest, { type: 'sine', startFreq: 215, endFreq: 138, gain: 0.24, duration: 0.14 });
      return true;
    }
  }

  if (profile === 'memory-match' || profile === 'memory-battle') {
    if (type === 'cardFlip') {
      spawnNoise(ctx, dest, { filterType: 'bandpass', freq: 1900, q: 1.3, gain: 0.22, duration: 0.025, impulse: true });
      spawnOsc(ctx, dest, { type: 'sine', startFreq: 520, endFreq: 920, gain: 0.18, duration: 0.065 });
      return true;
    }
    if (type === 'success') {
      spawnOsc(ctx, dest, { type: 'sine', startFreq: 659.25, gain: 0.2, duration: 0.14 });
      spawnOsc(ctx, dest, { type: 'triangle', startFreq: 987.77, gain: 0.2, delay: 0.06, duration: 0.18 });
      return true;
    }
    if (type === 'combo') {
      playArpeggio(ctx, dest, [659.25, 830.61, 987.77, 1318.51, 1661.22], { type: 'sine', step: 0.05, gain: 0.2, duration: 0.22 });
      return true;
    }
  }

  if (profile === 'math-challenge') {
    if (type === 'tap' || type === 'click') {
      spawnNoise(ctx, dest, { filterType: 'bandpass', freq: 3400, q: 1.8, gain: 0.22, duration: 0.012, impulse: true });
      spawnOsc(ctx, dest, { type: 'sine', startFreq: 960, endFreq: 680, gain: 0.18, duration: 0.028 });
      return true;
    }
    if (type === 'success') {
      spawnOsc(ctx, dest, { type: 'triangle', startFreq: 698.46, endFreq: 1046.5, gain: 0.22, duration: 0.1 });
      return true;
    }
    if (type === 'combo') {
      playArpeggio(ctx, dest, [587.33, 739.99, 880, 1174.66, 1479.98], { type: 'square', step: 0.045, gain: 0.11, duration: 0.15 });
      return true;
    }
  }

  if (profile === 'quiz-battle') {
    if (type === 'success') {
      spawnOsc(ctx, dest, { type: 'triangle', startFreq: 783.99, gain: 0.22, duration: 0.12 });
      spawnOsc(ctx, dest, { type: 'triangle', startFreq: 1174.66, gain: 0.24, delay: 0.075, duration: 0.22 });
      return true;
    }
    if (type === 'combo') {
      playArpeggio(ctx, dest, [698.46, 880, 1046.5, 1396.91], { type: 'triangle', step: 0.055, gain: 0.22, duration: 0.22 });
      return true;
    }
    if (type === 'error') {
      spawnOsc(ctx, dest, { type: 'sawtooth', startFreq: 190, endFreq: 130, gain: 0.17, duration: 0.2 });
      return true;
    }
  }

  if (profile === 'spot-difference' && type === 'success') {
    spawnNoise(ctx, dest, { filterType: 'highpass', freq: 3800, q: 1.0, gain: 0.2, duration: 0.014, impulse: true });
    spawnOsc(ctx, dest, { type: 'sine', startFreq: 1046.5, endFreq: 1567.98, gain: 0.22, duration: 0.14 });
    return true;
  }
  if (profile === 'visual-search' && type === 'success') {
    spawnOsc(ctx, dest, { type: 'sine', startFreq: 987.77, gain: 0.22, duration: 0.09 });
    spawnOsc(ctx, dest, { type: 'sine', startFreq: 1479.98, gain: 0.18, delay: 0.06, duration: 0.14 });
    return true;
  }
  if (profile === 'reaction-test') {
    if (type === 'success') {
      spawnOsc(ctx, dest, { type: 'square', startFreq: 880, endFreq: 1318.51, gain: 0.14, duration: 0.13 });
      spawnOsc(ctx, dest, { type: 'sine', startFreq: 880, endFreq: 1318.51, gain: 0.22, duration: 0.13 });
      return true;
    }
    if (type === 'tap') {
      spawnOsc(ctx, dest, { type: 'triangle', startFreq: 1180, endFreq: 820, gain: 0.2, duration: 0.036 });
      return true;
    }
  }
  if (profile === 'shape-rotation' && type === 'success') {
    spawnNoise(ctx, dest, { filterType: 'bandpass', freq: 2600, q: 1.5, gain: 0.18, duration: 0.015, impulse: true });
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 620, endFreq: 990, gain: 0.22, duration: 0.12 });
    return true;
  }
  if (profile === 'attention-challenge' && type === 'success') {
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 783.99, endFreq: 1174.66, gain: 0.22, duration: 0.095 });
    return true;
  }
  if (profile === 'word-scramble') {
    if (type === 'tap' || type === 'click' || type === 'key') {
      playMechanicalKey(ctx, dest, 'key');
      return true;
    }
    if (type === 'success') {
      playArpeggio(ctx, dest, [523.25, 659.25, 783.99, 1046.5], { type: 'sine', step: 0.045, gain: 0.2, duration: 0.16 });
      return true;
    }
  }

  return false;
}

function dispatchTone(ctx, type, profile = activeSoundProfile) {
  const dest = getMasterOutput(ctx);

  if (type === 'key' || type === 'keySpace' || type === 'keyBackspace' || type === 'keyError') {
    playMechanicalKey(ctx, dest, type);
    return;
  }

  if (dispatchGameTone(ctx, dest, type, profile)) {
    return;
  }

  if (type === 'cardDeal') {
    spawnNoise(ctx, dest, { filterType: 'highpass', freq: 2400, q: 1.0, gain: 0.26, duration: 0.032, impulse: true });
    spawnOsc(ctx, dest, { type: 'sine', startFreq: 640, endFreq: 980, gain: 0.14, duration: 0.065 });
    return;
  }

  if (type === 'shuffle') {
    [0, 0.045, 0.09, 0.135, 0.18].forEach((delay, idx) => {
      spawnNoise(ctx, dest, { filterType: 'bandpass', freq: 2100 + idx * 170, q: 1.2, gain: 0.26, delay, duration: 0.025, impulse: true });
      spawnOsc(ctx, dest, { type: 'triangle', startFreq: 420 + idx * 35, endFreq: 240, gain: 0.14, delay, duration: 0.045 });
    });
    return;
  }

  if (type === 'cardPlay') {
    spawnNoise(ctx, dest, { filterType: 'bandpass', freq: 1850, q: 1.2, gain: 0.34, duration: 0.028, impulse: true });
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 440, endFreq: 180, gain: 0.32, duration: 0.075 });
    spawnOsc(ctx, dest, { type: 'sine', startFreq: 780, endFreq: 560, gain: 0.15, delay: 0.015, duration: 0.06 });
    return;
  }

  if (type === 'cardDraw' || type === 'cardFlip') {
    spawnNoise(ctx, dest, { filterType: 'bandpass', freq: 1750, q: 1.2, gain: 0.24, duration: 0.028, impulse: true });
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 490, endFreq: 860, gain: 0.2, duration: 0.08 });
    return;
  }

  if (type === 'wild') {
    playArpeggio(ctx, dest, [523.25, 659.25, 783.99, 1046.5, 1318.51], { type: 'triangle', step: 0.044, gain: 0.18, duration: 0.2 });
    return;
  }

  if (type === 'skip') {
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 820, endFreq: 390, gain: 0.24, duration: 0.1 });
    spawnOsc(ctx, dest, { type: 'sine', startFreq: 430, endFreq: 720, gain: 0.18, delay: 0.07, duration: 0.095 });
    return;
  }

  if (type === 'diceRoll') {
    [0, 0.055, 0.115, 0.175].forEach((delay, idx) => {
      const pitch = 480 + (idx % 2) * 110 + idx * 35;
      spawnOsc(ctx, dest, { type: 'triangle', startFreq: pitch, endFreq: pitch * 0.52, gain: 0.24, delay, duration: 0.055 });
      spawnNoise(ctx, dest, { filterType: 'bandpass', freq: 2100, q: 1.4, gain: 0.2, delay, duration: 0.028, impulse: true });
    });
    return;
  }

  if (type === 'tokenHop') {
    spawnOsc(ctx, dest, { type: 'sine', startFreq: 620, endFreq: 960, gain: 0.22, duration: 0.075 });
    return;
  }

  if (type === 'pieceMove') {
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 440, endFreq: 195, gain: 0.32, duration: 0.085 });
    spawnNoise(ctx, dest, { filterType: 'bandpass', freq: 1650, q: 1.5, gain: 0.22, duration: 0.024, impulse: true });
    return;
  }

  if (type === 'capture') {
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 360, endFreq: 120, gain: 0.36, duration: 0.14 });
    spawnOsc(ctx, dest, { type: 'square', startFreq: 720, endFreq: 360, gain: 0.13, delay: 0.02, duration: 0.095 });
    return;
  }

  if (type === 'discDrop') {
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 680, endFreq: 260, gain: 0.28, duration: 0.085 });
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 460, endFreq: 250, gain: 0.18, delay: 0.07, duration: 0.06 });
    return;
  }

  if (type === 'success') {
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 587.33, gain: 0.22, duration: 0.12 });
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 783.99, endFreq: 987.77, gain: 0.22, delay: 0.075, duration: 0.16 });
    return;
  }

  if (type === 'combo') {
    playArpeggio(ctx, dest, [587.33, 739.99, 880, 1174.66], { type: 'triangle', step: 0.052, gain: 0.21, duration: 0.18 });
    return;
  }

  if (type === 'rowComplete' || type === 'king') {
    playArpeggio(ctx, dest, [523.25, 659.25, 783.99, 1046.5], { type: 'triangle', step: 0.065, gain: 0.2, duration: 0.2 });
    return;
  }

  if (type === 'uno') {
    playArpeggio(ctx, dest, [659.25, 880, 1174.66, 1318.51], { type: 'triangle', step: 0.06, gain: 0.22, duration: 0.22 });
    return;
  }

  if (type === 'catch') {
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 987.77, gain: 0.22, duration: 0.095 });
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 783.99, gain: 0.2, delay: 0.08, duration: 0.095 });
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 1046.5, gain: 0.24, delay: 0.16, duration: 0.18 });
    return;
  }

  if (type === 'emote') {
    spawnOsc(ctx, dest, { type: 'sine', startFreq: 660, endFreq: 1040, gain: 0.18, duration: 0.12 });
    return;
  }

  if (type === 'error' || type === 'erase') {
    spawnOsc(ctx, dest, { type: 'sawtooth', startFreq: 250, endFreq: 160, gain: 0.18, duration: 0.16 });
    return;
  }

  if (type === 'lose') {
    playArpeggio(ctx, dest, [440, 392, 311.13], { type: 'triangle', step: 0.11, gain: 0.19, duration: 0.2 });
    return;
  }

  if (type === 'win') {
    playArpeggio(ctx, dest, [523.25, 659.25, 783.99, 1046.5], { type: 'triangle', step: 0.08, gain: 0.22, duration: 0.25 });
    return;
  }

  if (type === 'click') {
    spawnNoise(ctx, dest, { filterType: 'bandpass', freq: 2600, q: 1.5, gain: 0.18, duration: 0.015, impulse: true });
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 640, endFreq: 420, gain: 0.15, duration: 0.038 });
    return;
  }

  if (type === 'nav') {
    spawnOsc(ctx, dest, { type: 'sine', startFreq: 540, endFreq: 740, gain: 0.14, duration: 0.075 });
    return;
  }

  if (type === 'uiTap') {
    spawnOsc(ctx, dest, { type: 'sine', startFreq: 580, endFreq: 780, gain: 0.14, duration: 0.065 });
    return;
  }

  spawnOsc(ctx, dest, { type: 'triangle', startFreq: 520, endFreq: 690, gain: 0.17, duration: 0.07 });
}

export function playTone(type = 'tap', profileOverride = null) {
  try {
    const settings = getSettings();
    if (!settings.soundEnabled) return;

    const profile = profileOverride || activeSoundProfile;
    ensurePlaybackAudioSession();
    noteToneFired();

    const ctx = getAudioContext();
    if (!ctx) {
      playHtmlWaveFallback(type, profile);
      return;
    }

    if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
      const htmlPlayed = playHtmlWaveFallback(type, profile);
      const resumed = ctx.resume?.();
      if (resumed && typeof resumed.then === 'function') {
        resumed.then(() => {
          try {
            if (!htmlPlayed || ctx.state === 'running') {
              dispatchTone(ctx, type, profile);
            }
          } catch {
            // Ignore playback failure
          }
        }).catch(() => {});
        return;
      }
      if (!htmlPlayed) dispatchTone(ctx, type, profile);
      return;
    }

    dispatchTone(ctx, type, profile);
  } catch {
    // Ignore audio errors silently
  }
}
