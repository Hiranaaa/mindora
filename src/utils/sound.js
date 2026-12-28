import { getSettings } from '../services/storage.js';

let audioCtx = null;
let masterBus = null;
let noiseBufferCache = null;
let unlockListenersAttached = false;
let toneFiredInCurrentClick = false;
let resetFlagQueued = false;

export function __resetAudioForTest() {
  audioCtx = null;
  masterBus = null;
  noiseBufferCache = null;
  toneFiredInCurrentClick = false;
  resetFlagQueued = false;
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
    comp.threshold.setValueAtTime(-14, ctx.currentTime);
    comp.knee.setValueAtTime(12, ctx.currentTime);
    comp.ratio.setValueAtTime(5, ctx.currentTime);
    comp.attack.setValueAtTime(0.002, ctx.currentTime);
    comp.release.setValueAtTime(0.14, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.92, ctx.currentTime);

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
  const handleGesture = () => {
    unlockAudio();
  };
  ['pointerdown', 'touchstart', 'keydown', 'click'].forEach((evt) => {
    document.addEventListener(evt, handleGesture, { capture: true, passive: true });
  });
}

function getNoiseBuffer(ctx) {
  if (noiseBufferCache && noiseBufferCache.sampleRate === ctx.sampleRate) {
    return noiseBufferCache;
  }
  const length = Math.max(1, Math.floor((ctx.sampleRate || 44100) * 0.06));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate || 44100);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.28));
  }
  noiseBufferCache = buffer;
  return buffer;
}

function spawnOsc(ctx, dest, { type = 'sine', startFreq, endFreq = null, gain = 0.14, delay = 0, duration = 0.12 }) {
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(startFreq, t0);
  if (endFreq && endFreq !== startFreq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t0 + duration);
  }
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + Math.min(0.006, duration * 0.2));
  g.gain.exponentialRampToValueAtTime(0.0008, t0 + duration);
  osc.connect(g);
  g.connect(dest);
  osc.start(t0);
  osc.stop(t0 + duration + 0.015);
}

function spawnNoise(ctx, dest, { filterType = 'bandpass', freq = 2200, q = 1.5, gain = 0.2, delay = 0, duration = 0.04 }) {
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
  src.stop(t0 + duration + 0.01);
}

function playMechanicalKey(ctx, dest, { pitch = 1, gainLevel = 0.34, bodyFreq = 320, filterFreq = 2200, duration = 0.048, isSpace = false } = {}) {
  // 1. Crisp switch stem transient (audible on both laptop & phone speakers)
  spawnNoise(ctx, dest, {
    filterType: 'bandpass',
    freq: filterFreq * pitch,
    q: 1.4,
    gain: gainLevel,
    duration: duration * 0.85
  });

  // 2. Audible upper mechanical "click" harmonic pop
  spawnOsc(ctx, dest, {
    type: 'triangle',
    startFreq: (isSpace ? 860 : 1240) * pitch,
    endFreq: (isSpace ? 360 : 540) * pitch,
    gain: gainLevel * 0.42,
    duration: Math.min(0.024, duration * 0.5)
  });

  // 3. Keycap bottom-out housing thock
  spawnOsc(ctx, dest, {
    type: 'triangle',
    startFreq: bodyFreq * pitch,
    endFreq: Math.max(70, bodyFreq * 0.42),
    gain: gainLevel * 0.72,
    duration
  });
}

