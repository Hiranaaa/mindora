import { getSettings } from '../services/storage.js';

let audioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

let noiseBufferCache = null;

function getNoiseBuffer(ctx) {
  if (noiseBufferCache && noiseBufferCache.sampleRate === ctx.sampleRate) {
    return noiseBufferCache;
  }
  const length = Math.max(1, Math.floor(ctx.sampleRate * 0.04));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.25));
  }
  noiseBufferCache = buffer;
  return buffer;
}

function playMechanicalKey(ctx, now, { pitch = 1, gainLevel = 0.14, bodyFreq = 180, filterFreq = 2600, duration = 0.036 } = {}) {
  // 1. Crisp keycap transient click (filtered noise burst)
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(filterFreq * pitch, now);
  filter.Q.setValueAtTime(1.8, now);

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(gainLevel, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  noise.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + duration + 0.005);

  // 2. Subtle switch bottom-out thock (low-mid sine/triangle drop)
  const bodyOsc = ctx.createOscillator();
  const bodyGain = ctx.createGain();
  bodyOsc.type = 'triangle';
  bodyOsc.frequency.setValueAtTime(bodyFreq * pitch, now);
  bodyOsc.frequency.exponentialRampToValueAtTime(Math.max(55, bodyFreq * 0.48), now + duration);
  bodyGain.gain.setValueAtTime(gainLevel * 0.52, now);
  bodyGain.gain.exponentialRampToValueAtTime(0.001, now + duration + 0.008);

  bodyOsc.connect(bodyGain);
  bodyGain.connect(ctx.destination);
  bodyOsc.start(now);
  bodyOsc.stop(now + duration + 0.012);
}

export function playTone(type = 'tap') {
  try {
    const settings = getSettings();
    if (!settings.soundEnabled) return;

    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    if (type === 'key') {
      const jitter = 0.94 + Math.random() * 0.13;
      playMechanicalKey(ctx, now, { pitch: jitter, gainLevel: 0.15, bodyFreq: 195, filterFreq: 2700, duration: 0.032 });
      return;
    }

    if (type === 'keySpace') {
      const jitter = 0.96 + Math.random() * 0.08;
      playMechanicalKey(ctx, now, { pitch: jitter, gainLevel: 0.18, bodyFreq: 132, filterFreq: 1650, duration: 0.045 });
      return;
    }

    if (type === 'keyError') {
      playMechanicalKey(ctx, now, { pitch: 0.85, gainLevel: 0.11, bodyFreq: 110, filterFreq: 900, duration: 0.05 });
      const errOsc = ctx.createOscillator();
      const errGain = ctx.createGain();
      errOsc.type = 'sawtooth';
      errOsc.frequency.setValueAtTime(165, now);
      errOsc.frequency.exponentialRampToValueAtTime(118, now + 0.09);
      errGain.gain.setValueAtTime(0.045, now);
      errGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
      errOsc.connect(errGain);
      errGain.connect(ctx.destination);
      errOsc.start(now);
      errOsc.stop(now + 0.1);
      return;
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'success') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.08);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.23);
    } else if (type === 'rowComplete') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.07);
      osc.frequency.setValueAtTime(783.99, now + 0.14);
      osc.frequency.setValueAtTime(1046.5, now + 0.21);
      gain.gain.setValueAtTime(0.095, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.start(now);
      osc.stop(now + 0.44);
    } else if (type === 'uno') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(659.25, now);
      osc.frequency.setValueAtTime(880, now + 0.075);
      osc.frequency.setValueAtTime(1046.5, now + 0.15);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.start(now);
      osc.stop(now + 0.36);
    } else if (type === 'emote') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.13);
    } else if (type === 'error') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(190, now);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.start(now);
      osc.stop(now + 0.17);
    } else if (type === 'win') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.09);
      osc.frequency.setValueAtTime(783.99, now + 0.18);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.start(now);
      osc.stop(now + 0.37);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, now);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.start(now);
      osc.stop(now + 0.07);
    }
  } catch {
    // Ignore audio errors silently
  }
}
