import { getTrophyIllustrationSvg } from '../../components/game-art.js';
import { showToast } from '../../components/toast.js';
import { recordCompletedGame } from '../../services/guest.js';
import { getLanguage, t } from '../../services/i18n.js';
import {
  advanceGameLevelOnWin,
  bindLevelBar,
  getGameLevelState,
  getLevelSpec,
  renderLevelBar,
  renderNextLevelButton,
  setGameLevel
} from '../../services/levels.js';
import { launchConfetti } from '../../utils/fx.js';
import { escapeHtml, formatNumber, iconSvg } from '../../utils/helpers.js';
import { playTone } from '../../utils/sound.js';
import {
  drawQuestions,
  drawWords,
  generateSpotDifferenceRound,
  generateVisualSearchRound,
  renderDrillShapeSvg
} from './brain-drills-engine.js';

function mistakeBadgeHtml(mistakes, maxMistakes = 3, label = null) {
  const isId = getLanguage() === 'id';
  const text = label || (isId ? 'Salah' : 'Mistakes');
  const cls = mistakes >= maxMistakes - 1 ? 'badge--danger' : 'badge--neutral';
  return `<span class="badge ${cls} tabular-nums" id="drill-mistakes-badge">${escapeHtml(text)}: ${mistakes}/${maxMistakes}</span>`;
}

function renderShotClockHtml(leftSec, maxSec, idPrefix = 'drill-sc') {
  const pct = Math.max(0, Math.min(100, Math.round((leftSec / Math.max(1, maxSec)) * 100)));
  const color = pct <= 28 ? 'var(--status-danger)' : pct <= 55 ? 'var(--accent-yellow)' : 'var(--accent-teal)';
  return `
    <div class="shot-clock" id="${idPrefix}">
      <span class="shot-clock__label tabular-nums" id="${idPrefix}-val" style="font-size:0.78rem;font-weight:800;color:${pct <= 28 ? 'var(--status-danger)' : 'var(--ink-secondary)'};min-width:34px;">${leftSec.toFixed(1)}s</span>
      <div class="shot-clock__track">
        <div class="shot-clock__fill" id="${idPrefix}-fill" style="width:${pct}%;background-color:${color};"></div>
      </div>
    </div>
  `;
}

function renderOutcomeCard(container, {
  game,
  won = true,
  badgeText = '',
  title,
  metricLabel,
  nextLevel = null,
  onNextLevel = null,
  onReplay,
  backHref = '#/brain-training'
}) {
  const isId = getLanguage() === 'id';
  container.innerHTML = `
    <div class="bento-card drill-result-card animate-pop" style="max-width:540px;margin-inline:auto;text-align:center;display:flex;flex-direction:column;align-items:center;gap:16px;">
      ${won ? getTrophyIllustrationSvg() : ''}
      <span class="badge ${won ? 'badge--purple' : 'badge--danger'}">${escapeHtml(badgeText || (won ? game.title : (isId ? 'KESEMPATAN HABIS' : 'OUT OF CHANCES')))}</span>
      <h1 class="section-h2">${escapeHtml(title)}</h1>
      <p class="tabular-nums" style="font-size:1.05rem;font-weight:700;color:${won ? 'var(--brand-primary)' : 'var(--ink-secondary)'};">${escapeHtml(metricLabel)}</p>
      <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;">
        ${won && nextLevel ? renderNextLevelButton(nextLevel, 'drill-next-level') : ''}
        <button type="button" class="btn btn--primary" id="drill-replay">${iconSvg('refresh', 16)}<span>${won ? escapeHtml(t('play.playAgain')) : escapeHtml(t('play.tryAgain'))}</span></button>
        <a href="${escapeHtml(backHref)}" class="btn btn--secondary">${isId ? 'Kembali' : 'Back to Hub'}</a>
      </div>
    </div>
  `;
  container.querySelector('#drill-next-level')?.addEventListener('click', () => {
    if (typeof onNextLevel === 'function' && nextLevel) onNextLevel(nextLevel);
  });
  container.querySelector('#drill-replay')?.addEventListener('click', onReplay);
  if (won) launchConfetti(container.querySelector('.drill-result-card'));
}

