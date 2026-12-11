import { getAvatarSvg, getGameArtSvg, getTrophyIllustrationSvg } from '../components/game-art.js';
import { openConfirmModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { ensureGuestProfile, getLevelProgress } from '../services/guest.js';
import {
  addSimulatedPeerToRoom,
  createPrivateRoom,
  getMatchResultById,
  getRealtimeStatusLabel,
  getRoomByCode,
  joinRoomByCode,
  leaveRoomByCode,
  listPublicRooms,
  saveMatchResultRecord,
  toggleGuestReadyInRoom
} from '../services/supabase.js';
import { GAMES_CATALOG, getGameById } from '../utils/constants.js';
import { copyToClipboard, escapeHtml, formatNumber, formatTime, iconSvg } from '../utils/helpers.js';
import { navigateTo } from '../utils/router.js';

const MULTI_GAMES = GAMES_CATALOG.filter((g) => g.modes.includes('Multiplayer'));

export function renderMultiplayerHubPage() {
  const publicRooms = listPublicRooms();
  const statusLabel = getRealtimeStatusLabel();

  const gameOptionsHtml = MULTI_GAMES.filter((g) =>
    ['quiz-battle', 'uno-2v2', 'chess', 'ludo', 'memory-battle', 'typing-race'].includes(g.id)
  )
    .map((g) => `<option value="${escapeHtml(g.id)}">${escapeHtml(g.title)}</option>`)
    .join('');

  const publicRowsHtml = publicRooms
    .map((room) => `
      <div class="room-row">
        <div style="display:flex;align-items:center;gap:14px;min-width:0;">
          <span class="badge badge--teal badge--tech tabular-nums">${escapeHtml(room.code)}</span>
          <div>
            <strong style="font-family:var(--font-display);">${escapeHtml(room.gameTitle)}</strong>
            <p style="font-size:0.8125rem;color:var(--ink-secondary);">
              Host: ${escapeHtml(room.hostName)} • Seats: <span class="tabular-nums">${room.players.length}/${room.maxSeats}</span> • ${room.turnTimer}s turn
            </p>
          </div>
        </div>
        <button type="button" class="btn btn--secondary btn--sm" data-quick-seat="${escapeHtml(room.code)}">
          <span>Join Seat</span>
          ${iconSvg('arrowRight', 15)}
        </button>
      </div>
    `)
    .join('');

  const html = `
    <section aria-labelledby="multi-hub-heading">
      <div class="section-header" style="margin-bottom:var(--space-6);flex-wrap:wrap;">
        <div class="section-header__copy">
          <span class="eyebrow">Play Together</span>
          <h1 id="multi-hub-heading" class="section-h2" style="font-size:clamp(1.75rem,3vw,2.5rem);">Multiplayer Hub</h1>
          <p class="section-subtitle">
            Queue for quick online opponents, open a private friend room, or enter a 6-character code immediately.
          </p>
        </div>
        <span class="badge badge--teal">${escapeHtml(statusLabel)}</span>
      </div>

      <div id="matchmaking-banner" class="bento-card" style="display:none;margin-bottom:var(--space-6);border-color:var(--accent-teal);">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px;">
          <div>
            <span class="badge badge--teal">Matchmaking Active</span>
            <h2 class="card-h3" id="matchmaking-title" style="margin-top:8px;">Searching for opponents...</h2>
            <p class="tabular-nums" id="matchmaking-timer" style="font-size:0.875rem;color:var(--ink-secondary);">Elapsed: 00:00</p>
          </div>
          <button type="button" class="btn btn--secondary" id="cancel-matchmaking">Cancel Search</button>
        </div>
      </div>

      <div class="multi-pillars">
        <article class="pillar-card">
          <div style="display:flex;flex-direction:column;gap:12px;">
            <span class="eyebrow" style="color:var(--accent-teal-text);">01 / Play Online</span>
            <h2 class="card-h3">Quick Match</h2>
            <p style="font-size:0.9rem;color:var(--ink-secondary);">
              Auto-pair into open public tables with simulated online players ready in seconds.
            </p>
            <div class="field-group">
              <label for="quick-match-game" class="field-label">Choose Game</label>
              <select id="quick-match-game" class="select-control">
                ${gameOptionsHtml}
              </select>
            </div>
          </div>
          <button type="button" class="btn btn--primary btn--full" id="start-quick-match">
            ${iconSvg('play', 16)}
            <span>Find Match</span>
          </button>
        </article>

        <article class="pillar-card">
          <div style="display:flex;flex-direction:column;gap:12px;">
            <span class="eyebrow">02 / Play with Friends</span>
            <h2 class="card-h3">Create Private Room</h2>
            <p style="font-size:0.9rem;color:var(--ink-secondary);">
              Select your board or card game, pick seat count and turn limit, and share a 6-character invite code.
            </p>
          </div>
          <a href="#/multiplayer/create" class="btn btn--primary btn--full">
            <span>Configure Private Room</span>
            ${iconSvg('arrowRight', 16)}
          </a>
        </article>

        <article class="pillar-card">
          <div style="display:flex;flex-direction:column;gap:12px;">
            <span class="eyebrow">03 / Join Room</span>
            <h2 class="card-h3">Enter 6-Char Code</h2>
            <p style="font-size:0.9rem;color:var(--ink-secondary);">
              Received an invite code from a friend? Paste it below to enter the lobby immediately.
            </p>
            <form id="hub-join-form" style="display:flex;flex-direction:column;gap:10px;" novalidate>
              <label for="hub-join-input" class="sr-only">Room code</label>
              <input
                id="hub-join-input"
                type="text"
                maxlength="6"
                placeholder="MND482"
                class="input-control input-control--code"
                autocomplete="off"
              />
              <p id="hub-join-error" class="field-error" style="min-height:18px;" aria-live="polite"></p>
              <button type="submit" class="btn btn--secondary btn--full">
                <span>Join Room</span>
              </button>
            </form>
          </div>
        </article>
      </div>
    </section>

    <section class="section-block--compact" aria-labelledby="public-rooms-heading">
      <div class="section-header">
        <div class="section-header__copy">
          <span class="eyebrow">Live Table Directory</span>
          <h2 id="public-rooms-heading">Open Simulated Rooms</h2>
        </div>
        <a href="#/multiplayer/join" class="btn btn--ghost btn--sm">Dedicated Join View</a>
      </div>
      <div style="display:flex;flex-direction:column;gap:12px;">
        ${publicRowsHtml}
      </div>
    </section>
  `;

  return {
    html,
    onMount(container) {
      let queueTimer = null;
      let matchTimeout = null;

      const clearQueue = () => {
        if (queueTimer) window.clearInterval(queueTimer);
        if (matchTimeout) window.clearTimeout(matchTimeout);
        queueTimer = null;
        matchTimeout = null;
      };

      const banner = container.querySelector('#matchmaking-banner');
      const titleEl = container.querySelector('#matchmaking-title');
      const timerEl = container.querySelector('#matchmaking-timer');
      const gameSelect = container.querySelector('#quick-match-game');

      container.querySelector('#start-quick-match')?.addEventListener('click', () => {
        clearQueue();
        const gameId = gameSelect?.value || 'quiz-battle';
        const game = getGameById(gameId);
        let elapsed = 0;

        if (banner) banner.style.display = 'block';
        if (titleEl) titleEl.textContent = `Pairing table for ${game?.title || 'Quick Match'}...`;
        if (timerEl) timerEl.textContent = 'Elapsed: 00:00';

        queueTimer = window.setInterval(() => {
          elapsed += 1;
          if (timerEl) timerEl.textContent = `Elapsed: ${formatTime(elapsed)}`;
        }, 1000);

        matchTimeout = window.setTimeout(() => {
          clearQueue();
          const room = createPrivateRoom({
            gameId,
            maxSeats: gameId === 'chess' ? 2 : 4,
            turnTimer: 30,
            visibility: 'public',
            autoFillBots: true
          });
          showToast({ message: `Match found! Entering ${room.code} lobby.`, type: 'success' });
          navigateTo(`/multiplayer/lobby/${room.code}`);
        }, 1800);
      });

      container.querySelector('#cancel-matchmaking')?.addEventListener('click', () => {
        clearQueue();
        if (banner) banner.style.display = 'none';
        showToast({ message: 'Matchmaking canceled.', type: 'info' });
      });

      const form = container.querySelector('#hub-join-form');
      const input = container.querySelector('#hub-join-input');
      const errEl = container.querySelector('#hub-join-error');
      form?.addEventListener('submit', (e) => {
        e.preventDefault();
        const res = joinRoomByCode(input?.value);
        if (!res.ok) {
          input?.classList.add('is-error');
          if (errEl) errEl.textContent = res.error;
          return;
        }
        navigateTo(`/multiplayer/lobby/${res.room.code}`);
      });

      container.querySelectorAll('[data-quick-seat]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const code = btn.getAttribute('data-quick-seat');
          const res = joinRoomByCode(code);
          if (!res.ok) {
            showToast({ message: res.error, type: 'error' });
            return;
          }
          navigateTo(`/multiplayer/lobby/${res.room.code}`);
        });
      });

      return clearQueue;
    }
  };
}

