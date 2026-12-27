import { getAvatarSvg, getTrophyIllustrationSvg } from '../../components/game-art.js';
import { openModal } from '../../components/modal.js';
import { showToast } from '../../components/toast.js';
import { ensureGuestProfile, recordCompletedGame } from '../../services/guest.js';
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
import { saveMatchResultRecord } from '../../services/supabase.js';
import { escapeHtml, iconSvg } from '../../utils/helpers.js';
import { navigateTo } from '../../utils/router.js';
import { playTone } from '../../utils/sound.js';

const COLORS = ['red', 'blue', 'yellow', 'green'];
const RING_COLORS = { red: '#FB7185', blue: '#60A5FA', green: '#34D399', yellow: '#FACC15' };
const UNO_PACE_MS = { relaxed: 960, standard: 660, snappy: 400 };

function colorLabel(color) {
  return t(`uno.${color}`) || color;
}

function buildDeck() {
  const deck = [];
  COLORS.forEach((color) => {
    deck.push({ color, value: '0' });
    for (let n = 1; n <= 9; n += 1) {
      deck.push({ color, value: String(n) }, { color, value: String(n) });
    }
    ['Skip', 'Rev', '+2'].forEach((action) => {
      deck.push({ color, value: action }, { color, value: action });
    });
  });
  for (let i = 0; i < 4; i += 1) {
    deck.push({ color: 'wild', value: 'Wild' }, { color: 'wild', value: '+4' });
  }
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function cardCornerLabel(card) {
  if (card.value === 'Skip') return '⊘';
  if (card.value === 'Rev') return '⇄';
  if (card.value === 'Wild') return 'W';
  return card.value;
}

function cardCenterGraphic(card) {
  if (card.value === 'Skip') {
    return `
      <svg class="uno-card__svg" viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <circle cx="20" cy="20" r="13.5" stroke="currentColor" stroke-width="4.5"/>
        <line x1="10.5" y1="29.5" x2="29.5" y2="10.5" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/>
      </svg>
    `;
  }
  if (card.value === 'Rev') {
    return `
      <svg class="uno-card__svg" viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <path d="M9 16.5L17.5 8v5.2h10.5c2 0 3.5 1.5 3.5 3.3v1.5" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M17 8.5L9.5 16l7.5 6" fill="currentColor"/>
        <path d="M31 23.5L22.5 32v-5.2H12c-2 0-3.5-1.5-3.5-3.3V22" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M23 31.5L30.5 24l-7.5-6" fill="currentColor"/>
      </svg>
    `;
  }
  if (card.value === '+2') {
    return `
      <svg class="uno-card__svg" viewBox="0 0 42 42" fill="none" aria-hidden="true">
        <rect x="8" y="13" width="15" height="21" rx="3" fill="currentColor" stroke="#FFFFFF" stroke-width="2.2" transform="rotate(-8 15 23)"/>
        <rect x="18" y="7" width="15" height="21" rx="3" fill="currentColor" stroke="#FFFFFF" stroke-width="2.2" transform="rotate(8 25 17)"/>
      </svg>
    `;
  }
  if (card.color === 'wild' && card.value === 'Wild') {
    return `
      <svg class="uno-card__svg uno-card__svg--wild" viewBox="0 0 44 44" fill="none" aria-hidden="true">
        <path d="M22 4A18 18 0 0 0 4 22h18V4z" fill="#EF4444"/>
        <path d="M22 4a18 18 0 0 1 18 18H22V4z" fill="#3B82F6"/>
        <path d="M4 22a18 18 0 0 0 18 18V22H4z" fill="#FACC15"/>
        <path d="M40 22a18 18 0 0 1-18 18V22h18z" fill="#10B981"/>
        <circle cx="22" cy="22" r="18" stroke="#0F172A" stroke-width="2.4"/>
        <circle cx="22" cy="22" r="5" fill="#FFFFFF" stroke="#0F172A" stroke-width="2"/>
      </svg>
    `;
  }
  if (card.color === 'wild' && card.value === '+4') {
    return `
      <svg class="uno-card__svg uno-card__svg--wild" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <rect x="7" y="16" width="13" height="19" rx="2.5" fill="#EF4444" stroke="#FFFFFF" stroke-width="1.8" transform="rotate(-14 13 25)"/>
        <rect x="14" y="12" width="13" height="19" rx="2.5" fill="#2563EB" stroke="#FFFFFF" stroke-width="1.8" transform="rotate(-4 20 21)"/>
        <rect x="21" y="13" width="13" height="19" rx="2.5" fill="#FACC15" stroke="#FFFFFF" stroke-width="1.8" transform="rotate(6 27 22)"/>
        <rect x="27" y="16" width="13" height="19" rx="2.5" fill="#10B981" stroke="#FFFFFF" stroke-width="1.8" transform="rotate(15 33 25)"/>
      </svg>
    `;
  }
  return `<b class="uno-card__value">${escapeHtml(card.value)}</b>`;
}

function getEmotes() {
  const isId = getLanguage() === 'id';
  return isId
    ? [
        { id: 'nice', text: '🔥 Mantap!' },
        { id: 'oops', text: '😱 Waduh!' },
        { id: 'plus4', text: '😈 Siap +4?' },
        { id: 'gg', text: '👏 GG!' },
        { id: 'hurry', text: '⚡ Cepat dong!' }
      ]
    : [
        { id: 'nice', text: '🔥 Nice!' },
        { id: 'oops', text: '😱 Oops!' },
        { id: 'plus4', text: '😈 Ready +4?' },
        { id: 'gg', text: '👏 GG!' },
        { id: 'hurry', text: '⚡ Hurry up!' }
      ];
}

export function mountUnoGame(container, { game, teamMode = true, roomConfig = null, shellControl = null, onFinish } = {}) {
  const profile = ensureGuestProfile();
  const baseBotDelay = UNO_PACE_MS[roomConfig?.aiPace] || UNO_PACE_MS.standard;
  const lobbyBots = (roomConfig?.players || []).filter((p) => p.isBot);

  let activeLevel = getGameLevelState(game.id).currentLevel;
  let state = null;
  let botTimeout = null;
  let unoGraceTimeout = null;
  let replyTimeout = null;
  let botCatchTimeouts = new Map();
  let bubbleTimeouts = new Map();
  let teamScore = { A: 0, B: 0 };

  const clearTimers = () => {
    if (botTimeout) window.clearTimeout(botTimeout);
    if (unoGraceTimeout) window.clearTimeout(unoGraceTimeout);
    if (replyTimeout) window.clearTimeout(replyTimeout);
    botTimeout = null;
    unoGraceTimeout = null;
    replyTimeout = null;
    botCatchTimeouts.forEach((id) => window.clearTimeout(id));
    botCatchTimeouts.clear();
    bubbleTimeouts.forEach((id) => window.clearTimeout(id));
    bubbleTimeouts.clear();
  };

  const setSeatBubble = (seatIdx, message, durationMs = 2300) => {
    if (!state || !state.seats[seatIdx]) return;
    state.seats[seatIdx].bubble = message;
    if (bubbleTimeouts.has(seatIdx)) {
      window.clearTimeout(bubbleTimeouts.get(seatIdx));
    }
    const timer = window.setTimeout(() => {
      if (state?.seats?.[seatIdx]) {
        state.seats[seatIdx].bubble = '';
        render();
      }
    }, durationMs);
    bubbleTimeouts.set(seatIdx, timer);
  };

  const getBotDelay = () => {
    const spec = getLevelSpec(activeLevel);
    return Math.max(300, Math.round(baseBotDelay * spec.aiDelayMult));
  };

  const drawCards = (count) => {
    const drawn = [];
    for (let i = 0; i < count; i += 1) {
      if (state.deck.length === 0) {
        if (state.discard.length <= 1) break;
        const top = state.discard.pop();
        state.deck = state.discard.map((c) => ({ ...c }));
        for (let k = state.deck.length - 1; k > 0; k -= 1) {
          const j = Math.floor(Math.random() * (k + 1));
          [state.deck[k], state.deck[j]] = [state.deck[j], state.deck[k]];
        }
        state.discard = [top];
      }
      const nextCard = state.deck.pop();
      if (nextCard) drawn.push(nextCard);
    }
    return drawn;
  };

  const initRound = () => {
    clearTimers();
    shellControl?.markFinished?.(false);
    const isId = getLanguage() === 'id';
    const deck = buildDeck();
    let b1;
    let b2;
    let b3;
    if (teamMode && lobbyBots.length > 0) {
      const allyFromLobby = lobbyBots.find((b) => b.team === 'A') || lobbyBots[0];
      const others = lobbyBots.filter((b) => b !== allyFromLobby);
      b2 = allyFromLobby || { id: 'bot-2', username: 'Sora-309', avatarId: 'avatar-04' };
      b1 = others[0] || { id: 'bot-1', username: 'Kai-714', avatarId: 'avatar-07' };
      b3 = others[1] || { id: 'bot-3', username: 'Leo-220', avatarId: 'avatar-12' };
    } else {
      b1 = lobbyBots[0] || { id: 'bot-1', username: 'Kai-714', avatarId: 'avatar-07' };
      b2 = lobbyBots[1] || { id: 'bot-2', username: 'Sora-309', avatarId: 'avatar-04' };
      b3 = lobbyBots[2] || { id: 'bot-3', username: 'Leo-220', avatarId: 'avatar-12' };
    }

    const allyTag = isId ? 'Rekan' : 'Ally';
    const seats = [
      { id: profile.id, name: profile.username, avatarId: profile.avatarId, team: teamMode ? 'A' : null, isHuman: true, hand: [], unoCalled: false, catchable: false, bubble: '' },
      { id: b1.id, name: b1.username, avatarId: b1.avatarId, team: teamMode ? 'B' : null, isHuman: false, hand: [], unoCalled: false, catchable: false, bubble: '' },
      { id: b2.id, name: teamMode ? `${b2.username} (${allyTag})` : b2.username, avatarId: b2.avatarId, team: teamMode ? 'A' : null, isHuman: false, hand: [], unoCalled: false, catchable: false, bubble: '' },
      { id: b3.id, name: b3.username, avatarId: b3.avatarId, team: teamMode ? 'B' : null, isHuman: false, hand: [], unoCalled: false, catchable: false, bubble: '' }
    ];

    for (let i = 0; i < 7; i += 1) {
      seats.forEach((s) => s.hand.push(deck.pop()));
    }

    let firstCard = deck.pop();
    while (firstCard.color === 'wild') {
      deck.unshift(firstCard);
      firstCard = deck.pop();
    }

    state = {
      seats,
      deck,
      discard: [firstCard],
      activeColor: firstCard.color,
      turnIndex: 0,
      direction: 1, // 1 = CW, -1 = CCW
      statusText: t('uno.yourTurnMatch', { color: colorLabel(firstCard.color), value: firstCard.value }),
      winnerSeat: null,
      lastAdvance: null,
      startedAt: Date.now()
    };

    render();
  };

  const isPlayable = (card) => {
    if (!state) return false;
    const top = state.discard[state.discard.length - 1];
    return card.color === 'wild' || card.color === state.activeColor || card.value === top.value;
  };

  const advanceTurn = (steps = 1) => {
    state.turnIndex = (state.turnIndex + state.direction * steps + 40) % 4;
  };

  const finishRound = (winningSeat) => {
    clearTimers();
    state.winnerSeat = winningSeat;
    shellControl?.markFinished?.(true);
    const isId = getLanguage() === 'id';
    const playerWon = teamMode ? winningSeat.team === 'A' : winningSeat.isHuman;

    if (teamMode) {
      if (winningSeat.team === 'A') teamScore.A += 1;
      else teamScore.B += 1;
    }

    const spec = getLevelSpec(activeLevel);
    const durationSec = Math.max(8, Math.round((Date.now() - state.startedAt) / 1000));
    const xpEarned = playerWon ? Math.round(game.xpBase * spec.xpMult) : 25;

    playTone(playerWon ? 'win' : 'tap');

    let adv = null;
    if (playerWon) {
      adv = advanceGameLevelOnWin(game.id, activeLevel);
      state.lastAdvance = adv;
      if (adv.newlyUnlocked) {
        showToast({ message: t('level.unlockedToast', { level: adv.unlockedLevel }), type: 'success' });
      }
    }

    const summary = recordCompletedGame({
      gameId: game.id,
      gameTitle: game.title,
      category: game.category,
      mode: teamMode ? `2v2 Team · Lv.${activeLevel}` : `1v3 FFA · Lv.${activeLevel}`,
      result: playerWon ? 'win' : 'loss',
      score: playerWon ? Math.round(500 * spec.xpMult) : 180,
      xpEarned,
      durationSec
    });

    const allyBaseName = state.seats[2].name.replace(/ \((Ally|Rekan)\)$/, '');
    const matchRecord = saveMatchResultRecord({
      gameId: game.id,
      gameTitle: game.title,
      mode: teamMode ? '2v2 Team Mode' : '1v3 Classic',
      outcome: teamMode
        ? (playerWon ? (isId ? 'Menang — Tim A Juara!' : 'Victory — Team A Wins!') : (isId ? 'Tim B Memenangkan Ronde' : 'Team B Takes the Round'))
        : (playerWon ? `${isId ? 'Menang' : 'Victory'} — ${profile.username}!` : `${winningSeat.name} ${isId ? 'Menang!' : 'Wins!'}`),
      scoreLabel: teamMode ? `Team A ${teamScore.A} - ${teamScore.B} Team B` : `${winningSeat.hand.length === 0 ? (isId ? '0 kartu tersisa' : '0 cards left') : ''}`,
      durationSec,
      xpEarned,
      standings: teamMode
        ? [
            { rank: winningSeat.team === 'A' ? 1 : 2, name: `${profile.username} & ${allyBaseName} (Team A)`, score: `${teamScore.A} wins`, isUser: true },
            { rank: winningSeat.team === 'B' ? 1 : 2, name: `${state.seats[1].name} & ${state.seats[3].name} (Team B)`, score: `${teamScore.B} wins`, isUser: false }
          ]
        : state.seats
            .slice()
            .sort((a, b) => a.hand.length - b.hand.length)
            .map((s, idx) => ({ rank: idx + 1, name: s.name, score: `${s.hand.length} ${isId ? 'kartu' : 'cards'}`, isUser: s.isHuman }))
    });

    summary.newlyUnlocked.forEach((ach) => {
      showToast({ message: `Achievement Unlocked: ${ach.title}`, type: 'info' });
    });
    if (typeof onFinish === 'function') onFinish();
    render(matchRecord.matchId);
  };

  const triggerHumanUnoCatchCheck = () => {
    if (unoGraceTimeout) window.clearTimeout(unoGraceTimeout);
    const graceMs = activeLevel <= 3 ? 2800 : activeLevel <= 7 ? 2100 : 1600;
    unoGraceTimeout = window.setTimeout(() => {
      if (!state || state.winnerSeat) return;
      const human = state.seats[0];
      if (human.hand.length === 1 && !human.unoCalled) {
        const isId = getLanguage() === 'id';
        human.hand.push(...drawCards(2));
        human.catchable = false;
        playTone('error');
        const catcher = state.seats[1];
        setSeatBubble(1, isId ? 'Ketahuan! +2 😈' : 'Caught! +2 😈');
        showToast({
          message: isId
            ? `${catcher.name} menangkapmu lupa tap UNO! +2 kartu.`
            : `${catcher.name} caught you forgetting UNO! +2 cards.`,
          type: 'warning'
        });
        render();
      }
    }, graceMs);
  };

  const handleBotReachingUno = (seatIndex) => {
    const seat = state.seats[seatIndex];
    const isId = getLanguage() === 'id';
    const spec = getLevelSpec(activeLevel);
    // At easier levels, bots sometimes forget to shout UNO briefly so the player can catch them!
    const shoutsImmediately = Math.random() < (0.45 + spec.aiSkill * 0.45);
    if (shoutsImmediately) {
      seat.unoCalled = true;
      seat.catchable = false;
      playTone('uno');
      setSeatBubble(seatIndex, 'UNO!! 🔥', 2600);
      showToast({
        message: isId ? `${seat.name} teriak UNO! (Sisa 1 kartu)` : `${seat.name} shouted UNO! (1 card left)`,
        type: 'info'
      });
    } else {
      seat.unoCalled = false;
      seat.catchable = true;
      const catchWindowMs = Math.max(1500, 2600 - activeLevel * 100);
      const timer = window.setTimeout(() => {
        if (!state || state.winnerSeat) return;
        const s = state.seats[seatIndex];
        if (s.hand.length === 1 && s.catchable && !s.unoCalled) {
          s.unoCalled = true;
          s.catchable = false;
          playTone('uno');
          setSeatBubble(seatIndex, 'UNO! 😅', 2200);
          render();
        }
      }, catchWindowMs);
      botCatchTimeouts.set(seatIndex, timer);
    }
  };

  const applyPlayedCard = (seatIndex, cardIndex, chosenWildColor = null) => {
    const isId = getLanguage() === 'id';
    const seat = state.seats[seatIndex];
    const [card] = seat.hand.splice(cardIndex, 1);
    state.discard.push(card);

    const nextColor = card.color === 'wild' ? (chosenWildColor || 'blue') : card.color;
    state.activeColor = nextColor;

    if (seat.hand.length > 1) {
      seat.unoCalled = false;
      seat.catchable = false;
    }

    if (seat.hand.length === 0) {
      finishRound(seat);
      return;
    }

    // Check reaching exactly 1 card (Tap UNO only when sisa 1!)
    if (seat.hand.length === 1) {
      if (seat.isHuman) {
        seat.unoCalled = false;
        seat.catchable = true;
        playTone('success');
        showToast({
          message: isId ? 'Sisa 1 kartu! Tap tombol UNO sekarang!' : '1 card left! Tap the UNO button now!',
          type: 'warning'
        });
        triggerHumanUnoCatchCheck();
      } else {
        handleBotReachingUno(seatIndex);
      }
    }

    let step = 1;
    const colorText = colorLabel(nextColor);
    let actionNote = isId
      ? `${seat.name} memainkan ${card.color === 'wild' ? `${colorText} ` : ''}${card.value}.`
      : `${seat.name} played ${card.color === 'wild' ? `${colorText} ` : ''}${card.value}.`;

    if (card.value === 'Rev') {
      state.direction *= -1;
      actionNote = isId
        ? `${seat.name} membalik arah giliran!`
        : `${seat.name} reversed turn direction!`;
      if (!seat.isHuman && Math.random() < 0.65) {
        setSeatBubble(seatIndex, isId ? 'Balik arah! ⇄' : 'Reverse! ⇄');
      }
    } else if (card.value === 'Skip') {
      const skippedIdx = (seatIndex + state.direction + 4) % 4;
      const skipped = state.seats[skippedIdx];
      step = 2;
      actionNote = isId
        ? `${seat.name} melewati giliran ${skipped.name}!`
        : `${seat.name} skipped ${skipped.name}!`;
      if (!skipped.isHuman) {
        setSeatBubble(skippedIdx, isId ? 'Yah dilewati! 😤' : 'Skipped! 😤');
      }
    } else if (card.value === '+2') {
      const victimIdx = (seatIndex + state.direction + 4) % 4;
      const victim = state.seats[victimIdx];
      victim.hand.push(...drawCards(2));
      victim.unoCalled = false;
      victim.catchable = false;
      step = 2;
      actionNote = isId
        ? `${seat.name} memberi +2 kartu ke ${victim.name}!`
        : `${seat.name} hit ${victim.name} with +2!`;
      if (!victim.isHuman) {
        setSeatBubble(victimIdx, isId ? 'Aduh +2! 😱' : 'Ouch +2! 😱');
      }
    } else if (card.value === '+4') {
      const victimIdx = (seatIndex + state.direction + 4) % 4;
      const victim = state.seats[victimIdx];
      victim.hand.push(...drawCards(4));
      victim.unoCalled = false;
      victim.catchable = false;
      step = 2;
      actionNote = isId
        ? `${seat.name} menjatuhkan Wild +4 (${colorText}) ke ${victim.name}!`
        : `${seat.name} dropped Wild +4 (${colorText}) on ${victim.name}!`;
      if (!victim.isHuman) {
        setSeatBubble(victimIdx, isId ? 'Ampun +4!! 😭' : 'Nooo +4!! 😭');
      }
    }

    state.statusText = actionNote;
    advanceTurn(step);
    playTone('tap');
    render();
    scheduleBotIfNeeded();
  };

  const openColorPicker = (cardIndex) => {
    const isId = getLanguage() === 'id';
    openModal({
      title: t('uno.pickColor'),
      closeOnBackdrop: false,
      bodyHtml: `
        <p style="color:var(--ink-secondary);">${isId ? 'Pilih warna aktif untuk giliran berikutnya:' : 'Pick the color opponents must match next:'}</p>
        <div class="grid-cards-2" style="gap:12px;">
          ${COLORS.map((c) => `
            <button type="button" class="btn btn--lg uno-card--${c}" data-pick-wild="${c}" style="color:${c === 'yellow' ? '#0F172A' : '#FFFFFF'};border:2px solid var(--ink-primary);">
              ${escapeHtml(colorLabel(c))}
            </button>
          `).join('')}
        </div>
      `,
      onMount: (modalRoot, close) => {
        modalRoot.querySelectorAll('[data-pick-wild]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const color = btn.getAttribute('data-pick-wild');
            close();
            applyPlayedCard(0, cardIndex, color);
          });
        });
      }
    });
  };

  const pickBotMove = (seatIndex) => {
    const seat = state.seats[seatIndex];
    const spec = getLevelSpec(activeLevel);
    const playable = seat.hand
      .map((card, index) => ({ card, index }))
      .filter((item) => isPlayable(item.card));
    if (!playable.length) return null;

    // Easy levels (Lv.1-2): relaxed semi-random choice
    if (Math.random() > spec.aiSkill) {
      return playable[Math.floor(Math.random() * playable.length)];
    }

    const nextIdx = (seatIndex + state.direction + 4) % 4;
    const nextSeat = state.seats[nextIdx];
    const nextIsAlly = teamMode && seat.team && nextSeat.team === seat.team;

    let best = playable[0];
    let bestScore = -999;

    playable.forEach((item) => {
      let sc = Math.random() * 0.8;
      const { card } = item;
      const isAttack = card.value === '+2' || card.value === '+4' || card.value === 'Skip';

      if (card.color === 'wild') {
        // Save Wilds unless needed or opponent is close to winning
        sc += seat.hand.length <= 2 ? 12 : -4;
      } else {
        sc += 4;
      }

      if (isAttack) {
        if (nextIsAlly) {
          sc -= 18;
        } else {
          sc += nextSeat.hand.length <= 2 ? 22 : 8;
        }
      }

      if (card.value === 'Rev' && !nextIsAlly && nextSeat.hand.length <= 2) {
        sc += 10;
      }

      if (sc > bestScore) {
        bestScore = sc;
        best = item;
      }
    });

    return best;
  };

  const scheduleBotIfNeeded = () => {
    if (botTimeout) window.clearTimeout(botTimeout);
    botTimeout = null;
    if (!state || state.winnerSeat) return;
    const current = state.seats[state.turnIndex];
    if (current.isHuman) return;

    const humanVulnerableDelay = state.seats[0].hand.length === 1 && !state.seats[0].unoCalled ? 650 : 0;

    botTimeout = window.setTimeout(() => {
      if (!state || state.winnerSeat) return;
      const idx = state.turnIndex;
      const seat = state.seats[idx];
      const picked = pickBotMove(idx);

      if (picked) {
        const chosen = picked.card;
        let wildChoice = null;
        if (chosen.color === 'wild') {
          const counts = { red: 0, blue: 0, yellow: 0, green: 0 };
          seat.hand.forEach((c) => {
            if (counts[c.color] !== undefined) counts[c.color] += 1;
          });
          wildChoice = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
        }
        applyPlayedCard(idx, picked.index, wildChoice);
      } else {
        const isId = getLanguage() === 'id';
        const drawn = drawCards(1);
        seat.hand.push(...drawn);
        seat.unoCalled = false;
        seat.catchable = false;
        state.statusText = isId ? `${seat.name} mengambil 1 kartu.` : `${seat.name} drew 1 card.`;
        advanceTurn(1);
        render();
        scheduleBotIfNeeded();
      }
    }, getBotDelay() + humanVulnerableDelay);
  };

  const cardInnerHtml = (card) => {
    const corner = cardCornerLabel(card);
    return `
      <span class="uno-card__corner uno-card__corner--tl">${escapeHtml(corner)}</span>
      <span class="uno-card__oval">${cardCenterGraphic(card)}</span>
      <span class="uno-card__corner uno-card__corner--br">${escapeHtml(corner)}</span>
    `;
  };

  const renderSeatCard = (seat, seatIdx, isTurn) => {
    const isId = getLanguage() === 'id';
    const fanCount = Math.min(seat.hand.length, 10);
    const fan = Array.from({ length: fanCount }, () => '<i class="uno-fan__card"></i>').join('');
    const showUnoBadge = seat.hand.length === 1 && seat.unoCalled;
    const showCatchBtn = seat.hand.length === 1 && seat.catchable && !seat.unoCalled;

    return `
      <div class="uno-opp ${isTurn ? 'is-turn' : ''} ${showUnoBadge ? 'is-uno' : ''}" data-uno-seat="${seatIdx}">
        ${seat.bubble ? `<span class="uno-bubble" role="status">${escapeHtml(seat.bubble)}</span>` : ''}
        ${isTurn ? `<span class="uno-turn-tag">${isId ? 'Giliran' : 'Turn'}</span>` : ''}
        ${showUnoBadge ? '<span class="uno-uno-badge" aria-label="UNO">UNO!</span>' : ''}
        <div class="uno-opp__id">
          ${getAvatarSvg(seat.avatarId, 'avatar--sm')}
          <div class="uno-opp__meta">
            <strong>${escapeHtml(seat.name)}</strong>
            ${seat.team ? `<span class="uno-team uno-team--${seat.team.toLowerCase()}">${isId ? 'Tim' : 'Team'} ${seat.team}</span>` : ''}
          </div>
        </div>
        <div class="uno-fan" aria-hidden="true">${fan}</div>
        <div style="display:flex;align-items:center;gap:6px;">
          <span class="uno-count tabular-nums">${seat.hand.length} ${isId ? 'kartu' : 'cards'}</span>
          ${showCatchBtn ? `
            <button type="button" class="uno-catch-btn" data-catch-uno="${seatIdx}">
              ${isId ? 'Tangkap! +2' : 'Catch! +2'}
            </button>
          ` : ''}
        </div>
      </div>
    `;
  };

  const render = (lastMatchId = null) => {
    const isId = getLanguage() === 'id';
    if (state.winnerSeat) {
      const playerWon = teamMode ? state.winnerSeat.team === 'A' : state.winnerSeat.isHuman;
      const nextLv = playerWon ? state.lastAdvance?.nextLevel : null;
      container.innerHTML = `
        <div class="bento-card" style="max-width:560px;margin-inline:auto;text-align:center;display:flex;flex-direction:column;align-items:center;gap:18px;">
          ${getTrophyIllustrationSvg()}
          <span class="badge ${playerWon ? 'badge--teal' : 'badge--neutral'}">${teamMode ? `Team A ${teamScore.A} — ${teamScore.B} Team B` : (isId ? 'RONDE SELESAI' : 'ROUND COMPLETE')} · Lv.${activeLevel}</span>
          <h1 class="section-h2">${teamMode ? (playerWon ? (isId ? 'Tim A Menang!' : 'Team A Wins the Round!') : (isId ? 'Tim B Menang!' : 'Team B Takes the Round!')) : `${escapeHtml(state.winnerSeat.name)} ${isId ? 'Menang!' : 'Wins!'}`}</h1>
          <p style="color:var(--ink-secondary);">
            ${escapeHtml(state.winnerSeat.name)} ${isId ? 'berhasil menghabiskan semua kartunya lebih dulu.' : 'emptied their hand first.'}
          </p>
          <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;">
            ${nextLv ? renderNextLevelButton(nextLv, 'uno-next-level') : ''}
            <button type="button" class="btn btn--primary" id="uno-next-round">${iconSvg('refresh', 16)}<span>${isId ? 'Main Ronde Lagi' : 'Play Next Round'}</span></button>
            ${lastMatchId ? `<button type="button" class="btn btn--secondary" id="uno-view-results">${isId ? 'Ringkasan Tanding' : 'Full Match Summary'}</button>` : ''}
          </div>
        </div>
      `;
      container.querySelector('#uno-next-level')?.addEventListener('click', () => {
        if (nextLv) {
          setGameLevel(game.id, nextLv);
          activeLevel = nextLv;
          initRound();
        }
      });
      container.querySelector('#uno-next-round')?.addEventListener('click', initRound);
      container.querySelector('#uno-view-results')?.addEventListener('click', () => navigateTo(`/multiplayer/results/${lastMatchId}`));
      return;
    }

    const human = state.seats[0];
    const leftOpp = state.seats[1];
    const topSeat = state.seats[2];
    const rightOpp = state.seats[3];
    const topDiscard = state.discard[state.discard.length - 1];
    const humanTurn = state.turnIndex === 0;
    // Strictly allow tapping UNO ONLY when remaining card is exactly 1!
    const canTapUno = human.hand.length === 1 && !human.unoCalled;
    const humanHasUnoBadge = human.hand.length === 1 && human.unoCalled;
    const mid = (human.hand.length - 1) / 2;

    const handHtml = human.hand.map((card, i) => {
      const playable = humanTurn && isPlayable(card);
      const tilt = human.hand.length <= 12 ? ((i - mid) * 1.4).toFixed(1) : '0';
      return `
        <button
          type="button"
          class="uno-card uno-card--${card.color} uno-hand-card ${playable ? 'is-playable' : 'is-unplayable'}"
          style="--tilt:${tilt}deg;"
          data-play-card="${i}"
          ${playable ? '' : 'disabled'}
          aria-label="${card.color} ${card.value}"
        >${cardInnerHtml(card)}</button>
      `;
    }).join('');

    const ring = RING_COLORS[state.activeColor] || '#FFFFFF';
    const emotes = getEmotes();

    container.innerHTML = `
      <div class="uno-table">
        <div class="arena-hud-bar">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            ${teamMode
              ? `<span class="badge badge--navy tabular-nums">${isId ? 'Tim A' : 'Team A'}: ${teamScore.A}</span><span class="badge badge--pink tabular-nums">${isId ? 'Tim B' : 'Team B'}: ${teamScore.B}</span>`
              : `<span class="badge badge--pink">${escapeHtml(t('uno.classic'))}</span>`}
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;flex:1;justify-content:flex-end;">
            <div style="max-width:340px;width:100%;">
              ${renderLevelBar(game.id, { activeLevel, compact: true })}
            </div>
            <button type="button" class="btn btn--secondary btn--sm" id="uno-restart-btn">${iconSvg('refresh', 14)}<span>${escapeHtml(t('play.newRound'))}</span></button>
          </div>
        </div>

        <div class="uno-felt">
          <div class="uno-felt-top">${renderSeatCard(topSeat, 2, state.turnIndex === 2)}</div>

          <div class="uno-felt-mid">
            <div class="uno-felt-side">${renderSeatCard(leftOpp, 1, state.turnIndex === 1)}</div>

            <div class="uno-center">
              <div class="uno-dir-ring ${state.direction === -1 ? 'is-ccw' : ''}" style="--ring:${ring};">
                <span class="uno-dir-ring__arrow" aria-hidden="true">${iconSvg('refresh', 13)}</span>
                <span>${state.direction === 1 ? escapeHtml(t('uno.clockwise')) : escapeHtml(t('uno.counterClockwise'))}</span>
              </div>

              <div class="uno-piles">
                <div class="uno-pile">
                  <button type="button" class="uno-card uno-card--back ${humanTurn ? 'is-drawable' : ''}" id="uno-draw-pile" ${humanTurn ? '' : 'disabled'} aria-label="Draw card from deck">
                    <span class="uno-card__oval"><b class="uno-card__value is-long">UNO</b></span>
                  </button>
                  <span class="uno-pile__label tabular-nums">${escapeHtml(t('uno.drawPile', { count: state.deck.length }))}</span>
                </div>
                <div class="uno-pile">
                  <div class="uno-card uno-card--${state.activeColor} uno-discard" style="--ring:${ring};">${cardInnerHtml(topDiscard)}</div>
                  <span class="uno-pile__label"><i class="uno-dot" style="background:${ring};--ring:${ring};"></i>${escapeHtml(colorLabel(state.activeColor))}</span>
                </div>
              </div>
              <p class="uno-status" aria-live="polite">${escapeHtml(state.statusText)}</p>
            </div>

            <div class="uno-felt-side">${renderSeatCard(rightOpp, 3, state.turnIndex === 3)}</div>
          </div>

          <div class="uno-human">
            <div class="uno-human__bar">
              <div style="display:flex;align-items:center;gap:10px;min-width:0;flex-wrap:wrap;">
                ${getAvatarSvg(human.avatarId, 'avatar--sm')}
                <strong class="uno-human__name">${escapeHtml(human.name)}${teamMode ? ` · ${isId ? 'Tim A' : 'Team A'}` : ''}</strong>
                <span class="badge ${humanTurn ? 'badge--yellow' : 'badge--neutral'}">${humanTurn ? escapeHtml(t('play.yourTurn')) : escapeHtml(t('play.waiting'))}</span>
                ${humanHasUnoBadge ? '<span class="uno-uno-badge">UNO!</span>' : ''}
                ${human.bubble ? `<span class="uno-bubble uno-bubble--human" role="status">${escapeHtml(human.bubble)}</span>` : ''}
              </div>

              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <div class="uno-emote-bar" role="group" aria-label="${isId ? 'Reaksi cepat meja' : 'Quick table reactions'}">
                  ${emotes.map((em) => `
                    <button type="button" class="uno-emote-btn" data-uno-emote="${escapeHtml(em.text)}">${escapeHtml(em.text)}</button>
                  `).join('')}
                </div>
                <button
                  type="button"
                  class="btn btn--sm ${canTapUno ? 'uno-callout-btn--ready' : humanHasUnoBadge ? 'btn--primary' : 'btn--secondary'}"
                  id="uno-callout-btn"
                  ${canTapUno ? '' : 'disabled'}
                  title="${isId ? 'Hanya bisa ditekan saat kartu tersisa 1' : 'Enabled only when you have 1 card left'}"
                >
                  <span>${humanHasUnoBadge ? escapeHtml(t('uno.unoCalled')) : canTapUno ? (isId ? 'TAP UNO!' : 'TAP UNO!') : `${escapeHtml(t('uno.callUno'))} (${isId ? 'sisa 1' : '1 left'})`}</span>
                </button>
              </div>
            </div>

            <div class="uno-hand-scroll ${human.hand.length > 9 ? 'is-crowded' : ''}">
              ${handHtml}
            </div>
          </div>
        </div>
      </div>
    `;

    bindLevelBar(container, game.id, (pickedLevel) => {
      activeLevel = pickedLevel;
      initRound();
    });

    container.querySelectorAll('[data-play-card]').forEach((cardBtn) => {
      cardBtn.addEventListener('click', () => {
        if (state.turnIndex !== 0) return;
        const idx = Number(cardBtn.getAttribute('data-play-card'));
        const card = human.hand[idx];
        if (!card || !isPlayable(card)) return;

        if (card.color === 'wild') {
          openColorPicker(idx);
        } else {
          applyPlayedCard(0, idx);
        }
      });
    });

    container.querySelector('#uno-draw-pile')?.addEventListener('click', () => {
      if (state.turnIndex !== 0) return;
      const drawn = drawCards(1);
      human.hand.push(...drawn);
      human.unoCalled = false;
      human.catchable = false;
      playTone('tap');
      state.statusText = t('uno.drewCard');
      advanceTurn(1);
      render();
      scheduleBotIfNeeded();
    });

    container.querySelector('#uno-callout-btn')?.addEventListener('click', () => {
      if (human.hand.length !== 1 || human.unoCalled) return;
      if (unoGraceTimeout) window.clearTimeout(unoGraceTimeout);
      unoGraceTimeout = null;
      human.unoCalled = true;
      human.catchable = false;
      playTone('uno');
      setSeatBubble(0, 'UNO!! 🔥', 2500);
      showToast({ message: t('uno.unoCalled'), type: 'success' });
      render();
    });

    container.querySelectorAll('[data-catch-uno]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetIdx = Number(btn.getAttribute('data-catch-uno'));
        const target = state.seats[targetIdx];
        if (!target || target.hand.length !== 1 || !target.catchable || target.unoCalled) return;
        if (botCatchTimeouts.has(targetIdx)) {
          window.clearTimeout(botCatchTimeouts.get(targetIdx));
          botCatchTimeouts.delete(targetIdx);
        }
        target.hand.push(...drawCards(2));
        target.catchable = false;
        target.unoCalled = false;
        playTone('uno');
        setSeatBubble(targetIdx, isId ? 'Ketahuan! +2 😱' : 'Caught! +2 😱', 2400);
        setSeatBubble(0, isId ? 'Tertangkap! ⚡' : 'Gotcha! ⚡', 2000);
        showToast({
          message: isId
            ? `Berhasil menangkap ${target.name} lupa UNO! +2 kartu.`
            : `Caught ${target.name} forgetting UNO! +2 cards.`,
          type: 'success'
        });
        render();
      });
    });

    container.querySelectorAll('[data-uno-emote]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const text = btn.getAttribute('data-uno-emote') || '🔥';
        playTone('emote');
        setSeatBubble(0, text, 2200);
        render();
        // Playful rival reaction ~55% of the time
        if (Math.random() < 0.55) {
          const botIdx = 1 + Math.floor(Math.random() * 3);
          const replies = isId
            ? ['😄 Santai!', '🔥 Ayo gas!', '😎 Siap!', '👀 Hati-hati!']
            : ['😄 Bring it!', '🔥 Let’s go!', '😎 Ready!', '👀 Watch out!'];
          if (replyTimeout) window.clearTimeout(replyTimeout);
          replyTimeout = window.setTimeout(() => {
            if (!state || state.winnerSeat) return;
            setSeatBubble(botIdx, replies[Math.floor(Math.random() * replies.length)], 2000);
            render();
          }, 550);
        }
      });
    });

    container.querySelector('#uno-restart-btn')?.addEventListener('click', initRound);
  };

  initRound();

  return () => clearTimers();
}