/* 1. REACTION TEST */
export function mountReactionTest(container, { game, shellControl = null, onFinish } = {}) {
  const MAX_FALSE_STARTS = 3;
  let activeLevel = getGameLevelState(game.id).currentLevel;
  let phase = 'idle'; // idle | waiting | decoy | ready | early | done | lost
  let trials = [];
  let falseStarts = 0;
  let lastEarlyWasDecoy = false;
  let goTimestamp = 0;
  let waitTimeout = null;
  let decoyTimeout = null;
  let decoyRestoreTimeout = null;
  let lastAdvance = null;

  const trialsTarget = () => (activeLevel <= 4 ? 5 : activeLevel <= 8 ? 6 : 7);
  const maxAvgMsForLevel = () => (activeLevel >= 4 ? Math.max(250, 440 - activeLevel * 18) : null);

  const clearWait = () => {
    if (waitTimeout) window.clearTimeout(waitTimeout);
    if (decoyTimeout) window.clearTimeout(decoyTimeout);
    if (decoyRestoreTimeout) window.clearTimeout(decoyRestoreTimeout);
    waitTimeout = null;
    decoyTimeout = null;
    decoyRestoreTimeout = null;
  };

  const startRound = () => {
    clearWait();
    phase = 'waiting';
    lastEarlyWasDecoy = false;
    render();
    const minWait = activeLevel >= 7 ? 950 : 1300;
    const span = activeLevel >= 7 ? 2400 : 2000;
    const shouldDecoy = activeLevel >= 3 && Math.random() < (0.38 + activeLevel * 0.05);

    if (shouldDecoy) {
      const decoyAt = 550 + Math.floor(Math.random() * 650);
      const decoyDur = 680;
      const delay = decoyAt + decoyDur + 550 + Math.floor(Math.random() * 1100);

      decoyTimeout = window.setTimeout(() => {
        if (phase !== 'waiting') return;
        phase = 'decoy';
        playTone('tap');
        render();
        decoyRestoreTimeout = window.setTimeout(() => {
          if (phase !== 'decoy') return;
          phase = 'waiting';
          render();
        }, decoyDur);
      }, decoyAt);

      waitTimeout = window.setTimeout(() => {
        phase = 'ready';
        goTimestamp = performance.now();
        playTone('success');
        render();
      }, delay);
    } else {
      const delay = minWait + Math.floor(Math.random() * span);
      waitTimeout = window.setTimeout(() => {
        phase = 'ready';
        goTimestamp = performance.now();
        playTone('success');
        render();
      }, delay);
    }
  };

  const restart = () => {
    clearWait();
    trials = [];
    falseStarts = 0;
    lastEarlyWasDecoy = false;
    lastAdvance = null;
    phase = 'idle';
    shellControl?.markFinished?.(false);
    render();
  };

  const render = () => {
    const isId = getLanguage() === 'id';
    const totalTrials = trialsTarget();
    const speedCap = maxAvgMsForLevel();

    if (phase === 'done') {
      const avg = Math.round(trials.reduce((a, b) => a + b, 0) / trials.length);
      const metSpeed = !speedCap || avg <= speedCap;
      renderOutcomeCard(container, {
        game,
        won: metSpeed,
        badgeText: metSpeed ? `${game.title} · Lv.${activeLevel}` : (isId ? `KURANG CEPAT · Lv.${activeLevel}` : `TOO SLOW · Lv.${activeLevel}`),
        title: metSpeed
          ? (isId ? `Rata-rata Refleks: ${avg} ms` : `Average Reflex: ${avg} ms`)
          : (isId ? `Rata-rata ${avg} ms (Butuh ≤ ${speedCap} ms)` : `Avg ${avg} ms (Need ≤ ${speedCap} ms)`),
        metricLabel: `${isId ? 'Percobaan' : 'Trials'}: ${trials.map((v) => `${v}ms`).join(' • ')}`,
        nextLevel: metSpeed ? (lastAdvance?.nextLevel || null) : null,
        onNextLevel: (lv) => {
          setGameLevel(game.id, lv);
          activeLevel = lv;
          restart();
        },
        onReplay: restart
      });
      return;
    }

    if (phase === 'lost') {
      renderOutcomeCard(container, {
        game,
        won: false,
        badgeText: isId ? 'TERLALU BANYAK SALAH START' : 'TOO MANY FALSE STARTS',
        title: isId ? 'Kesempatan Habis' : 'Out of Chances',
        metricLabel: isId
          ? `Mencapai ${MAX_FALSE_STARTS}/${MAX_FALSE_STARTS} klik terlalu cepat. Tunggu warna Emas sebelum mengetuk.`
          : `Reached ${MAX_FALSE_STARTS}/${MAX_FALSE_STARTS} false starts. Wait for Gold before tapping.`,
        onReplay: restart
      });
      return;
    }

    const chancesLeft = MAX_FALSE_STARTS - falseStarts;
    const panelBg = phase === 'ready'
      ? 'var(--accent-gold)'
      : phase === 'decoy'
        ? '#7C3AED'
        : phase === 'waiting'
          ? 'var(--ink-primary)'
          : phase === 'early'
            ? 'var(--status-danger)'
            : 'var(--bg-surface)';
    const panelColor = phase === 'idle' || phase === 'ready' ? 'var(--ink-primary)' : '#FFFDF9';
    const cueIcon = phase === 'ready' ? 'bolt' : phase === 'waiting' ? 'clock' : (phase === 'early' || phase === 'decoy') ? 'alert' : 'play';
    const prompt = phase === 'idle'
      ? (isId ? `Klik di sini untuk memulai ${totalTrials} percobaan refleks` : `Click anywhere here to begin ${totalTrials} reflex trials`)
      : phase === 'waiting'
        ? (isId ? 'Tahan... Tunggu warna Emas!' : 'Hold steady... Wait for Gold!')
        : phase === 'decoy'
          ? (isId ? 'JEBAKAN UNGU! Jangan ketuk — Tunggu Emas!' : 'PURPLE DECOY! Hold still — Wait for Gold!')
          : phase === 'ready'
            ? (isId ? 'KETUK SEKARANG!' : 'TAP NOW!')
            : lastEarlyWasDecoy
              ? (isId ? `Kena jebakan ungu! Sisa ${chancesLeft} kesempatan — klik ulang` : `Caught by purple decoy! ${chancesLeft} chance${chancesLeft === 1 ? '' : 's'} left — click to retry`)
              : (isId ? `Terlalu cepat! Sisa ${chancesLeft} kesempatan — klik untuk coba lagi` : `Too early! ${chancesLeft} chance${chancesLeft === 1 ? '' : 's'} left — click to retry trial`);

    container.innerHTML = `
      <div class="math-arena">
        ${renderLevelBar(game.id, { activeLevel, compact: true })}

        <div class="arena-hud-bar">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="badge badge--teal tabular-nums">${isId ? 'Percobaan' : 'Trial'} ${Math.min(totalTrials, trials.length + 1)} / ${totalTrials}</span>
            ${mistakeBadgeHtml(falseStarts, MAX_FALSE_STARTS, isId ? 'Salah Start' : 'False Starts')}
            ${speedCap ? `<span class="badge badge--yellow tabular-nums">${isId ? 'Target' : 'Goal'} ≤ ${speedCap}ms</span>` : ''}
          </div>
          <span class="tabular-nums" style="font-size:0.875rem;color:var(--ink-secondary);">
            ${isId ? 'Terakhir' : 'Last'}: ${trials.length ? `${trials[trials.length - 1]} ms` : '—'}
          </span>
        </div>

        <button
          type="button"
          id="reflex-pad"
          class="reflex-pad"
          style="border-radius:var(--radius-xl);border:2.5px solid var(--ink-primary);background-color:${panelBg};color:${panelColor};font-family:var(--font-display);font-size:clamp(1.35rem,3vw,2rem);font-weight:700;padding:24px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;"
        >
          ${iconSvg(cueIcon === 'bolt' ? 'flame' : cueIcon, 34)}
          <span>${prompt}</span>
        </button>
      </div>
    `;

    bindLevelBar(container, game.id, (picked) => {
      activeLevel = picked;
      restart();
    });

    container.querySelector('#reflex-pad')?.addEventListener('click', () => {
      if (phase === 'idle' || phase === 'early') {
        startRound();
      } else if (phase === 'waiting' || phase === 'decoy') {
        const hitDecoy = phase === 'decoy';
        clearWait();
        falseStarts += 1;
        lastEarlyWasDecoy = hitDecoy;
        playTone('error');
        if (falseStarts >= MAX_FALSE_STARTS) {
          phase = 'lost';
          shellControl?.markFinished?.(true);
          const summary = recordCompletedGame({
            gameId: game.id,
            gameTitle: game.title,
            category: game.category,
            mode: `${totalTrials} Trials · Lv.${activeLevel}`,
            result: 'loss',
            score: 0,
            xpEarned: 15,
            durationSec: 12
          });
          summary.newlyUnlocked.forEach((a) => showToast({ message: `Achievement Unlocked: ${a.title}`, type: 'info' }));
          if (typeof onFinish === 'function') onFinish();
        } else {
          phase = 'early';
        }
        render();
      } else if (phase === 'ready') {
        const ms = Math.max(85, Math.round(performance.now() - goTimestamp));
        trials.push(ms);
        playTone('tap');
        if (trials.length >= totalTrials) {
          phase = 'done';
          shellControl?.markFinished?.(true);
          const avg = Math.round(trials.reduce((a, b) => a + b, 0) / trials.length);
          const metSpeed = !speedCap || avg <= speedCap;
          const spec = getLevelSpec(activeLevel);
          playTone(metSpeed ? 'win' : 'lose');
          if (metSpeed) {
            lastAdvance = advanceGameLevelOnWin(game.id, activeLevel);
            if (lastAdvance.newlyUnlocked) {
              showToast({ message: t('level.unlockedToast', { level: lastAdvance.unlockedLevel }), type: 'success' });
            }
          }
          const summary = recordCompletedGame({
            gameId: game.id,
            gameTitle: game.title,
            category: game.category,
            mode: `${totalTrials} Trials · Lv.${activeLevel}`,
            result: metSpeed ? 'win' : 'loss',
            score: metSpeed ? Math.max(100, Math.round((700 - avg) * spec.xpMult)) : Math.max(40, Math.round(250 - (avg - (speedCap || 400)))),
            accuracy: Math.max(40, Math.min(100, Math.round(120 - avg / 5))),
            xpEarned: metSpeed ? Math.round(game.xpBase * spec.xpMult) : 20,
            durationSec: 18
          });
          summary.newlyUnlocked.forEach((a) => showToast({ message: `Achievement Unlocked: ${a.title}`, type: 'info' }));
          if (typeof onFinish === 'function') onFinish();
          render();
        } else {
          startRound();
        }
      }
    });
  };

  restart();
  return clearWait;
}

