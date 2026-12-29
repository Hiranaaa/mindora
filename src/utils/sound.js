import { getSettings } from '../services/storage.js';

let audioCtx = null;
let masterBus = null;
let noiseBufferCache = null;
let unlockListenersAttached = false;
let toneFiredInCurrentClick = false;
let resetFlagQueued = false;
let htmlSessionPrimed = false;
let htmlAudioPool = [];
let htmlPoolCursor = 0;
const waveUriCache = new Map();

// 1-sample silent WAV (unlocked cleanly inside iOS user gestures to switch AVAudioSession to playback)
const SILENT_WAV_URI = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

export function __resetAudioForTest() {
  audioCtx = null;
  masterBus = null;
  noiseBufferCache = null;
  toneFiredInCurrentClick = false;
  resetFlagQueued = false;
  htmlSessionPrimed = false;
  htmlAudioPool = [];
  htmlPoolCursor = 0;
  waveUriCache.clear();
}

export function didToneFireInCurrentClick() {
  return toneFiredInCurrentClick;
}

function noteToneFired() {
  toneFiredInCurrentClick = true;
  if (!resetFlagQueued) {
    resetFlagQueued = true;
    queueMicrotask(() => {
      toneFiredInCurrentClick = false;
      resetFlagQueued = false;
    });
  }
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
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // mono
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

function buildFallbackWaveUri(type) {
  if (waveUriCache.has(type)) return waveUriCache.get(type);
  const sr = 22050;
  let durationSec = 0.085;
  let notes = [{ f0: 540, f1: 720, amp: 0.45, start: 0, len: 0.075, noise: 0 }];

  if (type === 'key' || type === 'keySpace') {
    const isSpace = type === 'keySpace';
    durationSec = 0.068;
    notes = [
      { f0: isSpace ? 420 : 620, f1: isSpace ? 210 : 320, amp: 0.6, start: 0, len: 0.055, noise: 0.35 },
      { f0: isSpace ? 960 : 1480, f1: isSpace ? 520 : 880, amp: 0.38, start: 0, len: 0.032, noise: 0.2 }
    ];
  } else if (type === 'keyError' || type === 'error') {
    durationSec = 0.14;
    notes = [{ f0: 250, f1: 155, amp: 0.52, start: 0, len: 0.13, noise: 0.08 }];
  } else if (type === 'cardPlay' || type === 'pieceMove') {
    durationSec = 0.095;
    notes = [
      { f0: 380, f1: 165, amp: 0.55, start: 0, len: 0.08, noise: 0.25 },
      { f0: 820, f1: 600, amp: 0.24, start: 0.01, len: 0.05, noise: 0 }
    ];
  } else if (type === 'cardDraw' || type === 'cardFlip' || type === 'cardDeal') {
    durationSec = 0.09;
    notes = [{ f0: 490, f1: 860, amp: 0.42, start: 0, len: 0.08, noise: 0.2 }];
  } else if (type === 'success' || type === 'tokenHop') {
    durationSec = 0.18;
    notes = [
      { f0: 587.33, f1: 587.33, amp: 0.42, start: 0, len: 0.09, noise: 0 },
      { f0: 783.99, f1: 932.33, amp: 0.48, start: 0.06, len: 0.11, noise: 0 }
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
  } else if (type === 'capture' || type === 'discDrop' || type === 'diceRoll' || type === 'catch') {
    durationSec = 0.16;
    notes = [
      { f0: 520, f1: 220, amp: 0.52, start: 0, len: 0.09, noise: 0.22 },
      { f0: 740, f1: 440, amp: 0.36, start: 0.05, len: 0.09, noise: 0.1 }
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
      const env = Math.min(1, i / (sr * 0.004)) * Math.exp(-p * 3.6);
      const freq = n.f0 + (n.f1 - n.f0) * p;
      phase += (2 * Math.PI * freq) / sr;
      const sig = Math.sin(phase) + 0.3 * Math.sin(phase * 2);
      const click = n.noise ? (Math.random() * 2 - 1) * n.noise * Math.exp(-p * 9) : 0;
      out[startIdx + i] += (sig * n.amp + click) * env;
    }
  });
  const uri = encodeMonoWavUri(out, sr);
  waveUriCache.set(type, uri);
  return uri;
}

function playHtmlWaveFallback(type) {
  if (typeof Audio === 'undefined') return false;
  try {
    const uri = buildFallbackWaveUri(type);
    if (!uri || uri === SILENT_WAV_URI) return false;
    let el = htmlAudioPool[htmlPoolCursor];
    if (!el) {
      el = new Audio();
      el.setAttribute?.('playsinline', '');
      htmlAudioPool[htmlPoolCursor] = el;
    }
    htmlPoolCursor = (htmlPoolCursor + 1) % 4;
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
    comp.ratio.setValueAtTime(4, ctx.currentTime);
    comp.attack.setValueAtTime(0.002, ctx.currentTime);
    comp.release.setValueAtTime(0.14, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(1.18, ctx.currentTime);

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
  if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
    ctx.resume?.().catch(() => {});
  }
  playSilentUnlockBuffer(ctx);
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
  g.gain.linearRampToValueAtTime(gain, t0 + Math.min(0.007, duration * 0.2));
  g.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
  osc.connect(g);
  g.connect(dest);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

function spawnNoise(ctx, dest, { filterType = 'bandpass', freq = 2200, q = 1.4, gain = 0.28, delay = 0, duration = 0.055 }) {
  if (typeof ctx.createBufferSource !== 'function' || typeof ctx.createBuffer !== 'function') return;
  const t0 = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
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

function playMechanicalKey(ctx, dest, { pitch = 1, gainLevel = 0.44, bodyFreq = 520, filterFreq = 2400, duration = 0.068, isSpace = false } = {}) {
  // 1. Crisp switch stem transient (bright presence for iPhone speakers)
  spawnNoise(ctx, dest, {
    filterType: 'bandpass',
    freq: filterFreq * pitch,
    q: 1.25,
    gain: gainLevel,
    duration: duration * 0.85
  });

  // 2. Audible upper mechanical click harmonic pop
  spawnOsc(ctx, dest, {
    type: 'triangle',
    startFreq: (isSpace ? 960 : 1480) * pitch,
    endFreq: (isSpace ? 440 : 720) * pitch,
    gain: gainLevel * 0.56,
    duration: Math.min(0.04, duration * 0.58)
  });

  // 3. Tactile housing body punch (boosted >=420Hz so phone micro-speakers project it cleanly)
  spawnOsc(ctx, dest, {
    type: 'triangle',
    startFreq: bodyFreq * pitch,
    endFreq: Math.max(120, bodyFreq * 0.45),
    gain: gainLevel * 0.78,
    duration
  });
}

function dispatchTone(ctx, type) {
  const dest = getMasterOutput(ctx);

  if (type === 'key') {
    const jitter = 0.93 + Math.random() * 0.14;
    playMechanicalKey(ctx, dest, { pitch: jitter, gainLevel: 0.44, bodyFreq: 540, filterFreq: 2450, duration: 0.068 });
    return;
  }

  if (type === 'keySpace') {
    const jitter = 0.95 + Math.random() * 0.09;
    playMechanicalKey(ctx, dest, { pitch: jitter, gainLevel: 0.48, bodyFreq: 390, filterFreq: 1650, duration: 0.082, isSpace: true });
    return;
  }

  if (type === 'keyError') {
    playMechanicalKey(ctx, dest, { pitch: 0.82, gainLevel: 0.32, bodyFreq: 280, filterFreq: 1200, duration: 0.075 });
    spawnOsc(ctx, dest, { type: 'sawtooth', startFreq: 240, endFreq: 145, gain: 0.22, duration: 0.14 });
    return;
  }

  if (type === 'cardDeal') {
    spawnNoise(ctx, dest, { filterType: 'highpass', freq: 2200, q: 0.9, gain: 0.24, duration: 0.058 });
    spawnOsc(ctx, dest, { type: 'sine', startFreq: 640, endFreq: 980, gain: 0.14, duration: 0.07 });
    return;
  }

  if (type === 'shuffle') {
    [0, 0.055, 0.11, 0.165].forEach((delay, idx) => {
      spawnNoise(ctx, dest, { filterType: 'bandpass', freq: 1950 + idx * 180, q: 1.1, gain: 0.24, delay, duration: 0.05 });
      spawnOsc(ctx, dest, { type: 'triangle', startFreq: 420 + idx * 40, endFreq: 240, gain: 0.16, delay, duration: 0.06 });
    });
    return;
  }

  if (type === 'cardPlay') {
    spawnNoise(ctx, dest, { filterType: 'bandpass', freq: 1850, q: 1.1, gain: 0.28, duration: 0.062 });
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 460, endFreq: 210, gain: 0.32, duration: 0.09 });
    spawnOsc(ctx, dest, { type: 'sine', startFreq: 780, endFreq: 560, gain: 0.16, delay: 0.02, duration: 0.075 });
    return;
  }

  if (type === 'cardDraw' || type === 'cardFlip') {
    spawnNoise(ctx, dest, { filterType: 'bandpass', freq: 1650, q: 1.2, gain: 0.22, duration: 0.06 });
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 490, endFreq: 860, gain: 0.2, duration: 0.09 });
    return;
  }

  if (type === 'wild') {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      spawnOsc(ctx, dest, { type: 'triangle', startFreq: freq, gain: 0.18, delay: i * 0.048, duration: 0.2 });
    });
    return;
  }

  if (type === 'skip') {
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 780, endFreq: 390, gain: 0.24, duration: 0.11 });
    spawnOsc(ctx, dest, { type: 'sine', startFreq: 420, endFreq: 680, gain: 0.18, delay: 0.075, duration: 0.1 });
    return;
  }

  if (type === 'diceRoll') {
    [0, 0.06, 0.125, 0.19].forEach((delay, idx) => {
      const pitch = 480 + (idx % 2) * 110 + idx * 35;
      spawnOsc(ctx, dest, { type: 'triangle', startFreq: pitch, endFreq: pitch * 0.52, gain: 0.24, delay, duration: 0.06 });
      spawnNoise(ctx, dest, { filterType: 'bandpass', freq: 2100, q: 1.4, gain: 0.18, delay, duration: 0.04 });
    });
    return;
  }

  if (type === 'tokenHop') {
    spawnOsc(ctx, dest, { type: 'sine', startFreq: 620, endFreq: 960, gain: 0.22, duration: 0.08 });
    return;
  }

  if (type === 'pieceMove') {
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 440, endFreq: 195, gain: 0.32, duration: 0.095 });
    spawnNoise(ctx, dest, { filterType: 'bandpass', freq: 1650, q: 1.5, gain: 0.2, duration: 0.036 });
    return;
  }

  if (type === 'capture') {
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 360, endFreq: 120, gain: 0.36, duration: 0.14 });
    spawnOsc(ctx, dest, { type: 'square', startFreq: 720, endFreq: 360, gain: 0.14, delay: 0.02, duration: 0.1 });
    return;
  }

  if (type === 'discDrop') {
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 680, endFreq: 260, gain: 0.28, duration: 0.09 });
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 460, endFreq: 250, gain: 0.18, delay: 0.075, duration: 0.065 });
    return;
  }

  if (type === 'success') {
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 587.33, gain: 0.22, duration: 0.13 });
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 783.99, endFreq: 987.77, gain: 0.22, delay: 0.08, duration: 0.18 });
    return;
  }

  if (type === 'rowComplete' || type === 'king') {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      spawnOsc(ctx, dest, { type: 'triangle', startFreq: freq, gain: 0.2, delay: i * 0.07, duration: 0.22 });
    });
    return;
  }

  if (type === 'uno') {
    [659.25, 880, 1174.66, 1318.51].forEach((freq, i) => {
      spawnOsc(ctx, dest, { type: 'triangle', startFreq: freq, gain: 0.22, delay: i * 0.065, duration: 0.22 });
    });
    return;
  }

  if (type === 'catch') {
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 987.77, gain: 0.22, duration: 0.095 });
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 783.99, gain: 0.2, delay: 0.08, duration: 0.095 });
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 1046.5, gain: 0.24, delay: 0.16, duration: 0.18 });
    return;
  }

  if (type === 'emote') {
    spawnOsc(ctx, dest, { type: 'sine', startFreq: 640, endFreq: 980, gain: 0.18, duration: 0.13 });
    return;
  }

  if (type === 'error') {
    spawnOsc(ctx, dest, { type: 'sawtooth', startFreq: 260, endFreq: 165, gain: 0.19, duration: 0.17 });
    return;
  }

  if (type === 'lose') {
    [440, 392, 311.13].forEach((freq, i) => {
      spawnOsc(ctx, dest, { type: 'triangle', startFreq: freq, gain: 0.19, delay: i * 0.11, duration: 0.2 });
    });
    return;
  }

  if (type === 'win') {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      spawnOsc(ctx, dest, { type: 'triangle', startFreq: freq, gain: 0.22, delay: i * 0.085, duration: 0.26 });
    });
    return;
  }

  if (type === 'nav') {
    spawnOsc(ctx, dest, { type: 'sine', startFreq: 540, endFreq: 740, gain: 0.15, duration: 0.08 });
    return;
  }

  if (type === 'uiTap') {
    spawnOsc(ctx, dest, { type: 'sine', startFreq: 580, endFreq: 780, gain: 0.14, duration: 0.07 });
    return;
  }

  // Default tactile 'tap'
  spawnOsc(ctx, dest, { type: 'triangle', startFreq: 520, endFreq: 690, gain: 0.17, duration: 0.075 });
}

export function playTone(type = 'tap') {
  try {
    const settings = getSettings();
    if (!settings.soundEnabled) return;

    ensurePlaybackAudioSession();
    noteToneFired();

    const ctx = getAudioContext();
    if (!ctx) {
      playHtmlWaveFallback(type);
      return;
    }

    if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
      const htmlPlayed = playHtmlWaveFallback(type);
      const resumed = ctx.resume?.();
      if (resumed && typeof resumed.then === 'function') {
        resumed.then(() => {
          try {
            if (!htmlPlayed || ctx.state === 'running') {
              dispatchTone(ctx, type);
            }
          } catch {
            // Ignore playback failure
          }
        }).catch(() => {});
        return;
      }
      if (!htmlPlayed) dispatchTone(ctx, type);
      return;
    }

    dispatchTone(ctx, type);
  } catch {
    // Ignore audio errors silently
  }
}
