import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mountTypingRace } from '../src/games/typing/typing.js';
import { renderPlayShellPage } from '../src/pages/play-shell.js';
import { getSettings, saveSettings } from '../src/services/storage.js';
import {
  playTone,
  setSoundProfile,
  getSoundProfile,
  setTypingSwitchStyle,
  getTypingSwitchStyle,
  unlockAudio,
  __resetAudioForTest
} from '../src/utils/sound.js';

function createMockAudioContext(initialState = 'running') {
  const oscNodes = [];
  const bufferSources = [];
  const gainNodes = [];
  const filterNodes = [];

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
    createBiquadFilter: vi.fn(() => {
      const node = {
        type: 'bandpass',
        frequency: mockGainParam(),
        Q: mockGainParam(),
        connect: vi.fn()
      };
      filterNodes.push(node);
      return node;
    }),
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
    _gainNodes: gainNodes,
    _filterNodes: filterNodes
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

  it('synthesizes audible keystroke and rich game sound effects across categories including combo and click', () => {
    const mockCtx = createMockAudioContext('running');
    window.AudioContext = vi.fn(function MockAudioContext() { return mockCtx; });

    ['key', 'keySpace', 'keyBackspace', 'keyError', 'cardDeal', 'cardPlay', 'diceRoll', 'pieceMove', 'capture', 'combo', 'click', 'win', 'uiTap'].forEach((tone) => {
      playTone(tone);
    });

    expect(mockCtx._oscNodes.length).toBeGreaterThanOrEqual(12);
    expect(mockCtx._bufferSources.length).toBeGreaterThanOrEqual(5);
  });

  it('differentiates acoustic frequencies and waveforms per game profile', () => {
    const mockCtx = createMockAudioContext('running');
    window.AudioContext = vi.fn(function MockAudioContext() { return mockCtx; });

    const captureFirstFreq = (profile, tone) => {
      const startLen = mockCtx._oscNodes.length;
      setSoundProfile(profile);
      playTone(tone);
      expect(mockCtx._oscNodes.length).toBeGreaterThan(startLen);
      return mockCtx._oscNodes[startLen].frequency.setValueAtTime.mock.calls[0][0];
    };

    const chessMove = captureFirstFreq('chess', 'pieceMove');
    const checkersMove = captureFirstFreq('checkers', 'pieceMove');
    const tttMove = captureFirstFreq('tic-tac-toe', 'pieceMove');
    expect(chessMove).not.toBe(checkersMove);
    expect(checkersMove).not.toBe(tttMove);

    const sudokuOk = captureFirstFreq('sudoku', 'success');
    const mathOk = captureFirstFreq('math-challenge', 'success');
    const quizOk = captureFirstFreq('quiz-battle', 'success');
    const spotOk = captureFirstFreq('spot-difference', 'success');
    expect(new Set([sudokuOk, mathOk, quizOk, spotOk]).size).toBe(4);
  });

  it('plays distinct mechanical, creamy, and typewriter switch profiles and handles keydown/IME fallback 1:1', () => {
    const mockCtx = createMockAudioContext('running');
    window.AudioContext = vi.fn(function MockAudioContext() { return mockCtx; });

    const root = document.createElement('div');
    const cleanup = mountTypingRace(root, {
      game: { id: 'typing-race', title: 'Typing Race', category: 'multi', xpBase: 65 }
    });

    const input = root.querySelector('#tr-input');
    const styleBtn = root.querySelector('#tr-key-style');
    expect(input).not.toBeNull();
    expect(styleBtn).not.toBeNull();
    expect(getTypingSwitchStyle()).toBe('mechanical');

    // 1) Mechanical default keydown + matching input fires exactly one sound set
    const passageText = root.querySelector('#tr-passage')?.textContent || 'T';
    const firstChar = passageText[0];
    const oscBefore = mockCtx._oscNodes.length;
    const bufBefore = mockCtx._bufferSources.length;
    input.dispatchEvent(new KeyboardEvent('keydown', { key: firstChar, bubbles: true }));
    input.value = firstChar;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(mockCtx._oscNodes.length - oscBefore).toBe(1);
    expect(mockCtx._bufferSources.length - bufBefore).toBeGreaterThanOrEqual(2);

    // 2) Mobile IME Unidentified keydown triggers input fallback once cleanly (no extra unlock buffer)
    const secondChar = passageText[1] || 'a';
    const oscImeBefore = mockCtx._oscNodes.length;
    const bufImeBefore = mockCtx._bufferSources.length;
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Unidentified', bubbles: true }));
    input.value = `${firstChar}${secondChar}`;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(mockCtx._oscNodes.length - oscImeBefore).toBe(1);
    expect(mockCtx._bufferSources.length - bufImeBefore).toBe(2);

    // 2b) Typo and Backspace trigger keyError (2 oscs) and keyBackspace (2 oscs)
    const oscErrBefore = mockCtx._oscNodes.length;
    const wrongChar = passageText[2] === 'z' ? 'x' : 'z';
    input.dispatchEvent(new KeyboardEvent('keydown', { key: wrongChar, bubbles: true }));
    input.value = `${firstChar}${secondChar}${wrongChar}`;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(mockCtx._oscNodes.length - oscErrBefore).toBe(2);

    const oscBsBefore = mockCtx._oscNodes.length;
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true }));
    input.value = `${firstChar}${secondChar}`;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(mockCtx._oscNodes.length - oscBsBefore).toBe(2);

    // 3) Cycle switch styles: mechanical -> creamy -> typewriter
    styleBtn.click();
    expect(getTypingSwitchStyle()).toBe('creamy');
    expect(getSettings().typingSwitchStyle).toBe('creamy');
    styleBtn.click();
    expect(getTypingSwitchStyle()).toBe('typewriter');
    setTypingSwitchStyle('mechanical');

    cleanup();
  });

  it('activates game sound profile in Play shell and resets back to global on cleanup', () => {
    const view = renderPlayShellPage({ routeParams: { slug: 'chess' } });
    const host = document.createElement('div');
    host.innerHTML = view.html;
    const cleanup = view.onMount(host);
    expect(getSoundProfile()).toBe('chess');
    cleanup();
    expect(getSoundProfile()).toBe('global');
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