/* 2. ATTENTION CHALLENGE (STROOP — BILINGUAL EN / ID) */
export function mountAttentionChallenge(container, { game, shellControl = null, onFinish } = {}) {
  const ITEMS = [
    { key: 'GREEN', labelEn: 'GREEN', labelId: 'HIJAU', hex: '#10B981' },
    { key: 'AMBER', labelEn: 'AMBER', labelId: 'KUNING', hex: '#D97706' },
    { key: 'BLUE', labelEn: 'BLUE', labelId: 'BIRU', hex: '#2563EB' },
    { key: 'RED', labelEn: 'RED', labelId: 'MERAH', hex: '#EF4444' }
  ];
  const MAX_MISTAKES = 3;
  let activeLevel = getGameLevelState(game.id).currentLevel;
  let round = 0;
  let correct = 0;
  let mistakes = 0;
  let lockedChoice = null;
  let flashTimeout = null;
  let shotTimer = null;
  let shotMaxMs = 7200;
  let shotLeftMs = 7200;
  let current = null;
  let finished = false;
  let lastAdvance = null;

  const totalRounds = () => (activeLevel <= 2 ? 8 : activeLevel <= 6 ? 10 : 12);

  const clearTimer = () => {
    if (flashTimeout) window.clearTimeout(flashTimeout);
    if (shotTimer) window.clearInterval(shotTimer);
    flashTimeout = null;
    shotTimer = null;
  };

  const stopShotClock = () => {
    if (shotTimer) window.clearInterval(shotTimer);
    shotTimer = null;
  };

  const syncShotClockDom = () => {
    const valEl = container.querySelector('#att-sc-val');
    const fillEl = container.querySelector('#att-sc-fill');
    if (valEl) valEl.textContent = `${Math.max(0, shotLeftMs / 1000).toFixed(1)}s`;
    if (fillEl) {
      const pct = Math.max(0, Math.min(100, Math.round((shotLeftMs / Math.max(1, shotMaxMs)) * 100)));
      fillEl.style.width = `${pct}%`;
      fillEl.style.backgroundColor = pct <= 28 ? 'var(--status-danger)' : pct <= 55 ? 'var(--accent-yellow)' : 'var(--accent-teal)';
    }
  };

  const startShotClock = () => {
    stopShotClock();
    if (finished || lockedChoice !== null) return;
    shotMaxMs = Math.max(3600, 7600 - activeLevel * 400);
    shotLeftMs = shotMaxMs;
    shotTimer = window.setInterval(() => {
      if (finished || lockedChoice !== null) return;
      shotLeftMs -= 200;
      if (shotLeftMs <= 0) {
        shotLeftMs = 0;
        syncShotClockDom();
        stopShotClock();
        mistakes += 1;
        round += 1;
        playTone('error');
        nextRound();
        return;
      }
      syncShotClockDom();
    }, 200);
  };

  const submitChoice = (pickedKey) => {
    if (finished || lockedChoice !== null || !current) return;
    stopShotClock();
    lockedChoice = pickedKey;
    if (pickedKey === current.inkKey) {
      correct += 1;
      playTone('success');
    } else {
      mistakes += 1;
      playTone('error');
    }
    render();
    flashTimeout = window.setTimeout(() => {
      round += 1;
      nextRound();
    }, 320);
  };

  const handleKeydown = (e) => {
    if (finished || lockedChoice !== null) return;
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target?.tagName)) return;
    if (['1', '2', '3', '4'].includes(e.key)) {
      e.preventDefault();
      const item = ITEMS[Number(e.key) - 1];
      if (item) submitChoice(item.key);
    }
  };

  const nextRound = () => {
    const isId = getLanguage() === 'id';
    const roundsGoal = totalRounds();

    if (mistakes >= MAX_MISTAKES) {
      clearTimer();
      finished = true;
      shellControl?.markFinished?.(true);
      playTone('lose');
      const acc = round > 0 ? Math.round((correct / round) * 100) : 0;
      const summary = recordCompletedGame({
        gameId: game.id,
        gameTitle: game.title,
        category: game.category,
        mode: `Stroop Focus · Lv.${activeLevel}`,
        result: 'loss',
        score: correct * 80,
        accuracy: acc,
        xpEarned: 15,
        durationSec: 20
      });
      summary.newlyUnlocked.forEach((a) => showToast({ message: `Achievement Unlocked: ${a.title}`, type: 'info' }));
      if (typeof onFinish === 'function') onFinish();
      renderOutcomeCard(container, {
        game,
        won: false,
        badgeText: isId ? 'TERLALU BANYAK SALAH' : 'TOO MANY MISTAKES',
        title: isId ? 'Kesempatan Habis' : 'Out of Chances',
        metricLabel: isId
          ? `Mencapai ${MAX_MISTAKES}/${MAX_MISTAKES} salah di Ronde ${round} / ${roundsGoal} (${correct} benar).`
          : `Reached ${MAX_MISTAKES}/${MAX_MISTAKES} mistakes at Round ${round} / ${roundsGoal} (${correct} correct).`,
        onReplay: restart
      });
      return;
    }

    if (round >= roundsGoal) {
      clearTimer();
      finished = true;
      shellControl?.markFinished?.(true);
      playTone('win');
      const spec = getLevelSpec(activeLevel);
      const acc = Math.round((correct / roundsGoal) * 100);
      lastAdvance = advanceGameLevelOnWin(game.id, activeLevel);
      if (lastAdvance.newlyUnlocked) {
        showToast({ message: t('level.unlockedToast', { level: lastAdvance.unlockedLevel }), type: 'success' });
      }
      const summary = recordCompletedGame({
        gameId: game.id,
        gameTitle: game.title,
        category: game.category,
        mode: `Stroop Focus · Lv.${activeLevel}`,
        result: 'win',
        score: Math.round(correct * 100 * spec.xpMult),
        accuracy: acc,
        xpEarned: Math.round(game.xpBase * spec.xpMult),
        durationSec: 30
      });
      summary.newlyUnlocked.forEach((a) => showToast({ message: `Achievement Unlocked: ${a.title}`, type: 'info' }));
      if (typeof onFinish === 'function') onFinish();
      renderOutcomeCard(container, {
        game,
        won: true,
        badgeText: isId ? `FOKUS SELESAI · Lv.${activeLevel}` : `FOCUS COMPLETE · Lv.${activeLevel}`,
        title: isId ? `Akurasi Fokus: ${acc}%` : `Focus Accuracy: ${acc}%`,
        metricLabel: isId
          ? `${correct} dari ${roundsGoal} warna tinta cocok (${mistakes}/${MAX_MISTAKES} salah)`
          : `${correct} of ${roundsGoal} ink colors matched (${mistakes}/${MAX_MISTAKES} mistakes)`,
        nextLevel: lastAdvance?.nextLevel || null,
        onNextLevel: (lv) => {
          setGameLevel(game.id, lv);
          activeLevel = lv;
          restart();
        },
        onReplay: restart
      });
      return;
    }

    // Higher levels increase Stroop incongruence (word != ink color)
    const inkItem = ITEMS[Math.floor(Math.random() * ITEMS.length)];
    const forceMismatch = Math.random() < (0.45 + activeLevel * 0.05);
    const wordPool = forceMismatch ? ITEMS.filter((i) => i.key !== inkItem.key) : ITEMS;
    const wordItem = wordPool[Math.floor(Math.random() * wordPool.length)];
    current = {
      wordEn: wordItem.labelEn,
      wordId: wordItem.labelId,
      inkKey: inkItem.key,
      inkHex: inkItem.hex
    };
    lockedChoice = null;
    startShotClock();
    render();
  };

  const restart = () => {
    clearTimer();
    round = 0;
    correct = 0;
    mistakes = 0;
    lockedChoice = null;
    finished = false;
    lastAdvance = null;
    shellControl?.markFinished?.(false);
    nextRound();
  };

  const render = () => {
    const isId = getLanguage() === 'id';
    const roundsGoal = totalRounds();
    container.innerHTML = `
      <div class="math-arena">
        ${renderLevelBar(game.id, { activeLevel, compact: true })}

        <div class="arena-hud-bar">
          <span class="badge badge--purple tabular-nums">${isId ? 'Ronde' : 'Round'} ${round + 1} / ${roundsGoal}</span>
          <div style="display:flex;gap:8px;align-items:center;">
            ${mistakeBadgeHtml(mistakes, MAX_MISTAKES)}
            <span class="badge badge--teal tabular-nums">${isId ? 'Benar' : 'Correct'}: ${correct}</span>
          </div>
        </div>

        ${renderShotClockHtml(shotLeftMs / 1000, shotMaxMs / 1000, 'att-sc')}

        <div class="math-prompt-box">
          <span class="eyebrow">${isId ? 'Pilih WARNA TINTA (Abaikan tulisan katanya · Tombol 1–4)' : 'Tap the INK COLOR (Ignore the written word · Keys 1–4)'}</span>
          <div class="math-equation" style="margin-top:16px;color:${current.inkHex};">${isId ? current.wordId : current.wordEn}</div>
        </div>

        <div class="answer-grid-2x2 answer-grid-2x2--compact">
          ${ITEMS.map((item, idx) => {
            let cls = '';
            if (lockedChoice !== null) {
              if (item.key === current.inkKey) cls = 'is-correct';
              else if (item.key === lockedChoice) cls = 'is-wrong';
            }
            const label = isId ? item.labelId : item.labelEn;
            return `
              <button type="button" class="answer-tile ${cls}" data-stroop="${item.key}" ${lockedChoice !== null ? 'disabled' : ''}>
                <span class="keycap-hint">${idx + 1}</span>
                <span style="width:18px;height:18px;border-radius:5px;background-color:${item.hex};flex-shrink:0;"></span>
                <span style="flex:1;text-align:center;">${label}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;

    bindLevelBar(container, game.id, (picked) => {
      activeLevel = picked;
      restart();
    });

    container.querySelectorAll('[data-stroop]').forEach((btn) => {
      btn.addEventListener('click', () => submitChoice(btn.getAttribute('data-stroop')));
    });
  };

  restart();
  document.addEventListener('keydown', handleKeydown);
  return () => {
    clearTimer();
    document.removeEventListener('keydown', handleKeydown);
  };
}

