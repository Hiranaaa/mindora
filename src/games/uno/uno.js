import { getAvatarSvg, getTrophyIllustrationSvg } from '../../components/game-art.js';
import { openModal } from '../../components/modal.js';
import { showToast } from '../../components/toast.js';
import { ensureGuestProfile, recordCompletedGame } from '../../services/guest.js';
import { saveMatchResultRecord } from '../../services/supabase.js';
import { escapeHtml, iconSvg } from '../../utils/helpers.js';
import { navigateTo } from '../../utils/router.js';
import { playTone } from '../../utils/sound.js';

const COLORS = ['red', 'blue', 'yellow', 'green'];
const COLOR_LABELS = { red: 'Red', blue: 'Blue', yellow: 'Yellow', green: 'Green' };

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

function cardShortLabel(value) {
  if (value === 'Skip') return 'SKP';
  if (value === 'Rev') return 'REV';
  if (value === 'Wild') return 'WLD';
  return value;
}

const UNO_PACE_MS = { relaxed: 960, standard: 650, snappy: 380 };

export function mountUnoGame(container, { game, teamMode = true, roomConfig = null, shellControl = null, onFinish } = {}) {
  const profile = ensureGuestProfile();
  const botDelay = UNO_PACE_MS[roomConfig?.aiPace] || UNO_PACE_MS.standard;
  const lobbyBots = (roomConfig?.players || []).filter((p) => p.isBot);
  let state = null;
  let botTimeout = null;
  let teamScore = { A: 0, B: 0 };

  const clearTimers = () => {
    if (botTimeout) window.clearTimeout(botTimeout);
    botTimeout = null;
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
    const seats = [
      { id: profile.id, name: profile.username, avatarId: profile.avatarId, team: teamMode ? 'A' : null, isHuman: true, hand: [], unoCalled: false },
      { id: b1.id, name: b1.username, avatarId: b1.avatarId, team: teamMode ? 'B' : null, isHuman: false, hand: [], unoCalled: false },
      { id: b2.id, name: teamMode ? `${b2.username} (Ally)` : b2.username, avatarId: b2.avatarId, team: teamMode ? 'A' : null, isHuman: false, hand: [], unoCalled: false },
      { id: b3.id, name: b3.username, avatarId: b3.avatarId, team: teamMode ? 'B' : null, isHuman: false, hand: [], unoCalled: false }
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
      statusText: `Your turn! Match ${COLOR_LABELS[firstCard.color]} or ${firstCard.value}.`,
      winnerSeat: null,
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
    const playerWon = teamMode
      ? winningSeat.team === 'A'
      : winningSeat.isHuman;

    if (teamMode) {
      if (winningSeat.team === 'A') teamScore.A += 1;
      else teamScore.B += 1;
    }

    const durationSec = Math.max(8, Math.round((Date.now() - state.startedAt) / 1000));
    const xpEarned = playerWon ? game.xpBase : 25;

    playTone(playerWon ? 'win' : 'tap');

    const summary = recordCompletedGame({
      gameId: game.id,
      gameTitle: game.title,
      category: game.category,
      mode: teamMode ? '2v2 Team' : '1v3 FFA',
      result: playerWon ? 'win' : 'loss',
      score: playerWon ? 500 : 180,
      xpEarned,
      durationSec
    });

    const allyBaseName = state.seats[2].name.replace(/ \(Ally\)$/, '');
    const matchRecord = saveMatchResultRecord({
      gameId: game.id,
      gameTitle: game.title,
      mode: teamMode ? '2v2 Team Mode' : '1v3 Classic',
      outcome: teamMode
        ? (playerWon ? 'Victory — Team A Wins!' : 'Team B Takes the Round')
        : (playerWon ? `Victory — ${profile.username} Wins!` : `${winningSeat.name} Wins!`),
      scoreLabel: teamMode ? `Team A ${teamScore.A} - ${teamScore.B} Team B` : `${winningSeat.hand.length === 0 ? '0 cards left' : ''}`,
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
            .map((s, idx) => ({ rank: idx + 1, name: s.name, score: `${s.hand.length} cards`, isUser: s.isHuman }))
    });

    summary.newlyUnlocked.forEach((ach) => {
      showToast({ message: `Achievement Unlocked: ${ach.title}`, type: 'info' });
    });
    if (typeof onFinish === 'function') onFinish();
    render(matchRecord.matchId);
  };

  const applyPlayedCard = (seatIndex, cardIndex, chosenWildColor = null) => {
    const seat = state.seats[seatIndex];
    const [card] = seat.hand.splice(cardIndex, 1);
    state.discard.push(card);

    let nextColor = card.color === 'wild' ? (chosenWildColor || 'blue') : card.color;
    state.activeColor = nextColor;

    // UNO penalty check for human
    if (seat.isHuman && seat.hand.length === 1 && !seat.unoCalled) {
      const penalty = drawCards(2);
      seat.hand.push(...penalty);
      showToast({ message: 'Forgot to press UNO! +2 penalty cards.', type: 'warning' });
    } else if (seat.hand.length > 1) {
      seat.unoCalled = false;
    }

    if (seat.hand.length === 0) {
      finishRound(seat);
      return;
    }

    let step = 1;
    let actionNote = `${seat.name} played ${card.color === 'wild' ? COLOR_LABELS[nextColor] + ' ' : ''}${card.value}.`;

    if (card.value === 'Rev') {
      state.direction *= -1;
      actionNote = `${seat.name} reversed turn direction!`;
    } else if (card.value === 'Skip') {
      const skipped = state.seats[(seatIndex + state.direction + 4) % 4];
      step = 2;
      actionNote = `${seat.name} skipped ${skipped.name}!`;
    } else if (card.value === '+2') {
      const victim = state.seats[(seatIndex + state.direction + 4) % 4];
      victim.hand.push(...drawCards(2));
      victim.unoCalled = false;
      step = 2;
      actionNote = `${seat.name} hit ${victim.name} with +2!`;
    } else if (card.value === '+4') {
      const victim = state.seats[(seatIndex + state.direction + 4) % 4];
      victim.hand.push(...drawCards(4));
      victim.unoCalled = false;
      step = 2;
      actionNote = `${seat.name} dropped Wild +4 (${COLOR_LABELS[nextColor]}) on ${victim.name}!`;
    }

    state.statusText = actionNote;
    advanceTurn(step);
    playTone('tap');
    render();
    scheduleBotIfNeeded();
  };

  const openColorPicker = (cardIndex) => {
    openModal({
      title: 'Choose Active Color',
      closeOnBackdrop: false,
      bodyHtml: `
        <p style="color:var(--ink-secondary);">Pick the color opponents must match next:</p>
        <div class="grid-cards-2" style="gap:12px;">
          ${COLORS.map((c) => `
            <button type="button" class="btn btn--lg uno-card--${c}" data-pick-wild="${c}" style="color:${c === 'yellow' ? 'var(--ink-primary)' : '#FFFDF9'};border:2px solid var(--ink-primary);">
              ${COLOR_LABELS[c]}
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

  const scheduleBotIfNeeded = () => {
    clearTimers();
    if (!state || state.winnerSeat) return;
    const current = state.seats[state.turnIndex];
    if (current.isHuman) return;

    botTimeout = window.setTimeout(() => {
      if (!state || state.winnerSeat) return;
      const idx = state.turnIndex;
      const seat = state.seats[idx];
      const playableIdx = seat.hand.findIndex((c) => isPlayable(c));

      if (playableIdx !== -1) {
        const chosen = seat.hand[playableIdx];
        let wildChoice = null;
        if (chosen.color === 'wild') {
          const counts = { red: 0, blue: 0, yellow: 0, green: 0 };
          seat.hand.forEach((c) => {
            if (counts[c.color] !== undefined) counts[c.color] += 1;
          });
          wildChoice = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
        }
        applyPlayedCard(idx, playableIdx, wildChoice);
      } else {
        const drawn = drawCards(1);
        seat.hand.push(...drawn);
        seat.unoCalled = false;
        state.statusText = `${seat.name} drew 1 card.`;
        advanceTurn(1);
        render();
        scheduleBotIfNeeded();
      }
    }, botDelay);
  };

  const RING_COLORS = { red: '#FF8A95', blue: '#7FA2FF', green: '#4FD1C5', yellow: '#F4C85C' };

  const cardLabel = (card) => (card.color === 'wild' && card.value === 'Wild' ? 'W' : cardShortLabel(card.value));

  const cardInnerHtml = (card) => {
    const label = cardLabel(card);
    let center;
    if (card.color === 'wild') {
      center = `<span class="uno-card__quad"><i style="background:#C93B48"></i><i style="background:#F4C85C"></i><i style="background:#249FA0"></i><i style="background:#253C78"></i></span>${card.value === '+4' ? '<b class="uno-card__plus">+4</b>' : ''}`;
    } else {
      center = `<b class="uno-card__value ${label.length > 2 ? 'is-long' : ''}">${escapeHtml(label)}</b>`;
    }
    return `<span class="uno-card__corner uno-card__corner--tl">${escapeHtml(label)}</span><span class="uno-card__oval">${center}</span><span class="uno-card__corner uno-card__corner--br">${escapeHtml(label)}</span>`;
  };

  const renderSeatCard = (seat, isTurn) => {
    const fan = Array.from({ length: Math.min(seat.hand.length, 10) }, () => '<i class="uno-fan__card"></i>').join('');
    return `
      <div class="uno-opp ${isTurn ? 'is-turn' : ''}">
        ${isTurn ? '<span class="uno-turn-tag">Turn</span>' : ''}
        <div class="uno-opp__id">
          ${getAvatarSvg(seat.avatarId, 'avatar--sm')}
          <div class="uno-opp__meta">
            <strong>${escapeHtml(seat.name)}</strong>
            ${seat.team ? `<span class="uno-team uno-team--${seat.team.toLowerCase()}">Team ${seat.team}</span>` : ''}
          </div>
        </div>
        <div class="uno-fan" aria-hidden="true">${fan}</div>
        <span class="uno-count tabular-nums">${seat.hand.length} cards</span>
      </div>
    `;
  };

  const render = (lastMatchId = null) => {
    if (state.winnerSeat) {
      const playerWon = teamMode ? state.winnerSeat.team === 'A' : state.winnerSeat.isHuman;
      container.innerHTML = `
        <div class="bento-card" style="max-width:560px;margin-inline:auto;text-align:center;display:flex;flex-direction:column;align-items:center;gap:18px;">
          ${getTrophyIllustrationSvg()}
          <span class="badge ${playerWon ? 'badge--teal' : 'badge--neutral'}">${teamMode ? `Team A ${teamScore.A} — ${teamScore.B} Team B` : 'ROUND COMPLETE'}</span>
          <h1 class="section-h2">${teamMode ? (playerWon ? 'Team A Wins the Round!' : 'Team B Takes the Round!') : `${escapeHtml(state.winnerSeat.name)} Wins!`}</h1>
          <p style="color:var(--ink-secondary);">
            ${escapeHtml(state.winnerSeat.name)} emptied their hand first.
          </p>
          <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;">
            <button type="button" class="btn btn--primary" id="uno-next-round">${iconSvg('refresh', 16)}<span>Play Next Round</span></button>
            ${lastMatchId ? `<button type="button" class="btn btn--secondary" id="uno-view-results">Full Match Summary</button>` : ''}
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
    const topDiscard = state.discard[state.discard.length - 1];
    const humanTurn = state.turnIndex === 0;
    const canCallUno = human.hand.length <= 2 && !human.unoCalled;

    const handHtml = human.hand.map((card, i) => {
      const playable = humanTurn && isPlayable(card);
      return `
        <button
          type="button"
          class="uno-card uno-card--${card.color} uno-hand-card ${playable ? 'is-playable' : 'is-unplayable'}"
          data-play-card="${i}"
          ${playable ? '' : 'disabled'}
          aria-label="${card.color} ${card.value}"
        >${cardInnerHtml(card)}</button>
      `;
    }).join('');

    const ring = RING_COLORS[state.activeColor] || '#FFFFFF';

    container.innerHTML = `
      <div class="uno-table">
        <div class="arena-hud-bar">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            ${teamMode
              ? `<span class="badge badge--navy tabular-nums">Team A: ${teamScore.A}</span><span class="badge badge--pink tabular-nums">Team B: ${teamScore.B}</span>`
              : `<span class="badge badge--pink">1v3 Classic UNO</span>`}
            <span class="badge badge--neutral">${iconSvg('refresh', 12)} ${state.direction === 1 ? 'Clockwise' : 'Counter-clockwise'}</span>
          </div>
          <button type="button" class="btn btn--secondary btn--sm" id="uno-restart-btn">${iconSvg('refresh', 14)}<span>New Round</span></button>
        </div>

        <div class="uno-felt">
          <div class="uno-felt-top">${renderSeatCard(topSeat, state.turnIndex === 2)}</div>

          <div class="uno-felt-mid">
            <div class="uno-felt-side">${renderSeatCard(leftOpp, state.turnIndex === 1)}</div>

            <div class="uno-center">
              <div class="uno-piles">
                <div class="uno-pile">
                  <button type="button" class="uno-card uno-card--back ${humanTurn ? 'is-drawable' : ''}" id="uno-draw-pile" ${humanTurn ? '' : 'disabled'} aria-label="Draw card from deck">
                    <span class="uno-card__oval"><b class="uno-card__value is-long">UNO</b></span>
                  </button>
                  <span class="uno-pile__label tabular-nums">Draw · ${state.deck.length}</span>
                </div>
                <div class="uno-pile">
                  <div class="uno-card uno-card--${state.activeColor} uno-discard" style="--ring:${ring};">${cardInnerHtml(topDiscard)}</div>
                  <span class="uno-pile__label"><i class="uno-dot" style="background:${ring};"></i>${COLOR_LABELS[state.activeColor]}</span>
                </div>
              </div>
              <p class="uno-status" aria-live="polite">${escapeHtml(state.statusText)}</p>
            </div>

            <div class="uno-felt-side">${renderSeatCard(rightOpp, state.turnIndex === 3)}</div>
          </div>

          <div class="uno-human">
            <div class="uno-human__bar">
              <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                ${getAvatarSvg(human.avatarId, 'avatar--sm')}
                <strong class="uno-human__name">${escapeHtml(human.name)}${teamMode ? ' · Team A' : ''}</strong>
                <span class="badge ${humanTurn ? 'badge--yellow' : 'badge--neutral'}">${humanTurn ? 'Your Turn' : 'Waiting'}</span>
              </div>
              <button
                type="button"
                class="btn btn--sm ${canCallUno ? 'btn--highlight' : human.unoCalled ? 'btn--primary' : 'btn--secondary'}"
                id="uno-callout-btn"
              >
                <span>${human.unoCalled ? 'UNO called!' : 'UNO!'}</span>
              </button>
            </div>

            <div class="uno-hand-scroll ${human.hand.length > 9 ? 'is-crowded' : ''}">
              ${handHtml}
            </div>
          </div>
        </div>
      </div>
    `;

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
      playTone('tap');
      state.statusText = 'You drew 1 card.';
      advanceTurn(1);
      render();
      scheduleBotIfNeeded();
    });

    container.querySelector('#uno-callout-btn')?.addEventListener('click', () => {
      if (human.hand.length <= 2) {
        human.unoCalled = true;
        playTone('success');
        showToast({ message: 'UNO called!', type: 'success' });
        render();
      } else {
        showToast({ message: 'Press UNO when holding 2 or fewer cards.', type: 'info' });
      }
    });

    container.querySelector('#uno-restart-btn')?.addEventListener('click', initRound);
  };

  initRound();

  return () => clearTimers();
}