export function renderCreateRoomPage() {
  const selectable = MULTI_GAMES.filter((g) =>
    ['uno-2v2', 'quiz-battle', 'chess', 'ludo', 'memory-battle', 'typing-race'].includes(g.id)
  );
  let selectedGameId = 'uno-2v2';

  const optionsHtml = selectable.map((g) => `
    <button
      type="button"
      class="selectable-game-option ${g.id === selectedGameId ? 'is-selected' : ''}"
      data-select-game="${escapeHtml(g.id)}"
      aria-pressed="${g.id === selectedGameId ? 'true' : 'false'}"
    >
      <div style="width:72px;height:48px;border-radius:8px;overflow:hidden;border:1px solid var(--border-crisp);flex-shrink:0;">
        ${getGameArtSvg(g.id)}
      </div>
      <div style="min-width:0;">
        <strong style="display:block;font-family:var(--font-display);font-size:0.95rem;">${escapeHtml(g.title)}</strong>
        <span style="font-size:0.78rem;color:var(--ink-secondary);">${escapeHtml(g.modeBadge)}</span>
      </div>
    </button>
  `).join('');

  const html = `
    <section aria-labelledby="create-room-heading">
      <div style="margin-bottom:var(--space-5);">
        <a href="#/multiplayer" class="btn btn--ghost btn--sm">
          ${iconSvg('arrowLeft', 16)}
          <span>Back to Multiplayer Hub</span>
        </a>
      </div>

      <div class="section-header" style="margin-bottom:var(--space-6);">
        <div class="section-header__copy">
          <span class="eyebrow">Private Match Configurator</span>
          <h1 id="create-room-heading" class="section-h2" style="font-size:clamp(1.75rem,3vw,2.4rem);">Create Private Room</h1>
          <p class="section-subtitle">Pick a multiplayer game and generate an instant 6-character code to invite friends or test with simulated players.</p>
        </div>
      </div>

      <div class="create-room-grid">
        <div class="bento-card">
          <p class="eyebrow" style="margin-bottom:14px;">1. Select Game</p>
          <div class="selectable-game-grid" id="create-game-options">
            ${optionsHtml}
          </div>
        </div>

        <form class="bento-card" id="create-room-form" style="display:flex;flex-direction:column;gap:16px;">
          <p class="eyebrow">2. Room Settings</p>
          <p style="font-weight:700;" id="create-selected-label">Selected: UNO 2v2 Team Mode</p>

          <div class="field-group">
            <label for="create-seats" class="field-label">Maximum Seats</label>
            <select id="create-seats" class="select-control">
              <option value="4" selected>4 Players (2v2 / Full Table)</option>
              <option value="2">2 Players (1v1 Duel)</option>
            </select>
          </div>

          <div class="field-group">
            <label for="create-timer" class="field-label">Turn Timer</label>
            <select id="create-timer" class="select-control">
              <option value="15">15 Seconds (Speed)</option>
              <option value="30" selected>30 Seconds (Standard)</option>
              <option value="60">60 Seconds (Relaxed)</option>
            </select>
          </div>

          <div class="field-group">
            <label for="create-visibility" class="field-label">Room Visibility</label>
            <select id="create-visibility" class="select-control">
              <option value="private" selected>Private Code Only</option>
              <option value="public">List in Open Rooms</option>
            </select>
          </div>

          <label style="display:flex;align-items:center;gap:10px;font-size:0.9rem;font-weight:600;cursor:pointer;">
            <input type="checkbox" id="create-autofill" checked style="width:18px;height:18px;" />
            <span>Pre-seat 1 simulated friend for instant testing</span>
          </label>

          <button type="submit" class="btn btn--primary btn--lg btn--full" style="margin-top:8px;">
            <span>Create Room &amp; Generate Code</span>
            ${iconSvg('arrowRight', 17)}
          </button>
        </form>
      </div>
    </section>
  `;

  return {
    html,
    onMount(container) {
      const labelEl = container.querySelector('#create-selected-label');
      const seatsSelect = container.querySelector('#create-seats');
      const buttons = container.querySelectorAll('[data-select-game]');

      buttons.forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedGameId = btn.getAttribute('data-select-game') || 'uno-2v2';
          const game = getGameById(selectedGameId);
          buttons.forEach((b) => {
            const active = b === btn;
            b.classList.toggle('is-selected', active);
            b.setAttribute('aria-pressed', active ? 'true' : 'false');
          });
          if (labelEl && game) labelEl.textContent = `Selected: ${game.title}`;
          if (seatsSelect && selectedGameId === 'chess') {
            seatsSelect.value = '2';
          }
        });
      });

      container.querySelector('#create-room-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const maxSeats = Number(seatsSelect?.value || 4);
        const turnTimer = Number(container.querySelector('#create-timer')?.value || 30);
        const visibility = container.querySelector('#create-visibility')?.value || 'private';
        const autoFillBots = Boolean(container.querySelector('#create-autofill')?.checked);

        const room = createPrivateRoom({
          gameId: selectedGameId,
          maxSeats,
          turnTimer,
          visibility,
          autoFillBots
        });

        showToast({ message: `Private room ${room.code} created!`, type: 'success' });
        navigateTo(`/multiplayer/lobby/${room.code}`);
      });
    }
  };
}