/* 3. VISUAL SEARCH */
export function mountVisualSearch(container, { game, shellControl = null, onFinish } = {}) {
  const MAX_MISTAKES = 3;
  let activeLevel = getGameLevelState(game.id).currentLevel;
  let round = 0;
  let score = 0;
  let mistakes = 0;
  let currentRound = null;
  let wrongIndices = new Set();
  let lastAdvance = null;
  let shotTimer = null;
  let shotMaxMs = 16000;
  let shotLeftMs = 16000;

  const totalRounds = () => (activeLevel <= 3 ? 5 : activeLevel <= 7 ? 6 : 8);

  const clearTimer = () => {
    if (shotTimer) window.clearInterval(shotTimer);
    shotTimer = null;
  };

  const syncShotClockDom = () => {
    const valEl = container.querySelector('#vs-sc-val');
    const fillEl = container.querySelector('#vs-sc-fill');
    if (valEl) valEl.textContent = `${Math.max(0, shotLeftMs / 1000).toFixed(1)}s`;
    if (fillEl) {
      const pct = Math.max(0, Math.min(100, Math.round((shotLeftMs / Math.max(1, shotMaxMs)) * 100)));
      fillEl.style.width = `${pct}%`;
      fillEl.style.backgroundColor = pct <= 28 ? 'var(--status-danger)' : pct <= 55 ? 'var(--accent-yellow)' : 'var(--accent-teal)';
    }
  };

  const startShotClock = () => {
    clearTimer();
    shotMaxMs = Math.max(7000, 17000 - activeLevel * 1000);
    shotLeftMs = shotMaxMs;
    shotTimer = window.setInterval(() => {
      shotLeftMs -= 200;
      if (shotLeftMs <= 0) {
        shotLeftMs = 0;
        syncShotClockDom();
        clearTimer();
        const isId = getLanguage() === 'id';
        mistakes += 1;
        playTone('error');
        if (mistakes < MAX_MISTAKES) {
          showToast({
            message: isId ? 'Waktu pencarian habis! (-1 kesempatan)' : 'Search time expired! (-1 chance)',
            type: 'warning'
          });
          round += 1;
        }
        next();
        return;
      }
      syncShotClockDom();
    }, 200);
  };

  const next = () => {
    const isId = getLanguage() === 'id';
    const roundsGoal = totalRounds();

    if (mistakes >= MAX_MISTAKES) {
      clearTimer();
      shellControl?.markFinished?.(true);
      playTone('lose');
      const summary = recordCompletedGame({
        gameId: game.id,
        gameTitle: game.title,
        category: game.category,
        mode: `Perception · Lv.${activeLevel}`,
        result: 'loss',
        score,
        accuracy: Math.round((round / Math.max(1, round + mistakes)) * 100),
        xpEarned: 15,
        durationSec: 20
      });
      summary.newlyUnlocked.forEach((a) => showToast({ message: `Achievement Unlocked: ${a.title}`, type: 'info' }));
      if (typeof onFinish === 'function') onFinish();
      renderOutcomeCard(container, {
        game,
        won: false,
        badgeText: isId ? 'TERLALU BANYAK SALAH' : 'TOO MANY MISTAKES',
        title: isId ? 'Kesempatan Habis' : 'Out of Chances',
        metricLabel: isId
          ? `Mencapai ${MAX_MISTAKES}/${MAX_MISTAKES} salah pada Ronde ${Math.min(roundsGoal, round + 1)} / ${roundsGoal} (Skor: ${formatNumber(score)}).`
          : `Reached ${MAX_MISTAKES}/${MAX_MISTAKES} mistakes on Round ${Math.min(roundsGoal, round + 1)} / ${roundsGoal} (Score: ${formatNumber(score)}).`,
        onReplay: restart
      });
      return;
    }

    if (round >= roundsGoal) {
      clearTimer();
      shellControl?.markFinished?.(true);
      playTone('win');
      const spec = getLevelSpec(activeLevel);
      const accuracy = Math.round((roundsGoal / (roundsGoal + mistakes)) * 100);
      lastAdvance = advanceGameLevelOnWin(game.id, activeLevel);
      if (lastAdvance.newlyUnlocked) {
        showToast({ message: t('level.unlockedToast', { level: lastAdvance.unlockedLevel }), type: 'success' });
      }
      const summary = recordCompletedGame({
        gameId: game.id,
        gameTitle: game.title,
        category: game.category,
        mode: `Perception · Lv.${activeLevel}`,
        result: 'win',
        score: Math.round(score * spec.xpMult),
        accuracy,
        xpEarned: Math.round(game.xpBase * spec.xpMult),
        durationSec: 25
      });
      summary.newlyUnlocked.forEach((a) => showToast({ message: `Achievement Unlocked: ${a.title}`, type: 'info' }));
      if (typeof onFinish === 'function') onFinish();
      renderOutcomeCard(container, {
        game,
        won: true,
        badgeText: isId ? `PERSEPSI SELESAI · Lv.${activeLevel}` : `PERCEPTION CLEARED · Lv.${activeLevel}`,
        title: isId ? 'Pencarian Visual Tuntas!' : 'Visual Search Cleared!',
        metricLabel: `${isId ? 'Skor' : 'Score'}: ${formatNumber(score)} pts • ${mistakes}/${MAX_MISTAKES} ${isId ? 'salah' : 'mistakes'}`,
        nextLevel: lastAdvance?.nextLevel || null,
        onNextLevel: (lv) => {
          setGameLevel(game.id, lv);
          activeLevel = lv;
          restart();
        },
        onReplay: restart
      });
      return;
    }

    currentRound = generateVisualSearchRound(round, activeLevel);
    wrongIndices = new Set();
    startShotClock();
    render();
  };

  const restart = () => {
    clearTimer();
    round = 0;
    score = 0;
    mistakes = 0;
    wrongIndices = new Set();
    lastAdvance = null;
    shellControl?.markFinished?.(false);
    next();
  };

  const render = () => {
    const isId = getLanguage() === 'id';
    const roundsGoal = totalRounds();
    container.innerHTML = `
      <div class="math-arena">
        ${renderLevelBar(game.id, { activeLevel, compact: true })}

        <div class="arena-hud-bar">
          <span class="badge badge--purple tabular-nums">${isId ? 'Ronde' : 'Round'} ${round + 1} / ${roundsGoal}</span>
          <span class="badge badge--navy" style="gap:8px;padding:4px 12px;">
            <span>${isId ? 'Cari Target:' : 'Find Target:'}</span>
            ${renderDrillShapeSvg(currentRound.target.shape, currentRound.target.color, 22)}
          </span>
          <div style="display:flex;gap:8px;align-items:center;">
            ${mistakeBadgeHtml(mistakes, MAX_MISTAKES)}
            <span class="badge badge--teal tabular-nums" id="vs-score-badge">${isId ? 'Skor' : 'Score'}: ${score}</span>
          </div>
        </div>

        ${renderShotClockHtml(shotLeftMs / 1000, shotMaxMs / 1000, 'vs-sc')}

        <div class="bento-card visual-search-grid" style="grid-template-columns:repeat(${currentRound.cols}, minmax(0, 1fr));">
          ${currentRound.tiles.map((tile, idx) => {
            const isWrong = wrongIndices.has(idx);
            return `
              <button
                type="button"
                class="btn btn--secondary visual-search-cell"
                data-vs-idx="${idx}"
                aria-label="${tile.shape} tile ${idx + 1}"
                ${isWrong ? 'disabled style="border-color:var(--status-danger);background-color:var(--status-danger-soft);opacity:0.5;"' : ''}
              >
                ${renderDrillShapeSvg(tile.shape, tile.color, 30)}
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;

    bindLevelBar(container, game.id, (picked) => {
      activeLevel = picked;
      restart();
    });

    container.querySelectorAll('[data-vs-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-vs-idx'));
        if (idx === currentRound.targetIdx) {
          score += 120;
          round += 1;
          playTone('success');
          next();
        } else if (!wrongIndices.has(idx)) {
          wrongIndices.add(idx);
          mistakes += 1;
          score = Math.max(0, score - 25);
          shotLeftMs = Math.max(0, shotLeftMs - 3000);
          playTone('error');
          syncShotClockDom();
          if (mistakes >= MAX_MISTAKES) {
            next();
          } else if (shotLeftMs <= 0) {
            clearTimer();
            round += 1;
            showToast({
              message: isId ? 'Waktu pencarian habis (-3d)!' : 'Time expired (-3s)!',
              type: 'warning'
            });
            next();
          } else {
            const rem = MAX_MISTAKES - mistakes;
            showToast({
              message: isId
                ? `Bentuk & warna belum tepat (-3d) — sisa ${rem} kesempatan`
                : `Not the exact shape + color (-3s) — ${rem} chance${rem === 1 ? '' : 's'} left`,
              type: 'warning'
            });
            render();
          }
        }
      });
    });
  };

  restart();
  return clearTimer;
}

