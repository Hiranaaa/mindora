import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mountTypingRace } from '../src/games/typing/typing.js';
import { saveSettings } from '../src/services/storage.js';
import { playTone, unlockAudio, __resetAudioForTest } from '../src/utils/sound.js';

function createMockAudioContext(initialState = 'running') {
  const oscNodes = [];
  const bufferSources = [];
  const gainNodes = [];

  const mockGainParam = () => ({
    setValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn()
  });

  const ctx = {
    state: initialState,
    sampleRate: 44100,
    currentTime: 0,
    destination: { kind: 'destination' },
    resume: vi.fn(() => {
      ctx.state = 'running';
      return Promise.resolve();
    }),
    createOscillator: vi.fn(() => {
      const node = {
        type: 'sine',
        frequency: mockGainParam(),
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn()
      };
      oscNodes.push(node);
      return node;
    }),
    createGain: vi.fn(() => {
      const node = {
        gain: mockGainParam(),
        connect: vi.fn()
      };
      gainNodes.push(node);
      return node;
    }),
    createBiquadFilter: vi.fn(() => ({
      type: 'bandpass',
      frequency: mockGainParam(),
      Q: mockGainParam(),
      connect: vi.fn()
    })),
    createDynamicsCompressor: vi.fn(() => ({
      threshold: { setValueAtTime: vi.fn() },
      knee: { setValueAtTime: vi.fn() },
      ratio: { setValueAtTime: vi.fn() },
      attack: { setValueAtTime: vi.fn() },
      release: { setValueAtTime: vi.fn() },
      connect: vi.fn()
    })),
    createBuffer: vi.fn((channels, length, sampleRate) => ({
      channels,
      length,
      sampleRate,
      getChannelData: () => new Float32Array(length)
    })),
    createBufferSource: vi.fn(() => {
      const node = {
        buffer: null,
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn()
      };
      bufferSources.push(node);
      return node;
    }),
    _oscNodes: oscNodes,
    _bufferSources: bufferSources,
    _gainNodes: gainNodes
  };

  return ctx;
}

describe('Web Audio sound engine, iOS unlock & Typing Race key SFX', () => {
  let origAudioCtx;

  beforeEach(() => {
    localStorage.clear();
    saveSettings({ soundEnabled: true });
    origAudioCtx = window.AudioContext;
    __resetAudioForTest();
  });

  afterEach(() => {
    window.AudioContext = origAudioCtx;
    __resetAudioForTest();
    vi.restoreAllMocks();
  });

  it('unlocks suspended AudioContext with a silent buffer and schedules sound once resumed', async () => {
    const mockCtx = createMockAudioContext('suspended');
    window.AudioContext = vi.fn(function MockAudioContext() { return mockCtx; });

    unlockAudio();
    expect(mockCtx.resume).toHaveBeenCalled();
    expect(mockCtx._bufferSources.length).toBeGreaterThanOrEqual(1);

    mockCtx.state = 'suspended';
    playTone('cardPlay');
    expect(mockCtx.resume).toHaveBeenCalled();
    await Promise.resolve();
    await Promise.resolve();
    expect(mockCtx._oscNodes.length + mockCtx._bufferSources.length).toBeGreaterThan(1);
  });

  it('synthesizes audible keystroke and rich game sound effects across categories', () => {
    const mockCtx = createMockAudioContext('running');
    window.AudioContext = vi.fn(function MockAudioContext() { return mockCtx; });

    ['key', 'keySpace', 'keyError', 'cardDeal', 'cardPlay', 'diceRoll', 'pieceMove', 'capture', 'win', 'uiTap'].forEach((tone) => {
      playTone(tone);
    });

    expect(mockCtx._oscNodes.length).toBeGreaterThanOrEqual(8);
    expect(mockCtx._bufferSources.length).toBeGreaterThanOrEqual(3);
  });

  it('plays mechanical keystroke audio on Typing Race keydown/input without muting enabled settings', () => {
    const mockCtx = createMockAudioContext('running');
    window.AudioContext = vi.fn(function MockAudioContext() { return mockCtx; });

    const root = document.createElement('div');
    const cleanup = mountTypingRace(root, {
      game: { id: 'typing-race', title: 'Typing Race', category: 'multi', xpBase: 65 }
    });

    const input = root.querySelector('#tr-input');
    expect(input).not.toBeNull();

    // Simulate mobile/desktop typing input on expected first character
    const passageText = root.querySelector('#tr-passage')?.textContent || 'T';
    const firstChar = passageText[0];
    input.dispatchEvent(new KeyboardEvent('keydown', { key: firstChar, bubbles: true }));
    input.value = firstChar;
    input.dispatchEvent(new Event('input', { bubbles: true }));

    // Should have scheduled sound nodes cleanly (once per keystroke, not silent)
    expect(mockCtx._oscNodes.length).toBeGreaterThanOrEqual(1);
    expect(mockCtx._bufferSources.length).toBeGreaterThanOrEqual(1);

    cleanup();
  });

  it('sets navigator.audioSession.type="playback" and plays HTML5 WAV fallback when AudioContext cannot synchronously resume', () => {
    const origAudioSession = navigator.audioSession;
    const origHtmlAudio = window.Audio;
    const playedSrcs = [];
    const sessionObj = { type: 'ambient' };
    Object.defineProperty(navigator, 'audioSession', { configurable: true, value: sessionObj, writable: true });

    window.Audio = vi.fn(function MockHtmlAudio(src = '') {
      return {
        src,
        volume: 1,
        currentTime: 0,
        setAttribute: vi.fn(),
        pause: vi.fn(),
        play: vi.fn(function play() {
          playedSrcs.push(this.src);
          return Promise.resolve();
        })
      };
    });

    const stuckCtx = createMockAudioContext('suspended');
    stuckCtx.resume = vi.fn(() => new Promise(() => {}));
    window.AudioContext = vi.fn(function MockStuckCtx() { return stuckCtx; });

    unlockAudio();
    expect(navigator.audioSession.type).toBe('playback');

    playTone('key');
    expect(playedSrcs.some((s) => s.startsWith('data:audio/wav;base64,'))).toBe(true);

    window.Audio = origHtmlAudio;
    Object.defineProperty(navigator, 'audioSession', { configurable: true, value: origAudioSession, writable: true });
  });
});