export function renderJoinRoomPage() {
  const html = `
    <section aria-labelledby="join-room-heading">
      <div style="margin-bottom:var(--space-5);">
        <a href="#/multiplayer" class="btn btn--ghost btn--sm">
          ${iconSvg('arrowLeft', 16)}
          <span>Back to Multiplayer Hub</span>
        </a>
      </div>

      <div class="bento-card join-center-card" style="display:flex;flex-direction:column;gap:20px;">
        <div>
          <span class="eyebrow">Join Room</span>
          <h1 id="join-room-heading" class="section-h2" style="margin-top:6px;">Enter 6-Character Code</h1>
          <p style="color:var(--ink-secondary);margin-top:6px;">
            Ask the room host for their 6-character code, or try one of the live demo room codes below.
          </p>
        </div>

        <form id="join-room-form" style="display:flex;flex-direction:column;gap:14px;" novalidate>
          <div class="field-group">
            <label for="join-code-input" class="field-label">Room Code</label>
            <input
              id="join-code-input"
              type="text"
              maxlength="6"
              placeholder="MND482"
              class="input-control input-control--code"
              style="min-height:56px;font-size:1.35rem;"
              autocomplete="off"
            />
            <p id="join-code-error" class="field-error" style="min-height:18px;" role="alert"></p>
          </div>
          <button type="submit" class="btn btn--primary btn--lg btn--full">
            <span>Enter Room Lobby</span>
            ${iconSvg('arrowRight', 17)}
          </button>
        </form>

        <div style="padding-top:16px;border-top:1.5px solid var(--border-crisp);">
          <p class="eyebrow" style="margin-bottom:10px;">Demo Room Codes</p>
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            <button type="button" class="btn btn--secondary btn--sm tabular-nums" data-demo-code="MND482">MND482 (UNO 2v2)</button>
            <button type="button" class="btn btn--secondary btn--sm tabular-nums" data-demo-code="QUIZ99">QUIZ99 (Quiz Battle)</button>
            <button type="button" class="btn btn--secondary btn--sm tabular-nums" data-demo-code="CHSS10">CHSS10 (Chess)</button>
          </div>
        </div>
      </div>
    </section>
  `;

  return {
    html,
    onMount(container) {
      const form = container.querySelector('#join-room-form');
      const input = container.querySelector('#join-code-input');
      const errEl = container.querySelector('#join-code-error');

      const attemptJoin = (raw) => {
        const res = joinRoomByCode(raw);
        if (!res.ok) {
          input?.classList.add('is-error');
          if (errEl) errEl.textContent = res.error;
          return;
        }
        input?.classList.remove('is-error');
        if (errEl) errEl.textContent = '';
        navigateTo(`/multiplayer/lobby/${res.room.code}`);
      };

      form?.addEventListener('submit', (e) => {
        e.preventDefault();
        attemptJoin(input?.value);
      });

      container.querySelectorAll('[data-demo-code]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const code = btn.getAttribute('data-demo-code') || '';
          if (input) input.value = code;
          attemptJoin(code);
        });
      });
    }
  };
}