/* 4. NUMBER SEQUENCE + IQ & LOGIC + SHAPE ROTATION */
export function mountQuestionSeries(container, { game, shellControl = null, onFinish } = {}) {
  const MAX_MISTAKES = 3;
  const backHref = game.category === 'brain' ? '#/brain-training' : '#/games';
  let activeLevel = getGameLevelState(game.id).currentLevel;
  let bank = [];
  let idx = 0;
  let correct = 0;
  let mistakes = 0;
  let lockedChoice = null;
  let flashTimeout = null;
  let shotTimer = null;
  let shotMaxMs = 20000;
  let shotLeftMs = 20000;
  let finished = false;
  let lastAdvance = null;

  const questionCount = () => (activeLevel <= 2 ? 5 : activeLevel <= 6 ? 6 : 8);

  const clearTimer = () => {
    if (flashTimeout) window.clearTimeout(flashTimeout);
    if (shotTimer) window.clearInterval(shotTimer);
    flashTimeout = null;
    shotTimer = null;
  };

  const stopShotClock = () => {
    if (shotTimer) window.clearInterval(shotTimer);
    shotTimer = null;
  };

  const syncShotClockDom = () => {
    const valEl = container.querySelector('#qs-sc-val');
    const fillEl = container.querySelector('#qs-sc-fill');
    if (valEl) valEl.textContent = `${Math.max(0, shotLeftMs / 1000).toFixed(1)}s`;
    if (fillEl) {
      const pct = Math.max(0, Math.min(100, Math.round((shotLeftMs / Math.max(1, shotMaxMs)) * 100)));
      fillEl.style.width = `${pct}%`;
      fillEl.style.backgroundColor = pct <= 28 ? 'var(--status-danger)' : pct <= 55 ? 'var(--accent-yellow)' : 'var(--accent-teal)';
    }
  };

  const startShotClock = () => {
    stopShotClock();
    if (finished || lockedChoice !== null || idx >= bank.length || mistakes >= MAX_MISTAKES) return;
    shotMaxMs = Math.max(11000, 22000 - activeLevel * 1000);
    shotLeftMs = shotMaxMs;
    shotTimer = window.setInterval(() => {
      if (finished || lockedChoice !== null) return;
      shotLeftMs -= 200;
      if (shotLeftMs <= 0) {
        shotLeftMs = 0;
        syncShotClockDom();
        stopShotClock();
        mistakes += 1;
        playTone('error');
        if (mistakes < MAX_MISTAKES) {
          idx += 1;
          startShotClock();
        }
        render();
        return;
      }
      syncShotClockDom();
    }, 200);
  };

  const submitAnswer = (picked) => {
    if (finished || lockedChoice !== null) return;
    const item = bank[idx];
    if (!item || picked < 0 || picked >= item.opts.length) return;
    stopShotClock();
    lockedChoice = picked;
    if (picked === item.ans) {
      correct += 1;
      playTone('success');
    } else {
      mistakes += 1;
      playTone('error');
    }
    render();
    flashTimeout = window.setTimeout(() => {
      lockedChoice = null;
      if (mistakes < MAX_MISTAKES) {
        idx += 1;
        startShotClock();
      }
      render();
    }, 420);
  };

  const handleKeydown = (e) => {
    if (finished || lockedChoice !== null) return;
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target?.tagName)) return;
    if (['1', '2', '3', '4'].includes(e.key)) {
      e.preventDefault();
      submitAnswer(Number(e.key) - 1);
    }
  };

  const restart = () => {
    clearTimer();
    bank = drawQuestions(game.id, questionCount(), getLanguage(), activeLevel);
    idx = 0;
    correct = 0;
    mistakes = 0;
    lockedChoice = null;
    finished = false;
    lastAdvance = null;
    shellControl?.markFinished?.(false);
    startShotClock();
    render();
  };

  const render = () => {
    const isId = getLanguage() === 'id';

    if (lockedChoice === null && mistakes >= MAX_MISTAKES) {
      if (finished) return;
      clearTimer();
      finished = true;
      shellControl?.markFinished?.(true);
      playTone('lose');
      const answered = correct + mistakes;
      const acc = answered > 0 ? Math.round((correct / answered) * 100) : 0;
      const summary = recordCompletedGame({
        gameId: game.id,
        gameTitle: game.title,
        category: game.category,
        mode: `Solo Logic · Lv.${activeLevel}`,
        result: 'loss',
        score: correct * 100,
        accuracy: acc,
        xpEarned: 15,
        durationSec: 30
      });
      summary.newlyUnlocked.forEach((a) => showToast({ message: `Achievement Unlocked: ${a.title}`, type: 'info' }));
      if (typeof onFinish === 'function') onFinish();
      renderOutcomeCard(container, {
        game,
        won: false,
        badgeText: isId ? 'TERLALU BANYAK SALAH' : 'TOO MANY MISTAKES',
        title: isId ? 'Kesempatan Habis' : 'Out of Chances',
        metricLabel: isId
          ? `Mencapai ${MAX_MISTAKES}/${MAX_MISTAKES} salah (${correct} / ${bank.length} terjawab).`
          : `Reached ${MAX_MISTAKES}/${MAX_MISTAKES} mistakes (${correct} / ${bank.length} solved).`,
        onReplay: restart,
        backHref
      });
      return;
    }

    if (lockedChoice === null && idx >= bank.length) {
      if (finished) return;
      clearTimer();
      finished = true;
      shellControl?.markFinished?.(true);
      playTone('win');
      const spec = getLevelSpec(activeLevel);
      const acc = Math.round((correct / bank.length) * 100);
      lastAdvance = advanceGameLevelOnWin(game.id, activeLevel);
      if (lastAdvance.newlyUnlocked) {
        showToast({ message: t('level.unlockedToast', { level: lastAdvance.unlockedLevel }), type: 'success' });
      }
      const summary = recordCompletedGame({
        gameId: game.id,
        gameTitle: game.title,
        category: game.category,
        mode: `Solo Logic · Lv.${activeLevel}`,
        result: 'win',
        score: Math.round(correct * 150 * spec.xpMult),
        accuracy: acc,
        xpEarned: Math.round(game.xpBase * spec.xpMult),
        durationSec: 45
      });
      summary.newlyUnlocked.forEach((a) => showToast({ message: `Achievement Unlocked: ${a.title}`, type: 'info' }));
      if (typeof onFinish === 'function') onFinish();
      renderOutcomeCard(container, {
        game,
        won: true,
        badgeText: isId ? `TANTANGAN SELESAI · Lv.${activeLevel}` : `CHALLENGE COMPLETE · Lv.${activeLevel}`,
        title: `${correct} / ${bank.length} ${isId ? 'Benar' : 'Correct'} (${acc}%)`,
        metricLabel: `${isId ? 'Skor' : 'Score'}: ${formatNumber(correct * 150)} pts • ${mistakes}/${MAX_MISTAKES} ${isId ? 'salah' : 'mistakes'}`,
        nextLevel: lastAdvance?.nextLevel || null,
        onNextLevel: (lv) => {
          setGameLevel(game.id, lv);
          activeLevel = lv;
          restart();
        },
        onReplay: restart,
        backHref
      });
      return;
    }

    const item = bank[idx];
    const shortOpts = item.opts.every((opt) => String(opt).length <= 10);

    container.innerHTML = `
      <div class="math-arena">
        ${renderLevelBar(game.id, { activeLevel, compact: true })}

        <div class="arena-hud-bar">
          <span class="badge badge--purple tabular-nums">${isId ? 'Soal' : 'Puzzle'} ${idx + 1} / ${bank.length}</span>
          <div style="display:flex;gap:8px;align-items:center;">
            ${mistakeBadgeHtml(mistakes, MAX_MISTAKES)}
            <span class="badge badge--teal tabular-nums">${isId ? 'Skor' : 'Score'}: ${correct * 150}</span>
          </div>
        </div>

        ${renderShotClockHtml(shotLeftMs / 1000, shotMaxMs / 1000, 'qs-sc')}

        <div class="bento-card" style="text-align:center;padding:28px;display:flex;flex-direction:column;align-items:center;gap:14px;">
          ${item.svg ? item.svg : ''}
          <h1 class="section-h2" style="font-size:clamp(1.2rem,2.4vw,1.6rem);">${escapeHtml(item.q)}</h1>
        </div>

        <div class="answer-grid-2x2 ${shortOpts ? 'answer-grid-2x2--compact' : ''}">
          ${item.opts.map((opt, oIdx) => {
            let cls = '';
            if (lockedChoice !== null) {
              if (oIdx === item.ans) cls = 'is-correct';
              else if (oIdx === lockedChoice) cls = 'is-wrong';
            }
            return `
              <button type="button" class="answer-tile ${cls}" data-qs-opt="${oIdx}" ${lockedChoice !== null ? 'disabled' : ''}>
                <span class="keycap-hint">${oIdx + 1}</span>
                <span style="flex:1;text-align:center;">${escapeHtml(opt)}</span>
              </button>
            `;
          }).join('')}
        </div>

        ${game.id === 'iq-logic' ? `
          <p style="font-size:0.8125rem;color:var(--ink-secondary);text-align:center;">
            ${isId ? 'Hanya untuk latihan kognitif & hiburan — bukan tes psikometri klinis.' : 'For cognitive training & entertainment only — not a clinical psychometric exam.'}
          </p>
        ` : ''}
      </div>
    `;

    bindLevelBar(container, game.id, (picked) => {
      activeLevel = picked;
      restart();
    });

    container.querySelectorAll('[data-qs-opt]').forEach((btn) => {
      btn.addEventListener('click', () => submitAnswer(Number(btn.getAttribute('data-qs-opt'))));
    });
  };

  restart();
  document.addEventListener('keydown', handleKeydown);
  return () => {
    clearTimer();
    document.removeEventListener('keydown', handleKeydown);
  };
}

