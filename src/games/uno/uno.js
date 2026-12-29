import { getAvatarSvg, getTrophyIllustrationSvg } from '../../components/game-art.js';
import { openModal } from '../../components/modal.js';
import { showToast } from '../../components/toast.js';
import { ensureGuestProfile, recordCompletedGame } from '../../services/guest.js';
import { getLanguage, t } from '../../services/i18n.js';
import { saveMatchResultRecord } from '../../services/supabase.js';
import { launchConfetti, popCalloutBadge, showGameIntroSplash } from '../../utils/fx.js';
import { escapeHtml, iconSvg } from '../../utils/helpers.js';
import { navigateTo } from '../../utils/router.js';
import { playTone } from '../../utils/sound.js';

const COLORS = ['red', 'blue', 'yellow', 'green'];
const RING_COLORS = { red: '#FB7185', blue: '#60A5FA', green: '#34D399', yellow: '#FACC15' };
const UNO_PACE_MS = { relaxed: 960, standard: 660, snappy: 400 };

const UNO_INTRO_EMBLEM_SVG = `
  <svg width="112" height="68" viewBox="0 0 112 68" fill="none" aria-hidden="true">
    <g transform="rotate(-18 32 42)">
      <rect x="14" y="10" width="32" height="46" rx="6" fill="#EF4444" stroke="#FFFFFF" stroke-width="2.5"/>
      <ellipse cx="30" cy="33" rx="10" ry="15" transform="rotate(-22 30 33)" fill="#FFFFFF"/>
    </g>
    <g transform="rotate(-6 48 36)">
      <rect x="32" y="6" width="32" height="46" rx="6" fill="#2563EB" stroke="#FFFFFF" stroke-width="2.5"/>
      <ellipse cx="48" cy="29" rx="10" ry="15" transform="rotate(-22 48 29)" fill="#FFFFFF"/>
    </g>
    <g transform="rotate(7 64 36)">
      <rect x="48" y="6" width="32" height="46" rx="6" fill="#FACC15" stroke="#FFFFFF" stroke-width="2.5"/>
      <ellipse cx="64" cy="29" rx="10" ry="15" transform="rotate(-22 64 29)" fill="#FFFFFF"/>
    </g>
    <g transform="rotate(19 80 42)">
      <rect x="64" y="10" width="32" height="46" rx="6" fill="#10B981" stroke="#FFFFFF" stroke-width="2.5"/>
      <ellipse cx="80" cy="33" rx="10" ry="15" transform="rotate(-22 80 33)" fill="#FFFFFF"/>
    </g>
  </svg>
`;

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

  let stackRule = true;
  let state = null;
  let botTimeout = null;
  let unoGraceTimeout = null;
  let replyTimeout = null;
  let dealTimeout = null;
  let introCleanup = null;
  let botCatchTimeouts = new Map();
  let bubbleTimeouts = new Map();
  let teamScore = { A: 0, B: 0 };
  let prevFanSigs = {};
  let prevHandSig = '';
  let prevDiscardSig = '';
  let tableMounted = false;

  const clearTimers = () => {
    if (botTimeout) window.clearTimeout(botTimeout);
    if (unoGraceTimeout) window.clearTimeout(unoGraceTimeout);
    if (replyTimeout) window.clearTimeout(replyTimeout);
    if (dealTimeout) window.clearTimeout(dealTimeout);
    if (introCleanup) introCleanup();
    botTimeout = null;
    unoGraceTimeout = null;
    replyTimeout = null;
    dealTimeout = null;
    introCleanup = null;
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
    tableMounted = false;
    prevFanSigs = {};
    prevHandSig = '';
    prevDiscardSig = '';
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
      pendingDraw: 0,
      pendingDrawType: null,
      statusText: t('uno.yourTurnMatch', { color: colorLabel(firstCard.color), value: firstCard.value }),
      winnerSeat: null,
      isDealing: true,
      lastActionPop: null,
      discardAnim: true,
      startedAt: Date.now()
    };

    playTone('shuffle');
    render();

    const feltEl = container.querySelector('.uno-felt');
    if (feltEl) {
      introCleanup = showGameIntroSplash(feltEl, {
        badgeText: teamMode ? '2v2 TEAM ARENA' : '1v3 CLASSIC TABLE',
        title: teamMode ? 'UNO 2v2!' : 'UNO!',
        subtitle: isId ? 'Mengocok & membagikan 7 kartu...' : 'Shuffling deck & dealing 7 cards...',
        emblemHtml: UNO_INTRO_EMBLEM_SVG,
        extraAttr: 'data-uno-intro',
        durationMs: 820
      });
    }

    dealTimeout = window.setTimeout(() => {
      if (state) {
        state.isDealing = false;
        state.discardAnim = false;
        container.querySelectorAll('.is-deal-in').forEach((el) => el.classList.remove('is-deal-in'));
      }
      playTone('cardDeal');
    }, 680);
  };

  const isPlayable = (card) => {
    if (!state) return false;
    if (state.pendingDraw > 0) {
      return stackRule && card.value === state.pendingDrawType;
    }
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

    const durationSec = Math.max(8, Math.round((Date.now() - state.startedAt) / 1000));
    const xpEarned = playerWon ? game.xpBase : 25;

    playTone(playerWon ? 'win' : 'lose');

    const summary = recordCompletedGame({
      gameId: game.id,
      gameTitle: game.title,
      category: game.category,
      mode: teamMode ? '2v2 Team' : '1v3 Classic',
      result: playerWon ? 'win' : 'loss',
      score: playerWon ? 500 : 180,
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
    if (playerWon) launchConfetti(container.querySelector('.uno-result-card'));
  };

  const triggerHumanUnoCatchCheck = () => {
    if (unoGraceTimeout) window.clearTimeout(unoGraceTimeout);
    unoGraceTimeout = window.setTimeout(() => {
      if (!state || state.winnerSeat) return;
      const human = state.seats[0];
      if (human.hand.length === 1 && !human.unoCalled) {
        const isId = getLanguage() === 'id';
        human.hand.push(...drawCards(2));
        human.catchable = false;
        playTone('catch');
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
    }, 2200);
  };

  const handleBotReachingUno = (seatIndex) => {
    const seat = state.seats[seatIndex];
    const isId = getLanguage() === 'id';
    const shoutsImmediately = Math.random() < 0.72;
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
      }, 2100);
      botCatchTimeouts.set(seatIndex, timer);
    }
  };

  const applyPlayedCard = (seatIndex, cardIndex, chosenWildColor = null) => {
    const isId = getLanguage() === 'id';
    const seat = state.seats[seatIndex];
    const [card] = seat.hand.splice(cardIndex, 1);
    state.discard.push(card);
    state.isDealing = false;
    state.discardAnim = true;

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
    let actionPop = null;
    const colorText = colorLabel(nextColor);
    let actionNote = isId
      ? `${seat.name} memainkan ${card.color === 'wild' ? `${colorText} ` : ''}${card.value}.`
      : `${seat.name} played ${card.color === 'wild' ? `${colorText} ` : ''}${card.value}.`;

    if (card.value === 'Rev') {
      state.direction *= -1;
      playTone('skip');
      actionPop = { seatIdx: seatIndex, text: '⇄ REVERSE!', variant: 'teal' };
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
      playTone('skip');
      actionPop = { seatIdx: skippedIdx, text: isId ? '⊘ LEWAT!' : '⊘ SKIPPED!', variant: 'danger' };
      actionNote = isId
        ? `${seat.name} melewati giliran ${skipped.name}!`
        : `${seat.name} skipped ${skipped.name}!`;
      if (!skipped.isHuman) {
        setSeatBubble(skippedIdx, isId ? 'Yah dilewati! 😤' : 'Skipped! 😤');
      }
    } else if (card.value === '+2') {
      const victimIdx = (seatIndex + state.direction + 4) % 4;
      const victim = state.seats[victimIdx];
      playTone('capture');
      if (stackRule) {
        state.pendingDraw += 2;
        state.pendingDrawType = '+2';
        step = 1;
        actionPop = { seatIdx: seatIndex, text: `+${state.pendingDraw} STACK!`, variant: 'danger' };
        actionNote = isId
          ? `${seat.name} menumpuk +2! ${victim.name} harus balas +2 atau ambil ${state.pendingDraw} kartu.`
          : `${seat.name} stacked +2! ${victim.name} must stack +2 or draw ${state.pendingDraw}!`;
      } else {
        victim.hand.push(...drawCards(2));
        victim.unoCalled = false;
        victim.catchable = false;
        step = 2;
        actionPop = { seatIdx: victimIdx, text: '+2 KARTU!', variant: 'danger' };
        actionNote = isId
          ? `${seat.name} memberi +2 kartu ke ${victim.name}!`
          : `${seat.name} hit ${victim.name} with +2!`;
        if (!victim.isHuman) {
          setSeatBubble(victimIdx, isId ? 'Aduh +2! 😱' : 'Ouch +2! 😱');
        }
      }
    } else if (card.value === '+4') {
      const victimIdx = (seatIndex + state.direction + 4) % 4;
      const victim = state.seats[victimIdx];
      playTone('capture');
      if (stackRule) {
        state.pendingDraw += 4;
        state.pendingDrawType = '+4';
        step = 1;
        actionPop = { seatIdx: seatIndex, text: `+${state.pendingDraw} WILD!`, variant: 'danger' };
        actionNote = isId
          ? `${seat.name} melempar Wild +4 (${colorText})! Total +${state.pendingDraw} kartu untuk ${victim.name}!`
          : `${seat.name} dropped Wild +4 (${colorText})! +${state.pendingDraw} incoming on ${victim.name}!`;
      } else {
        victim.hand.push(...drawCards(4));
        victim.unoCalled = false;
        victim.catchable = false;
        step = 2;
        actionPop = { seatIdx: victimIdx, text: '+4 WILD!', variant: 'danger' };
        actionNote = isId
          ? `${seat.name} menjatuhkan Wild +4 (${colorText}) ke ${victim.name}!`
          : `${seat.name} dropped Wild +4 (${colorText}) on ${victim.name}!`;
        if (!victim.isHuman) {
          setSeatBubble(victimIdx, isId ? 'Ampun +4!! 😭' : 'Nooo +4!! 😭');
        }
      }
    } else if (card.color === 'wild') {
      playTone('wild');
      actionPop = { seatIdx: seatIndex, text: colorText.toUpperCase(), variant: 'gold' };
    } else {
      playTone('cardPlay');
    }

    state.statusText = actionNote;
    state.lastActionPop = actionPop;
    advanceTurn(step);
    render();
    if (actionPop) {
      const targetAnchor = actionPop.seatIdx === 0
        ? container.querySelector('.uno-center')
        : container.querySelector(`[data-uno-seat="${actionPop.seatIdx}"]`);
      popCalloutBadge(targetAnchor || container.querySelector('.uno-center'), actionPop.text, actionPop.variant);
      state.lastActionPop = null;
    }
    scheduleBotIfNeeded();
  };

  const WILD_PICK_STYLES = {
    red: 'background:linear-gradient(145deg,#F87171,#DC2626);border:2px solid #991B1B;color:#FFFFFF;font-weight:800;',
    blue: 'background:linear-gradient(145deg,#60A5FA,#2563EB);border:2px solid #1D4ED8;color:#FFFFFF;font-weight:800;',
    yellow: 'background:linear-gradient(145deg,#FDE047,#EAB308);border:2px solid #A16207;color:#0F172A;font-weight:800;',
    green: 'background:linear-gradient(145deg,#4ADE80,#16A34A);border:2px solid #15803D;color:#FFFFFF;font-weight:800;'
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
            <button type="button" class="btn btn--lg" data-pick-wild="${c}" style="${WILD_PICK_STYLES[c]}">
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
    const playable = seat.hand
      .map((card, index) => ({ card, index }))
      .filter((item) => isPlayable(item.card));
    if (!playable.length) return null;

    const nextIdx = (seatIndex + state.direction + 4) % 4;
    const prevIdx = (seatIndex - state.direction + 4) % 4;
    const nextSeat = state.seats[nextIdx];
    const prevSeat = state.seats[prevIdx];
    const nextIsAlly = teamMode && seat.team && nextSeat.team === seat.team;
    const prevIsAlly = teamMode && seat.team && prevSeat.team === seat.team;

    const colorCounts = { red: 0, blue: 0, yellow: 0, green: 0 };
    seat.hand.forEach((c) => {
      if (colorCounts[c.color] !== undefined) colorCounts[c.color] += 1;
    });

    let best = playable[0];
    let bestScore = -999;

    playable.forEach((item) => {
      let sc = Math.random() * 0.25;
      const { card } = item;
      const isAttack = card.value === '+2' || card.value === '+4' || card.value === 'Skip';

      if (card.color === 'wild') {
        sc += seat.hand.length <= 2 ? 16 : -6;
      } else {
        sc += 6 + (colorCounts[card.color] || 0) * 1.4;
      }

      if (isAttack) {
        if (nextIsAlly) {
          sc -= 26;
        } else {
          sc += nextSeat.hand.length <= 2 ? 32 : nextSeat.hand.length <= 4 ? 14 : 9;
        }
      }

      if (card.value === 'Rev') {
        if (!nextIsAlly && nextSeat.hand.length <= 2) sc += 18;
        if (nextIsAlly && prevIsAlly === false && prevSeat.hand.length > nextSeat.hand.length) sc -= 8;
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
        const penalty = state.pendingDraw > 0 ? state.pendingDraw : 1;
        const drawn = drawCards(penalty);
        seat.hand.push(...drawn);
        seat.unoCalled = false;
        seat.catchable = false;
        state.isDealing = false;
        state.discardAnim = false;
        const absorbed = state.pendingDraw > 0;
        state.pendingDraw = 0;
        state.pendingDrawType = null;
        playTone(absorbed ? 'capture' : 'cardDraw');
        state.statusText = absorbed
          ? (isId ? `${seat.name} terkena tumpukan dan mengambil +${penalty} kartu!` : `${seat.name} took the +${penalty} stack!`)
          : (isId ? `${seat.name} mengambil 1 kartu.` : `${seat.name} drew 1 card.`);
        if (absorbed) setSeatBubble(idx, isId ? `Aduh +${penalty}! 😱` : `Oof +${penalty}! 😱`);
        advanceTurn(1);
        render();
        scheduleBotIfNeeded();
      }
    }, baseBotDelay + humanVulnerableDelay);
  };

  const cardInnerHtml = (card) => {
    const corner = cardCornerLabel(card);
    return `
      <span class="uno-card__corner uno-card__corner--tl">${escapeHtml(corner)}</span>
      <span class="uno-card__oval">${cardCenterGraphic(card)}</span>
      <span class="uno-card__corner uno-card__corner--br">${escapeHtml(corner)}</span>
    `;
  };

  const renderSeatFan = (handLen, orientation = 'top', isDealing = false) => {
    const shown = Math.max(1, Math.min(handLen, orientation === 'top' ? 9 : 7));
    const mid = (shown - 1) / 2;
    const cards = Array.from({ length: shown }, (_, i) => {
      const dist = i - mid;
      const rot = orientation === 'top'
        ? (dist * -5.2).toFixed(1)
        : orientation === 'left'
          ? (dist * 6).toFixed(1)
          : (dist * -6).toFixed(1);
      const yShift = Math.round(Math.abs(dist) * 2.2);
      const dealClass = isDealing ? 'is-deal-in' : '';
      return `<i class="uno-fan__card ${dealClass}" style="--frot:${rot}deg;--fy:${yShift}px;--di:${i};"></i>`;
    }).join('');
    return `<div class="uno-fan uno-fan--${orientation}" aria-hidden="true">${cards}</div>`;
  };

  const renderSeatSkeleton = (seat, seatIdx, orientation = 'top') => `
    <div class="uno-opp uno-opp--${orientation}" data-uno-seat="${seatIdx}">
      <div class="uno-opp-bubble-slot" id="uno-opp-bubble-${seatIdx}"></div>
      <div id="uno-opp-turn-${seatIdx}"></div>
      <div id="uno-opp-unobadge-${seatIdx}"></div>

      <div class="uno-opp__id">
        <div class="uno-opp__avatar-wrap">
          ${getAvatarSvg(seat.avatarId, 'avatar--sm')}
          <span class="uno-seat-count tabular-nums" id="uno-opp-count-${seatIdx}" aria-label="${seat.hand.length} cards">${seat.hand.length}</span>
        </div>
        <div class="uno-opp__meta">
          <strong>${escapeHtml(seat.name)}</strong>
          ${seat.team ? `<span class="uno-team uno-team--${seat.team.toLowerCase()}" id="uno-opp-team-${seatIdx}"></span>` : ''}
        </div>
      </div>

      <div class="uno-fan uno-fan--${orientation}" id="uno-opp-fan-${seatIdx}" aria-hidden="true"></div>
      <div id="uno-opp-catch-${seatIdx}"></div>
    </div>
  `;

  const updateSeatPod = (seat, seatIdx, orientation = 'top') => {
    const isId = getLanguage() === 'id';
    const isTurn = state.turnIndex === seatIdx;
    const showUnoBadge = seat.hand.length === 1 && seat.unoCalled;
    const showCatchBtn = seat.hand.length === 1 && seat.catchable && !seat.unoCalled;

    const pod = container.querySelector(`[data-uno-seat="${seatIdx}"]`);
    if (!pod) return;
    pod.classList.toggle('is-turn', isTurn);
    pod.classList.toggle('is-uno', showUnoBadge);

    const bubbleEl = container.querySelector(`#uno-opp-bubble-${seatIdx}`);
    if (bubbleEl) {
      const nextBubble = seat.bubble ? `<span class="uno-bubble" role="status">${escapeHtml(seat.bubble)}</span>` : '';
      if (bubbleEl.innerHTML !== nextBubble) bubbleEl.innerHTML = nextBubble;
    }

    const turnEl = container.querySelector(`#uno-opp-turn-${seatIdx}`);
    if (turnEl) {
      const nextTurn = isTurn ? `<span class="uno-turn-tag">${isId ? 'Giliran' : 'Turn'}</span>` : '';
      if (turnEl.innerHTML !== nextTurn) turnEl.innerHTML = nextTurn;
    }

    const unoBadgeEl = container.querySelector(`#uno-opp-unobadge-${seatIdx}`);
    if (unoBadgeEl) {
      const nextUno = showUnoBadge ? '<span class="uno-uno-badge" aria-label="UNO">UNO!</span>' : '';
      if (unoBadgeEl.innerHTML !== nextUno) unoBadgeEl.innerHTML = nextUno;
    }

    const countEl = container.querySelector(`#uno-opp-count-${seatIdx}`);
    if (countEl && countEl.textContent !== String(seat.hand.length)) {
      countEl.textContent = String(seat.hand.length);
      countEl.setAttribute('aria-label', `${seat.hand.length} cards`);
    }

    const teamEl = container.querySelector(`#uno-opp-team-${seatIdx}`);
    if (teamEl && seat.team) {
      const nextTeam = `${isId ? 'Tim' : 'Team'} ${seat.team}`;
      if (teamEl.textContent !== nextTeam) teamEl.textContent = nextTeam;
    }

    const fanSig = `${seat.hand.length}-${orientation}`;
    const fanEl = container.querySelector(`#uno-opp-fan-${seatIdx}`);
    if (fanEl && prevFanSigs[seatIdx] !== fanSig) {
      prevFanSigs[seatIdx] = fanSig;
      const shown = Math.max(1, Math.min(seat.hand.length, orientation === 'top' ? 9 : 7));
      const midFan = (shown - 1) / 2;
      fanEl.innerHTML = Array.from({ length: shown }, (_, i) => {
        const dist = i - midFan;
        const rot = orientation === 'top'
          ? (dist * -5.2).toFixed(1)
          : orientation === 'left'
            ? (dist * 6).toFixed(1)
            : (dist * -6).toFixed(1);
        const yShift = Math.round(Math.abs(dist) * 2.2);
        const dealClass = state.isDealing ? 'is-deal-in' : '';
        return `<i class="uno-fan__card ${dealClass}" style="--frot:${rot}deg;--fy:${yShift}px;--di:${i};"></i>`;
      }).join('');
    }

    const catchEl = container.querySelector(`#uno-opp-catch-${seatIdx}`);
    if (catchEl) {
      const nextCatch = showCatchBtn
        ? `<button type="button" class="uno-catch-btn" data-catch-uno="${seatIdx}">${isId ? 'Tangkap! +2' : 'Catch! +2'}</button>`
        : '';
      if (catchEl.innerHTML !== nextCatch) catchEl.innerHTML = nextCatch;
    }
  };

  const render = (lastMatchId = null) => {
    const isId = getLanguage() === 'id';
    if (state.winnerSeat) {
      tableMounted = false;
      const playerWon = teamMode ? state.winnerSeat.team === 'A' : state.winnerSeat.isHuman;
      container.innerHTML = `
        <div class="bento-card uno-result-card animate-pop" style="max-width:560px;margin-inline:auto;text-align:center;display:flex;flex-direction:column;align-items:center;gap:18px;">
          ${getTrophyIllustrationSvg()}
          <span class="badge ${playerWon ? 'badge--teal' : 'badge--neutral'}">${teamMode ? `Team A ${teamScore.A} — ${teamScore.B} Team B` : (isId ? 'RONDE SELESAI' : 'ROUND COMPLETE')}</span>
          <h1 class="section-h2">${teamMode ? (playerWon ? (isId ? 'Tim A Menang!' : 'Team A Wins the Round!') : (isId ? 'Tim B Menang!' : 'Team B Takes the Round!')) : `${escapeHtml(state.winnerSeat.name)} ${isId ? 'Menang!' : 'Wins!'}`}</h1>
          <p style="color:var(--ink-secondary);">
            ${escapeHtml(state.winnerSeat.name)} ${isId ? 'berhasil menghabiskan semua kartunya lebih dulu.' : 'emptied their hand first.'}
          </p>
          <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;">
            <button type="button" class="btn btn--primary" id="uno-next-round">${iconSvg('refresh', 16)}<span>${isId ? 'Main Ronde Lagi' : 'Play Next Round'}</span></button>
            ${lastMatchId ? `<button type="button" class="btn btn--secondary" id="uno-view-results">${isId ? 'Ringkasan Tanding' : 'Full Match Summary'}</button>` : ''}
          </div>
        </div>
      `;
      container.querySelector('#uno-next-round')?.addEventListener('click', initRound);
      container.querySelector('#uno-view-results')?.addEventListener('click', () => navigateTo(`/multiplayer/results/${lastMatchId}`));
      return;
    }

    const human = state.seats[0];
    const leftOpp = state.seats[1];
    const topSeat = state.seats[2];
    const rightOpp = state.seats[3];
    const ring = RING_COLORS[state.activeColor] || '#FFFFFF';

    if (!tableMounted || !container.querySelector('#uno-table-root')) {
      prevFanSigs = {};
      prevHandSig = '';
      prevDiscardSig = '';
      const emotes = getEmotes();

      container.innerHTML = `
        <div class="uno-table animate-fade-up" id="uno-table-root">
          <div class="arena-hud-bar uno-top-hud">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <div id="uno-hud-scores" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;"></div>
              <button type="button" class="btn btn--secondary btn--sm ${stackRule ? 'is-active' : ''}" id="uno-stack-toggle" aria-pressed="${stackRule ? 'true' : 'false'}">+2/+4 Stack: ${stackRule ? 'ON' : 'OFF'}</button>
            </div>
            <button type="button" class="btn btn--secondary btn--sm" id="uno-restart-btn">${iconSvg('refresh', 14)}<span>${escapeHtml(t('play.newRound'))}</span></button>
          </div>

          <div class="uno-felt">
            <div class="uno-felt-top">${renderSeatSkeleton(topSeat, 2, 'top')}</div>

            <div class="uno-felt-mid">
              <div class="uno-felt-side uno-felt-side--left">${renderSeatSkeleton(leftOpp, 1, 'left')}</div>

              <div class="uno-center">
                <div class="uno-orbit-halo" id="uno-orbit-halo" style="--ring:${ring};" aria-hidden="true"></div>

                <div class="uno-dir-ring" id="uno-dir-ring" style="--ring:${ring};">
                  <span class="uno-dir-ring__arrow" aria-hidden="true">${iconSvg('refresh', 12)}</span>
                  <span id="uno-dir-text"></span>
                </div>

                <div id="uno-stack-alert-slot" style="position:relative;z-index:2;"></div>

                <div class="uno-piles">
                  <div class="uno-pile">
                    <button type="button" class="uno-card uno-card--back" id="uno-draw-pile" aria-label="Draw card from deck">
                      <span class="uno-card__oval"><b class="uno-card__value is-long" id="uno-draw-val">UNO</b></span>
                    </button>
                    <span class="uno-pile__label tabular-nums" id="uno-draw-label"></span>
                  </div>

                  <div class="uno-pile uno-pile--discard">
                    <div class="uno-discard-stack" id="uno-discard-zone"></div>
                    <span class="uno-pile__label" id="uno-color-label"></span>
                  </div>
                </div>

                <p class="uno-status" id="uno-status" aria-live="polite"></p>
              </div>

              <div class="uno-felt-side uno-felt-side--right">${renderSeatSkeleton(rightOpp, 3, 'right')}</div>
            </div>

            <div class="uno-human">
              <div class="uno-human__bar">
                <div class="uno-human__identity">
                  ${getAvatarSvg(human.avatarId, 'avatar--sm')}
                  <strong class="uno-human__name" id="uno-human-name"></strong>
                  <span class="badge" id="uno-human-turn-badge"></span>
                  <span id="uno-human-uno-slot"></span>
                  <span id="uno-human-bubble-slot"></span>
                </div>

                <button
                  type="button"
                  class="uno-callout-orb"
                  id="uno-callout-btn"
                  title="${isId ? 'Hanya bisa ditekan saat kartu tersisa 1' : 'Enabled only when you have 1 card left'}"
                >
                  <span id="uno-callout-text"></span>
                </button>
              </div>

              <div class="uno-emote-bar" role="group" aria-label="${isId ? 'Reaksi cepat meja' : 'Quick table reactions'}">
                ${emotes.map((em) => `
                  <button type="button" class="uno-emote-btn" data-uno-emote="${escapeHtml(em.text)}">${escapeHtml(em.text)}</button>
                `).join('')}
              </div>

              <div class="uno-hand-scroll" id="uno-hand-scroll"></div>
            </div>
          </div>
        </div>
      `;

      const handScrollEl = container.querySelector('#uno-hand-scroll');
      handScrollEl?.addEventListener('click', (e) => {
        const cardBtn = e.target.closest('[data-play-card]');
        if (!cardBtn || state.turnIndex !== 0) return;
        const idx = Number(cardBtn.getAttribute('data-play-card'));
        const card = state.seats[0].hand[idx];
        if (!card || !isPlayable(card)) return;
        if (card.color === 'wild') {
          openColorPicker(idx);
        } else {
          applyPlayedCard(0, idx);
        }
      });

      container.querySelector('.uno-felt')?.addEventListener('click', (e) => {
        const catchBtn = e.target.closest('[data-catch-uno]');
        if (!catchBtn) return;
        const curId = getLanguage() === 'id';
        const targetIdx = Number(catchBtn.getAttribute('data-catch-uno'));
        const target = state.seats[targetIdx];
        if (!target || target.hand.length !== 1 || !target.catchable || target.unoCalled) return;
        if (botCatchTimeouts.has(targetIdx)) {
          window.clearTimeout(botCatchTimeouts.get(targetIdx));
          botCatchTimeouts.delete(targetIdx);
        }
        target.hand.push(...drawCards(2));
        target.catchable = false;
        target.unoCalled = false;
        playTone('catch');
        setSeatBubble(targetIdx, curId ? 'Ketahuan! +2 😱' : 'Caught! +2 😱', 2400);
        setSeatBubble(0, curId ? 'Tertangkap! ⚡' : 'Gotcha! ⚡', 2000);
        showToast({
          message: curId
            ? `Berhasil menangkap ${target.name} lupa UNO! +2 kartu.`
            : `Caught ${target.name} forgetting UNO! +2 cards.`,
          type: 'success'
        });
        render();
      });

      container.querySelector('#uno-draw-pile')?.addEventListener('click', () => {
        if (state.turnIndex !== 0) return;
        const curId = getLanguage() === 'id';
        const h = state.seats[0];
        if (state.pendingDraw > 0) {
          const penalty = state.pendingDraw;
          h.hand.push(...drawCards(penalty));
          h.unoCalled = false;
          h.catchable = false;
          state.pendingDraw = 0;
          state.pendingDrawType = null;
          state.isDealing = false;
          playTone('capture');
          setSeatBubble(0, curId ? `Kena +${penalty}! 😅` : `Took +${penalty}! 😅`, 2200);
          state.statusText = curId ? `Kamu mengambil ${penalty} kartu penalti.` : `You drew +${penalty} stacked cards.`;
        } else {
          const drawn = drawCards(1);
          h.hand.push(...drawn);
          h.unoCalled = false;
          h.catchable = false;
          state.isDealing = false;
          playTone('cardDraw');
          state.statusText = t('uno.drewCard');
        }
        advanceTurn(1);
        render();
        scheduleBotIfNeeded();
      });

      container.querySelector('#uno-stack-toggle')?.addEventListener('click', () => {
        stackRule = !stackRule;
        playTone('click');
        render();
      });

      container.querySelector('#uno-callout-btn')?.addEventListener('click', () => {
        const h = state.seats[0];
        if (h.hand.length !== 1 || h.unoCalled) return;
        if (unoGraceTimeout) window.clearTimeout(unoGraceTimeout);
        unoGraceTimeout = null;
        h.unoCalled = true;
        h.catchable = false;
        playTone('uno');
        setSeatBubble(0, 'UNO!! 🔥', 2500);
        showToast({ message: t('uno.unoCalled'), type: 'success' });
        render();
      });

      container.querySelectorAll('[data-uno-emote]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const curId = getLanguage() === 'id';
          const text = btn.getAttribute('data-uno-emote') || '🔥';
          playTone('emote');
          setSeatBubble(0, text, 2200);
          render();
          if (Math.random() < 0.55) {
            const botIdx = 1 + Math.floor(Math.random() * 3);
            const replies = curId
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
      tableMounted = true;
    }

    const hudScores = container.querySelector('#uno-hud-scores');
    if (hudScores) {
      const nextScoreHtml = teamMode
        ? `<span class="badge badge--navy tabular-nums">${isId ? 'Tim A' : 'Team A'}: ${teamScore.A}</span><span class="badge badge--pink tabular-nums">${isId ? 'Tim B' : 'Team B'}: ${teamScore.B}</span>`
        : `<span class="badge badge--pink">${escapeHtml(t('uno.classic'))}</span>`;
      if (hudScores.innerHTML !== nextScoreHtml) hudScores.innerHTML = nextScoreHtml;
    }

    const stackBtn = container.querySelector('#uno-stack-toggle');
    if (stackBtn) {
      stackBtn.classList.toggle('is-active', stackRule);
      stackBtn.setAttribute('aria-pressed', stackRule ? 'true' : 'false');
      stackBtn.textContent = `+2/+4 Stack: ${stackRule ? 'ON' : 'OFF'}`;
    }

    updateSeatPod(topSeat, 2, 'top');
    updateSeatPod(leftOpp, 1, 'left');
    updateSeatPod(rightOpp, 3, 'right');

    const haloEl = container.querySelector('#uno-orbit-halo');
    if (haloEl) {
      haloEl.classList.toggle('is-ccw', state.direction === -1);
      haloEl.style.setProperty('--ring', ring);
    }

    const dirRingEl = container.querySelector('#uno-dir-ring');
    if (dirRingEl) {
      dirRingEl.classList.toggle('is-ccw', state.direction === -1);
      dirRingEl.style.setProperty('--ring', ring);
    }
    const dirTextEl = container.querySelector('#uno-dir-text');
    if (dirTextEl) {
      dirTextEl.textContent = state.direction === 1 ? t('uno.clockwise') : t('uno.counterClockwise');
    }

    const stackAlertSlot = container.querySelector('#uno-stack-alert-slot');
    if (stackAlertSlot) {
      const nextAlert = state.pendingDraw > 0
        ? `<span class="badge badge--pink animate-pop" id="uno-stack-alert" style="font-weight:800;">⚡ ${isId ? `Tumpuk ${state.pendingDrawType} / Ambil +${state.pendingDraw}` : `Stack ${state.pendingDrawType} or Draw +${state.pendingDraw}`}</span>`
        : '';
      if (stackAlertSlot.innerHTML !== nextAlert) stackAlertSlot.innerHTML = nextAlert;
    }

    const humanTurn = state.turnIndex === 0;
    const anyHumanPlayable = humanTurn && human.hand.some((c) => isPlayable(c));
    const drawPileEl = container.querySelector('#uno-draw-pile');
    if (drawPileEl) {
      drawPileEl.classList.toggle('is-drawable', humanTurn);
      drawPileEl.classList.toggle('is-draw-hint', humanTurn && !anyHumanPlayable);
      drawPileEl.disabled = !humanTurn;
      drawPileEl.setAttribute('aria-label', state.pendingDraw > 0 ? `Draw ${state.pendingDraw} penalty cards` : 'Draw card from deck');
    }
    const drawValEl = container.querySelector('#uno-draw-val');
    if (drawValEl) drawValEl.textContent = state.pendingDraw > 0 ? `+${state.pendingDraw}` : 'UNO';
    const drawLabelEl = container.querySelector('#uno-draw-label');
    if (drawLabelEl) {
      drawLabelEl.textContent = state.pendingDraw > 0
        ? (isId ? `Ambil +${state.pendingDraw}` : `Draw +${state.pendingDraw}`)
        : t('uno.drawPile', { count: state.deck.length });
    }

    const prevDiscard = state.discard.length > 1 ? state.discard[state.discard.length - 2] : null;
    const topDiscard = state.discard[state.discard.length - 1];
    const discardJustPlayed = state.discardAnim;
    state.discardAnim = false;
    const discardSig = `${state.discard.length}-${topDiscard.color}-${topDiscard.value}-${state.activeColor}-${discardJustPlayed ? 1 : 0}`;
    const discardZone = container.querySelector('#uno-discard-zone');
    if (discardZone && prevDiscardSig !== discardSig) {
      prevDiscardSig = discardSig;
      discardZone.innerHTML = `
        ${prevDiscard ? `<div class="uno-card uno-card--${prevDiscard.color} uno-discard-under" aria-hidden="true">${cardInnerHtml(prevDiscard)}</div>` : ''}
        <div class="uno-card uno-card--${state.activeColor} uno-discard ${discardJustPlayed ? 'is-slam' : ''}" style="--ring:${ring};">${cardInnerHtml(topDiscard)}</div>
      `;
    }

    const colorLabelEl = container.querySelector('#uno-color-label');
    if (colorLabelEl) {
      const nextColorHtml = `<i class="uno-dot" style="background:${ring};--ring:${ring};"></i>${escapeHtml(colorLabel(state.activeColor))}`;
      if (colorLabelEl.innerHTML !== nextColorHtml) colorLabelEl.innerHTML = nextColorHtml;
    }

    const statusEl = container.querySelector('#uno-status');
    if (statusEl && statusEl.textContent !== state.statusText) {
      statusEl.textContent = state.statusText;
    }

    const humanNameEl = container.querySelector('#uno-human-name');
    if (humanNameEl) {
      humanNameEl.textContent = `${human.name}${teamMode ? ` · ${isId ? 'Tim A' : 'Team A'}` : ''}`;
    }
    const turnBadgeEl = container.querySelector('#uno-human-turn-badge');
    if (turnBadgeEl) {
      turnBadgeEl.className = `badge ${humanTurn ? 'badge--yellow' : 'badge--neutral'}`;
      turnBadgeEl.textContent = humanTurn ? t('play.yourTurn') : t('play.waiting');
    }

    const canTapUno = human.hand.length === 1 && !human.unoCalled;
    const humanHasUnoBadge = human.hand.length === 1 && human.unoCalled;
    const humanUnoSlot = container.querySelector('#uno-human-uno-slot');
    if (humanUnoSlot) {
      const nextUnoSlot = humanHasUnoBadge ? '<span class="uno-uno-badge">UNO!</span>' : '';
      if (humanUnoSlot.innerHTML !== nextUnoSlot) humanUnoSlot.innerHTML = nextUnoSlot;
    }
    const humanBubbleSlot = container.querySelector('#uno-human-bubble-slot');
    if (humanBubbleSlot) {
      const nextBubbleSlot = human.bubble ? `<span class="uno-bubble uno-bubble--human" role="status">${escapeHtml(human.bubble)}</span>` : '';
      if (humanBubbleSlot.innerHTML !== nextBubbleSlot) humanBubbleSlot.innerHTML = nextBubbleSlot;
    }

    const calloutBtn = container.querySelector('#uno-callout-btn');
    if (calloutBtn) {
      calloutBtn.className = `uno-callout-orb ${canTapUno ? 'uno-callout-btn--ready' : humanHasUnoBadge ? 'is-called' : ''}`;
      calloutBtn.disabled = !canTapUno;
    }
    const calloutText = container.querySelector('#uno-callout-text');
    if (calloutText) {
      calloutText.textContent = humanHasUnoBadge
        ? t('uno.unoCalled')
        : canTapUno
          ? 'TAP UNO!'
          : `${t('uno.callUno')} (${isId ? 'sisa 1' : '1 left'})`;
    }

    const handSig = human.hand
      .map((card) => `${card.color}:${card.value}:${humanTurn && isPlayable(card) ? 1 : 0}`)
      .join('|');
    const handScrollEl = container.querySelector('#uno-hand-scroll');
    if (handScrollEl && prevHandSig !== handSig) {
      prevHandSig = handSig;
      const savedScroll = handScrollEl.scrollLeft;
      const mid = (human.hand.length - 1) / 2;
      handScrollEl.classList.toggle('is-fanned', human.hand.length >= 6);
      handScrollEl.classList.toggle('is-crowded', human.hand.length >= 9);
      handScrollEl.style.setProperty('--cards', human.hand.length);
      handScrollEl.innerHTML = human.hand.map((card, i) => {
        const playable = humanTurn && isPlayable(card);
        const dist = i - mid;
        const tilt = (dist * Math.min(2.6, 18 / Math.max(4, human.hand.length))).toFixed(1);
        const arc = Math.round(Math.abs(dist) * Math.min(2.2, 12 / Math.max(4, human.hand.length)));
        const dealCls = state.isDealing ? 'is-deal-in' : '';
        return `
          <button
            type="button"
            class="uno-card uno-card--${card.color} uno-hand-card ${playable ? 'is-playable' : 'is-unplayable'} ${dealCls}"
            style="--tilt:${tilt}deg;--arc:${arc}px;--di:${i};"
            data-play-card="${i}"
            ${playable ? '' : 'disabled'}
            aria-label="${card.color} ${card.value}"
          >${cardInnerHtml(card)}</button>
        `;
      }).join('');
      handScrollEl.scrollLeft = savedScroll;
    }
  };

  initRound();

  return () => clearTimers();
}