export function renderLobbyPage({ routeParams } = {}) {
  const code = (routeParams?.code || '').toUpperCase();
  const room = getRoomByCode(code);

  if (!room) {
    return {
      html: `
        <div class="error-state">
          <h1 class="section-h2">Room "${escapeHtml(code)}" Not Found</h1>
          <p class="error-state__desc">This room code does not exist or has expired from local simulation storage.</p>
          <div style="display:flex;gap:12px;">
            <a href="#/multiplayer/join" class="btn btn--primary">Try Another Code</a>
            <a href="#/multiplayer" class="btn btn--secondary">Back to Multiplayer Hub</a>
          </div>
        </div>
      `
    };
  }

  const profile = ensureGuestProfile();
  const readyCount = room.players.filter((p) => p.ready).length;
  const game = getGameById(room.gameId);

  const seatsHtml = [];
  for (let i = 0; i < room.maxSeats; i += 1) {
    const seat = room.players[i];
    if (seat) {
      const isMe = seat.id === profile.id;
      const teamBadge = seat.team
        ? `<span class="badge ${seat.team === 'A' ? 'badge--navy' : 'badge--teal'}">Team ${seat.team}</span>`
        : '';
      seatsHtml.push(`
        <div class="lobby-seat">
          <div class="lobby-seat__info">
            ${getAvatarSvg(seat.avatarId, 'avatar--md')}
            <div style="min-width:0;">
              <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;">
                <strong style="font-family:var(--font-display);">${escapeHtml(seat.username)}</strong>
                ${isMe ? '<span class="badge badge--yellow">You</span>' : ''}
                ${seat.isHost ? '<span class="badge badge--neutral">Host</span>' : ''}
                ${seat.isBot ? '<span class="badge badge--neutral badge--tech">Sim Peer</span>' : ''}
                ${teamBadge}
              </div>
            </div>
          </div>
          <span class="badge ${seat.ready ? 'badge--teal' : 'badge--neutral'}">
            ${seat.ready ? 'READY' : 'WAITING'}
          </span>
        </div>
      `);
    } else {
      seatsHtml.push(`
        <div class="lobby-seat lobby-seat--empty">
          <span style="color:var(--ink-secondary);font-weight:700;">Empty Seat #${i + 1}</span>
          <button type="button" class="btn btn--secondary btn--sm" data-add-bot="true">
            ${iconSvg('plus', 15)}
            <span>Add Simulated Peer</span>
          </button>
        </div>
      `);
    }
  }

  const html = `
    <section aria-labelledby="lobby-heading">
      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-bottom:var(--space-5);">
        <button type="button" class="btn btn--ghost btn--sm" id="lobby-leave-btn">
          ${iconSvg('arrowLeft', 16)}
          <span>Leave Room</span>
        </button>
        <span class="badge badge--teal tabular-nums">${readyCount}/${room.players.length} Ready • Max ${room.maxSeats}</span>
      </div>

      <div class="room-code-card" style="margin-bottom:var(--space-6);">
        <div>
          <span class="eyebrow">Room Invite Code</span>
          <div class="room-code-card__code" id="lobby-code-text">${escapeHtml(room.code)}</div>
          <p style="font-size:0.875rem;color:var(--ink-secondary);margin-top:4px;">
            Share this code or fill open seats with simulated players to launch immediately.
          </p>
        </div>
        <button type="button" class="btn btn--primary" id="copy-room-code-btn">
          ${iconSvg('copy', 16)}
          <span>Copy Code</span>
        </button>
      </div>

      <div class="lobby-grid">
        <div class="bento-card" style="display:flex;flex-direction:column;gap:12px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:4px;">
            <h1 id="lobby-heading" class="card-h3">${escapeHtml(room.gameTitle)} — Player Roster</h1>
            <span class="badge badge--neutral">${room.visibility === 'public' ? 'Public' : 'Private'}</span>
          </div>
          ${seatsHtml.join('')}
        </div>

        <aside class="bento-card" style="display:flex;flex-direction:column;gap:16px;">
          <h2 class="card-h3">Match Settings</h2>
          <div style="display:flex;flex-direction:column;gap:10px;font-size:0.9rem;">
            <div style="display:flex;justify-content:space-between;">
              <span style="color:var(--ink-secondary);">Game</span>
              <strong>${escapeHtml(room.gameTitle)}</strong>
            </div>
            <div style="display:flex;justify-content:space-between;">
              <span style="color:var(--ink-secondary);">Turn Timer</span>
              <strong class="tabular-nums">${room.turnTimer}s</strong>
            </div>
            <div style="display:flex;justify-content:space-between;">
              <span style="color:var(--ink-secondary);">Connection</span>
              <strong>Local Simulated</strong>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:10px;padding-top:12px;border-top:1.5px solid var(--border-crisp);">
            <button type="button" class="btn btn--secondary btn--full" id="lobby-toggle-ready">
              <span>Toggle Ready Status</span>
            </button>
            <button type="button" class="btn btn--primary btn--lg btn--full" id="lobby-start-match">
              ${iconSvg('play', 16)}
              <span>Start Match</span>
            </button>
          </div>
        </aside>
      </div>
    </section>
  `;

  return {
    html,
    onMount(container) {
      container.querySelector('#copy-room-code-btn')?.addEventListener('click', async () => {
        const ok = await copyToClipboard(room.code);
        showToast({
          message: ok ? `Room code ${room.code} copied to clipboard!` : `Room code: ${room.code}`,
          type: 'success'
        });
      });

      container.querySelectorAll('[data-add-bot]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = addSimulatedPeerToRoom(room.code);
          if (!res.ok) {
            showToast({ message: res.error, type: 'warning' });
            return;
          }
          showToast({ message: 'Simulated player joined the table.', type: 'info' });
          navigateTo(`/multiplayer/lobby/${room.code}`);
        });
      });

      container.querySelector('#lobby-toggle-ready')?.addEventListener('click', () => {
        toggleGuestReadyInRoom(room.code);
        navigateTo(`/multiplayer/lobby/${room.code}`);
      });

      container.querySelector('#lobby-start-match')?.addEventListener('click', () => {
        const latestRoom = getRoomByCode(room.code);
        if (latestRoom && latestRoom.players.length < 2) {
          addSimulatedPeerToRoom(room.code);
          showToast({ message: 'Added 1 simulated opponent to start match.', type: 'info' });
        }
        const route = game?.route?.replace(/^#/, '') || `/play/${room.gameId}`;
        navigateTo(`${route}?room=${room.code}`);
      });

      container.querySelector('#lobby-leave-btn')?.addEventListener('click', () => {
        openConfirmModal({
          title: 'Leave Room?',
          message: `Exit room ${room.code} and return to Multiplayer Hub?`,
          confirmLabel: 'Leave Room',
          danger: true,
          onConfirm: () => {
            leaveRoomByCode(room.code);
            navigateTo('/multiplayer');
          }
        });
      });
    }
  };
}