/* 5. WORD SCRAMBLE (BILINGUAL EN / ID + LEVEL 1-10) */
export function mountWordScramble(container, { game, shellControl = null, onFinish } = {}) {
  const MAX_MISTAKES = 3;
  let activeLevel = getGameLevelState('word-scramble').currentLevel;
  let words = [];
  let idx = 0;
  let correct = 0;
  let mistakes = 0;
  let scrambled = '';
  let lastMissedWord = '';
  let lastAdvance = null;

  const wordCount = () => (activeLevel <= 2 ? 4 : activeLevel <= 6 ? 5 : 7);

  const scramble = (w) => {
    const chars = w.split('');
    for (let i = 0; i < 8; i += 1) {
      chars.sort(() => Math.random() - 0.5);
      if (chars.join('') !== w) break;
    }
    return chars.join(' ');
  };

  const restart = () => {
    words = drawWords(wordCount(), getLanguage(), activeLevel);
    idx = 0;
    correct = 0;
    mistakes = 0;
    lastMissedWord = '';
    lastAdvance = null;
    scrambled = scramble(words[0].word);
    shellControl?.markFinished?.(false);
    render();
  };

  const render = () => {
    const isId = getLanguage() === 'id';

    if (mistakes >= MAX_MISTAKES) {
      shellControl?.markFinished?.(true);
      const summary = recordCompletedGame({
        gameId: 'word-scramble',
        gameTitle: game.title,
        category: game.category,
        mode: `Vocabulary · Lv.${activeLevel}`,
        result: 'loss',
        score: correct * 100,
        xpEarned: 15,
        durationSec: 30
      });
      summary.newlyUnlocked.forEach((a) => showToast({ message: `Achievement Unlocked: ${a.title}`, type: 'info' }));
      if (typeof onFinish === 'function') onFinish();
      renderOutcomeCard(container, {
        game,
        won: false,
        badgeText: isId ? 'TERLALU BANYAK SALAH' : 'TOO MANY MISTAKES',
        title: isId ? 'Kesempatan Habis' : 'Out of Chances',
        metricLabel: isId
          ? `Mencapai ${MAX_MISTAKES}/${MAX_MISTAKES} salah. Jawabannya adalah "${lastMissedWord}" (${correct}/${words.length} terjawab).`
          : `Reached ${MAX_MISTAKES}/${MAX_MISTAKES} mistakes. Answer was "${lastMissedWord}" (${correct}/${words.length} solved).`,
        onReplay: restart,
        backHref: '#/games'
      });
      return;
    }

    if (idx >= words.length) {
      shellControl?.markFinished?.(true);
      const spec = getLevelSpec(activeLevel);
      lastAdvance = advanceGameLevelOnWin('word-scramble', activeLevel);
      if (lastAdvance.newlyUnlocked) {
        showToast({ message: t('level.unlockedToast', { level: lastAdvance.unlockedLevel }), type: 'success' });
      }
      const summary = recordCompletedGame({
        gameId: 'word-scramble',
        gameTitle: game.title,
        category: game.category,
        mode: `Vocabulary · Lv.${activeLevel}`,
        result: 'win',
        score: Math.round(correct * 120 * spec.xpMult),
        xpEarned: Math.round(game.xpBase * spec.xpMult),
        durationSec: 40
      });
      summary.newlyUnlocked.forEach((a) => showToast({ message: `Achievement Unlocked: ${a.title}`, type: 'info' }));
      if (typeof onFinish === 'function') onFinish();
      renderOutcomeCard(container, {
        game,
        won: true,
        badgeText: isId ? `KOSAKATA TUNTAS · Lv.${activeLevel}` : `VOCABULARY CLEARED · Lv.${activeLevel}`,
        title: isId ? 'Susun Kata Selesai!' : 'Word Scramble Complete!',
        metricLabel: `${correct} / ${words.length} ${isId ? 'kata terpecahkan' : 'words solved'} • ${mistakes}/${MAX_MISTAKES} ${isId ? 'salah' : 'mistakes'}`,
        nextLevel: lastAdvance?.nextLevel || null,
        onNextLevel: (lv) => {
          setGameLevel('word-scramble', lv);
          activeLevel = lv;
          restart();
        },
        onReplay: restart,
        backHref: '#/games'
      });
      return;
    }

    const item = words[idx];
    container.innerHTML = `
      <div class="math-arena">
        ${renderLevelBar('word-scramble', { activeLevel, compact: true })}

        <div class="arena-hud-bar">
          <span class="badge badge--purple tabular-nums">${isId ? 'Kata' : 'Word'} ${idx + 1} / ${words.length}</span>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <span class="badge badge--neutral">${isId ? 'Petunjuk' : 'Hint'}: ${escapeHtml(item.hint)}</span>
            ${mistakeBadgeHtml(mistakes, MAX_MISTAKES)}
          </div>
        </div>

        <div class="math-prompt-box">
          <span class="eyebrow">${isId ? 'Susun Huruf Acak Ini' : 'Unscramble Letters'}</span>
          <div class="math-equation" style="margin-top:12px;letter-spacing:0.15em;">${escapeHtml(scrambled)}</div>
        </div>

        <form id="ws-form" style="display:flex;gap:12px;max-width:440px;width:100%;margin-inline:auto;">
          <label for="ws-input" class="sr-only">${isId ? 'Jawaban katamu' : 'Your unscrambled word'}</label>
          <input id="ws-input" type="text" class="input-control input-control--code" placeholder="${isId ? 'KETIK JAWABAN' : 'TYPE ANSWER'}" autocomplete="off" />
          <button type="submit" class="btn btn--primary">${isId ? 'Cek' : 'Check'}</button>
        </form>
        <p id="ws-err" class="field-error" style="min-height:20px;text-align:center;" role="alert"></p>
      </div>
    `;

    bindLevelBar(container, 'word-scramble', (picked) => {
      activeLevel = picked;
      restart();
    });

    const input = container.querySelector('#ws-input');
    const err = container.querySelector('#ws-err');
    input?.focus();
    let wsKeyHandled = false;
    let wsKeyTimer = null;
    input?.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.key === 'Enter' || e.key === 'Escape') return;
      if (e.key === 'Backspace' || e.key === 'Delete') {
        wsKeyHandled = true;
        if (wsKeyTimer) window.clearTimeout(wsKeyTimer);
        wsKeyTimer = window.setTimeout(() => { wsKeyHandled = false; }, 40);
        playTone('keyBackspace', 'word-scramble');
      } else if (e.key && e.key !== 'Unidentified' && e.key.length === 1) {
        wsKeyHandled = true;
        if (wsKeyTimer) window.clearTimeout(wsKeyTimer);
        wsKeyTimer = window.setTimeout(() => { wsKeyHandled = false; }, 40);
        playTone(e.key === ' ' ? 'keySpace' : 'key', 'word-scramble');
      }
    });
    input?.addEventListener('input', (e) => {
      if (wsKeyHandled) {
        wsKeyHandled = false;
        if (wsKeyTimer) {
          window.clearTimeout(wsKeyTimer);
          wsKeyTimer = null;
        }
        return;
      }
      if (e.inputType === 'deleteContentBackward') playTone('keyBackspace', 'word-scramble');
      else playTone('key', 'word-scramble');
    });
    container.querySelector('#ws-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = (input?.value || '').trim().toUpperCase();
      if (!val) return;
      if (val === item.word) {
        correct += 1;
        playTone('success');
        idx += 1;
        if (idx < words.length) scrambled = scramble(words[idx].word);
        render();
      } else {
        mistakes += 1;
        lastMissedWord = item.word;
        playTone('error');
        if (mistakes >= MAX_MISTAKES) {
          render();
          return;
        }
        const rem = MAX_MISTAKES - mistakes;
        const badgeEl = container.querySelector('#drill-mistakes-badge');
        if (badgeEl) {
          badgeEl.textContent = `${isId ? 'Salah' : 'Mistakes'}: ${mistakes}/${MAX_MISTAKES}`;
          badgeEl.className = `badge ${mistakes >= MAX_MISTAKES - 1 ? 'badge--danger' : 'badge--neutral'} tabular-nums`;
        }
        input?.classList.add('is-error');
        if (err) {
          err.textContent = isId
            ? `Belum tepat — sisa ${rem} kesempatan. Cek petunjuknya!`
            : `Not quite — ${rem} chance${rem === 1 ? '' : 's'} left. Check the hint!`;
        }
      }
    });
  };

  restart();
  return () => {};
}