function dispatchTone(ctx, type) {
  const dest = getMasterOutput(ctx);

  if (type === 'key') {
    const jitter = 0.93 + Math.random() * 0.14;
    playMechanicalKey(ctx, dest, { pitch: jitter, gainLevel: 0.34, bodyFreq: 340, filterFreq: 2150, duration: 0.046 });
    return;
  }

  if (type === 'keySpace') {
    const jitter = 0.95 + Math.random() * 0.09;
    playMechanicalKey(ctx, dest, { pitch: jitter, gainLevel: 0.38, bodyFreq: 215, filterFreq: 1350, duration: 0.064, isSpace: true });
    return;
  }

  if (type === 'keyError') {
    playMechanicalKey(ctx, dest, { pitch: 0.82, gainLevel: 0.24, bodyFreq: 155, filterFreq: 1050, duration: 0.052 });
    spawnOsc(ctx, dest, { type: 'sawtooth', startFreq: 190, endFreq: 125, gain: 0.14, duration: 0.11 });
    return;
  }

  if (type === 'cardDeal') {
    spawnNoise(ctx, dest, { filterType: 'highpass', freq: 2100, q: 0.9, gain: 0.16, duration: 0.042 });
    spawnOsc(ctx, dest, { type: 'sine', startFreq: 560, endFreq: 860, gain: 0.08, duration: 0.045 });
    return;
  }

  if (type === 'shuffle') {
    [0, 0.05, 0.1, 0.15].forEach((delay, idx) => {
      spawnNoise(ctx, dest, { filterType: 'bandpass', freq: 1850 + idx * 140, q: 1.2, gain: 0.18, delay, duration: 0.036 });
      spawnOsc(ctx, dest, { type: 'triangle', startFreq: 260 + idx * 25, endFreq: 140, gain: 0.09, delay, duration: 0.04 });
    });
    return;
  }

  if (type === 'cardPlay') {
    spawnNoise(ctx, dest, { filterType: 'bandpass', freq: 1750, q: 1.1, gain: 0.22, duration: 0.048 });
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 290, endFreq: 110, gain: 0.22, duration: 0.065 });
    spawnOsc(ctx, dest, { type: 'sine', startFreq: 680, endFreq: 480, gain: 0.09, delay: 0.015, duration: 0.05 });
    return;
  }

  if (type === 'cardDraw' || type === 'cardFlip') {
    spawnNoise(ctx, dest, { filterType: 'bandpass', freq: 1550, q: 1.2, gain: 0.16, duration: 0.045 });
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 420, endFreq: 760, gain: 0.12, duration: 0.068 });
    return;
  }

  if (type === 'wild') {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      spawnOsc(ctx, dest, { type: 'triangle', startFreq: freq, gain: 0.11, delay: i * 0.045, duration: 0.18 });
    });
    return;
  }

  if (type === 'skip') {
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 720, endFreq: 340, gain: 0.16, duration: 0.09 });
    spawnOsc(ctx, dest, { type: 'sine', startFreq: 340, endFreq: 560, gain: 0.12, delay: 0.07, duration: 0.08 });
    return;
  }

  if (type === 'diceRoll') {
    [0, 0.055, 0.115, 0.18].forEach((delay, idx) => {
      const pitch = 390 + (idx % 2) * 90 + idx * 28;
      spawnOsc(ctx, dest, { type: 'triangle', startFreq: pitch, endFreq: pitch * 0.48, gain: 0.16, delay, duration: 0.042 });
      spawnNoise(ctx, dest, { filterType: 'bandpass', freq: 1900, q: 1.5, gain: 0.11, delay, duration: 0.025 });
    });
    return;
  }

  if (type === 'tokenHop') {
    spawnOsc(ctx, dest, { type: 'sine', startFreq: 587.33, endFreq: 880, gain: 0.14, duration: 0.055 });
    return;
  }

  if (type === 'pieceMove') {
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 270, endFreq: 105, gain: 0.24, duration: 0.075 });
    spawnNoise(ctx, dest, { filterType: 'bandpass', freq: 1400, q: 1.6, gain: 0.12, duration: 0.022 });
    return;
  }

  if (type === 'capture') {
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 220, endFreq: 68, gain: 0.28, duration: 0.12 });
    spawnOsc(ctx, dest, { type: 'square', startFreq: 620, endFreq: 320, gain: 0.09, delay: 0.015, duration: 0.09 });
    return;
  }

  if (type === 'discDrop') {
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 640, endFreq: 220, gain: 0.2, duration: 0.065 });
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 380, endFreq: 210, gain: 0.12, delay: 0.065, duration: 0.045 });
    return;
  }

  if (type === 'success') {
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 523.25, gain: 0.14, duration: 0.11 });
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 659.25, endFreq: 783.99, gain: 0.14, delay: 0.075, duration: 0.16 });
    return;
  }

  if (type === 'rowComplete' || type === 'king') {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      spawnOsc(ctx, dest, { type: 'triangle', startFreq: freq, gain: 0.13, delay: i * 0.065, duration: 0.19 });
    });
    return;
  }

  if (type === 'uno') {
    [659.25, 880, 1174.66, 1318.51].forEach((freq, i) => {
      spawnOsc(ctx, dest, { type: 'triangle', startFreq: freq, gain: 0.15, delay: i * 0.065, duration: 0.2 });
    });
    return;
  }

  if (type === 'catch') {
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 987.77, gain: 0.15, duration: 0.08 });
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 783.99, gain: 0.14, delay: 0.075, duration: 0.08 });
    spawnOsc(ctx, dest, { type: 'triangle', startFreq: 1046.5, gain: 0.16, delay: 0.15, duration: 0.16 });
    return;
  }

  if (type === 'emote') {
    spawnOsc(ctx, dest, { type: 'sine', startFreq: 587.33, endFreq: 932, gain: 0.11, duration: 0.11 });
    return;
  }

  if (type === 'error') {
    spawnOsc(ctx, dest, { type: 'sawtooth', startFreq: 205, endFreq: 138, gain: 0.12, duration: 0.15 });
    return;
  }

  if (type === 'lose') {
    [392, 349.23, 293.66].forEach((freq, i) => {
      spawnOsc(ctx, dest, { type: 'triangle', startFreq: freq, gain: 0.12, delay: i * 0.11, duration: 0.18 });
    });
    return;
  }

  if (type === 'win') {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      spawnOsc(ctx, dest, { type: 'triangle', startFreq: freq, gain: 0.15, delay: i * 0.085, duration: 0.24 });
    });
    return;
  }

  if (type === 'nav') {
    spawnOsc(ctx, dest, { type: 'sine', startFreq: 480, endFreq: 640, gain: 0.08, duration: 0.065 });
    return;
  }

  if (type === 'uiTap') {
    spawnOsc(ctx, dest, { type: 'sine', startFreq: 520, endFreq: 680, gain: 0.075, duration: 0.048 });
    return;
  }

  // Default tactile 'tap'
  spawnOsc(ctx, dest, { type: 'triangle', startFreq: 450, endFreq: 580, gain: 0.1, duration: 0.055 });
}

export function playTone(type = 'tap') {
  try {
    const settings = getSettings();
    if (!settings.soundEnabled) return;

    const ctx = getAudioContext();
    if (!ctx) return;

    noteToneFired();

    if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
      const resumed = ctx.resume?.();
      if (resumed && typeof resumed.then === 'function') {
        resumed.then(() => {
          try {
            dispatchTone(ctx, type);
          } catch {
            // Ignore playback failure
          }
        }).catch(() => {});
        return;
      }
    }

    dispatchTone(ctx, type);
  } catch {
    // Ignore audio errors silently
  }
}