export function renderMatchResultsPage({ routeParams } = {}) {
  const matchId = routeParams?.matchId || '';
  const profile = ensureGuestProfile();
  const levelInfo = getLevelProgress(profile);

  let record = getMatchResultById(matchId);
  if (!record) {
    record = saveMatchResultRecord({
      matchId: matchId || 'DEMO-01',
      gameId: 'uno-2v2',
      gameTitle: 'UNO 2v2 Team Mode',
      mode: '2v2 Team',
      outcome: 'Victory — Team A Wins!',
      scoreLabel: '500 pts',
      durationSec: 215,
      xpEarned: 85,
      standings: [
        { rank: 1, name: `${profile.username} & Sora-309`, score: '500 pts', isUser: true },
        { rank: 2, name: 'Kai-714 & Leo-220', score: '180 pts', isUser: false }
      ]
    });
  }

  const standingsHtml = (record.standings || [])
    .map((row) => `
      <div class="leaderboard-row ${row.isUser ? 'leaderboard-row--guest' : ''}" style="margin-bottom:0;">
        <strong class="tabular-nums">#${row.rank}</strong>
        <strong>${escapeHtml(row.name)}</strong>
        <span class="badge badge--navy tabular-nums" style="grid-column:span 3;justify-self:end;">${escapeHtml(row.score)}</span>
      </div>
    `)
    .join('');

  const replayRoute = getGameById(record.gameId)?.route || '#/games';

  const html = `
    <section aria-labelledby="results-heading" style="max-width:680px;margin-inline:auto;">
      <div class="bento-card" style="display:flex;flex-direction:column;align-items:center;text-align:center;gap:20px;">
        ${getTrophyIllustrationSvg()}
        <div>
          <span class="eyebrow">${escapeHtml(record.gameTitle)} • ${escapeHtml(record.mode || 'Match')}</span>
          <h1 id="results-heading" class="section-h2" style="margin-top:6px;">${escapeHtml(record.outcome || 'Match Complete')}</h1>
        </div>

        <div class="grid-cards-3" style="width:100%;gap:12px;">
          <div class="stat-card">
            <span class="stat-card__label">Result Score</span>
            <span class="stat-card__value" style="font-size:1.35rem;">${escapeHtml(record.scoreLabel || '—')}</span>
          </div>
          <div class="stat-card">
            <span class="stat-card__label">Duration</span>
            <span class="stat-card__value" style="font-size:1.35rem;">${formatTime(record.durationSec || 0)}</span>
          </div>
          <div class="stat-card">
            <span class="stat-card__label">XP Earned</span>
            <span class="stat-card__value" style="font-size:1.35rem;color:var(--accent-teal-text);">+${formatNumber(record.xpEarned || 0)} XP</span>
          </div>
        </div>

        <div class="xp-bar" style="width:100%;text-align:left;">
          <div class="xp-bar__meta">
            <span>Level ${levelInfo.level} Progress</span>
            <span>${levelInfo.current} / ${levelInfo.needed} XP</span>
          </div>
          <div class="xp-bar__track">
            <div class="xp-bar__fill xp-bar__fill--teal" style="width:${levelInfo.pct}%;"></div>
          </div>
        </div>

        ${standingsHtml ? `
          <div style="width:100%;display:flex;flex-direction:column;gap:8px;text-align:left;">
            <p class="eyebrow">Match Standings</p>
            ${standingsHtml}
          </div>
        ` : ''}

        <div style="display:flex;flex-wrap:wrap;gap:12px;width:100%;justify-content:center;padding-top:8px;">
          <a href="${escapeHtml(replayRoute)}" class="btn btn--primary btn--lg">
            ${iconSvg('refresh', 16)}
            <span>Rematch / Play Again</span>
          </a>
          <a href="#/multiplayer" class="btn btn--secondary btn--lg">
            <span>Back to Multiplayer Hub</span>
          </a>
        </div>
      </div>
    </section>
  `;

  return { html };
}