/* 6. SPOT THE DIFFERENCE (PROCEDURAL SHAPE + COLOR ACCESSIBLE + LEVEL 1-10) */
export function mountSpotDifference(container, { game, shellControl = null, onFinish } = {}) {
  const MAX_MISTAKES = 3;
  let activeLevel = getGameLevelState('spot-difference').currentLevel;
  let round = 0;
  let mistakes = 0;
  let current = null;
  let wrongIndices = new Set();
  let lastAdvance = null;
  let shotTimer = null;
  let shotMaxMs = 18000;
  let shotLeftMs = 18000;

  const totalRounds = () => (activeLevel <= 3 ? 4 : activeLevel <= 7 ? 5 : 7);

  const clearTimer = () => {
    if (shotTimer) window.clearInterval(shotTimer);
    shotTimer = null;
  };

  const syncShotClockDom = () => {
    const valEl = container.querySelector('#spot-sc-val');
    const fillEl = container.querySelector('#spot-sc-fill');
    if (valEl) valEl.textContent = `${Math.max(0, shotLeftMs / 1000).toFixed(1)}s`;
    if (fillEl) {
      const pct = Math.max(0, Math.min(100, Math.round((shotLeftMs / Math.max(1, shotMaxMs)) * 100)));
      fillEl.style.width = `${pct}%`;
      fillEl.style.backgroundColor = pct <= 28 ? 'var(--status-danger)' : pct <= 55 ? 'var(--accent-yellow)' : 'var(--accent-teal)';
    }
  };

  const handleBoardTimeout = () => {
    clearTimer();
    const isId = getLanguage() === 'id';
    mistakes += 1;
    playTone('error');
    if (mistakes < MAX_MISTAKES) {
      showToast({
        message: isId ? 'Waktu papan habis! (-1 kesempatan)' : 'Board time expired! (-1 chance)',
        type: 'warning'
      });
      round += 1;
      loadRound();
    }
    render();
  };

  const startShotClock = () => {
    clearTimer();
    shotMaxMs = Math.max(8000, 19000 - activeLevel * 1100);
    shotLeftMs = shotMaxMs;
    shotTimer = window.setInterval(() => {
      shotLeftMs -= 200;
      if (shotLeftMs <= 0) {
        shotLeftMs = 0;
        syncShotClockDom();
        handleBoardTimeout();
        return;
      }
      syncShotClockDom();
    }, 200);
  };

  const loadRound = () => {
    current = generateSpotDifferenceRound(round, activeLevel);
    wrongIndices = new Set();
    if (mistakes < MAX_MISTAKES && round < totalRounds()) {
      startShotClock();
    }
  };

  const restart = () => {
    clearTimer();
    round = 0;
    mistakes = 0;
    lastAdvance = null;
    shellControl?.markFinished?.(false);
    loadRound();
    render();
  };

  const render = () => {
    const isId = getLanguage() === 'id';
    const roundsGoal = totalRounds();

    if (mistakes >= MAX_MISTAKES) {
      clearTimer();
      shellControl?.markFinished?.(true);
      playTone('lose');
      const summary = recordCompletedGame({
        gameId: 'spot-difference',
        gameTitle: game.title,
        category: game.category,
        mode: `Visual Comparison · Lv.${activeLevel}`,
        result: 'loss',
        score: round * 100,
        xpEarned: 15,
        durationSec: 20
      });
      summary.newlyUnlocked.forEach((a) => showToast({ message: `Achievement Unlocked: ${a.title}`, type: 'info' }));
      if (typeof onFinish === 'function') onFinish();
      renderOutcomeCard(container, {
        game,
        won: false,
        badgeText: isId ? 'TERLALU BANYAK SALAH' : 'TOO MANY MISTAKES',
        title: isId ? 'Kesempatan Habis' : 'Out of Chances',
        metricLabel: isId
          ? `Mencapai ${MAX_MISTAKES}/${MAX_MISTAKES} salah pada Papan ${Math.min(roundsGoal, round + 1)} / ${roundsGoal}.`
          : `Reached ${MAX_MISTAKES}/${MAX_MISTAKES} mistakes on Board ${Math.min(roundsGoal, round + 1)} / ${roundsGoal}.`,
        onReplay: restart,
        backHref: '#/games'
      });
      return;
    }

    if (round >= roundsGoal) {
      clearTimer();
      shellControl?.markFinished?.(true);
      playTone('win');
      const spec = getLevelSpec(activeLevel);
      lastAdvance = advanceGameLevelOnWin('spot-difference', activeLevel);
      if (lastAdvance.newlyUnlocked) {
        showToast({ message: t('level.unlockedToast', { level: lastAdvance.unlockedLevel }), type: 'success' });
      }
      const summary = recordCompletedGame({
        gameId: 'spot-difference',
        gameTitle: game.title,
        category: game.category,
        mode: `Visual Comparison · Lv.${activeLevel}`,
        result: 'win',
        score: Math.round((500 - mistakes * 50) * spec.xpMult),
        xpEarned: Math.round(game.xpBase * spec.xpMult),
        durationSec: 25
      });
      summary.newlyUnlocked.forEach((a) => showToast({ message: `Achievement Unlocked: ${a.title}`, type: 'info' }));
      if (typeof onFinish === 'function') onFinish();
      renderOutcomeCard(container, {
        game,
        won: true,
        badgeText: isId ? `PAPAN TUNTAS · Lv.${activeLevel}` : `BOARDS CLEARED · Lv.${activeLevel}`,
        title: isId ? 'Mata Tajam! Semua Perbedaan Ditemukan' : 'Sharp Eye! All Differences Found',
        metricLabel: `${roundsGoal} / ${roundsGoal} ${isId ? 'Papan Selesai' : 'Boards Cleared'} • ${mistakes}/${MAX_MISTAKES} ${isId ? 'salah' : 'mistakes'}`,
        nextLevel: lastAdvance?.nextLevel || null,
        onNextLevel: (lv) => {
          setGameLevel('spot-difference', lv);
          activeLevel = lv;
          restart();
        },
        onReplay: restart,
        backHref: '#/games'
      });
      return;
    }

    const gridCols = `repeat(${current.size}, minmax(0, 1fr))`;
    const iconSize = current.size >= 5 ? 20 : current.size >= 4 ? 24 : 30;

    container.innerHTML = `
      <div class="math-arena">
        ${renderLevelBar('spot-difference', { activeLevel, compact: true })}

        <div class="arena-hud-bar">
          <span class="badge badge--purple tabular-nums">${isId ? 'Papan' : 'Board'} ${round + 1} / ${roundsGoal}</span>
          <span style="font-size:0.84rem;font-weight:700;color:var(--ink-secondary);">
            ${isId ? 'Cari ubin berbeda di papan KANAN (salah = -3d).' : 'Tap the differing tile on the RIGHT board (miss = -3s).'}
          </span>
          ${mistakeBadgeHtml(mistakes, MAX_MISTAKES)}
        </div>

        ${renderShotClockHtml(shotLeftMs / 1000, shotMaxMs / 1000, 'spot-sc')}

        <div class="spot-boards-pair">
          <div class="bento-card spot-board-box">
            <span class="eyebrow" style="font-size:0.68rem;">${isId ? 'KIRI (ACUAN)' : 'LEFT (REF)'}</span>
            <div class="spot-board-grid" style="grid-template-columns:${gridCols};">
              ${current.leftTiles.map((tile) => `
                <div class="spot-tile" aria-hidden="true">
                  ${renderDrillShapeSvg(tile.shape, tile.color, iconSize)}
                </div>
              `).join('')}
            </div>
          </div>
          <div class="bento-card spot-board-box">
            <span class="eyebrow" style="font-size:0.68rem;color:var(--brand-primary);">${isId ? 'KANAN (CARI BEDA)' : 'RIGHT (FIND DIFF)'}</span>
            <div class="spot-board-grid" style="grid-template-columns:${gridCols};">
              ${current.rightTiles.map((tile, i) => {
                const isWrong = wrongIndices.has(i);
                return `
                  <button
                    type="button"
                    class="spot-tile spot-tile--btn ${isWrong ? 'is-wrong' : ''}"
                    data-spot-idx="${i}"
                    ${isWrong ? 'disabled' : ''}
                    aria-label="Right board tile ${i + 1}: ${tile.shape}"
                  >
                    ${renderDrillShapeSvg(tile.shape, tile.color, iconSize)}
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    bindLevelBar(container, 'spot-difference', (picked) => {
      activeLevel = picked;
      restart();
    });

    container.querySelectorAll('[data-spot-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const picked = Number(btn.getAttribute('data-spot-idx'));
        if (picked === current.diffIndex) {
          playTone('success');
          round += 1;
          if (round < roundsGoal) loadRound();
          else clearTimer();
          render();
        } else if (!wrongIndices.has(picked)) {
          wrongIndices.add(picked);
          mistakes += 1;
          shotLeftMs = Math.max(0, shotLeftMs - 3000);
          playTone('error');
          syncShotClockDom();
          if (mistakes >= MAX_MISTAKES) {
            render();
            return;
          }
          if (shotLeftMs <= 0) {
            handleBoardTimeout();
            return;
          }
          const rem = MAX_MISTAKES - mistakes;
          showToast({
            message: isId
              ? `Ubin itu sama (-3d) — sisa ${rem} kesempatan!`
              : `Those tiles match (-3s) — ${rem} chance${rem === 1 ? '' : 's'} left!`,
            type: 'warning'
          });
          render();
        }
      });
    });
  };

  restart();
  return clearTimer;
}
