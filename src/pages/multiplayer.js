import { getAvatarSvg, getGameArtSvg, getTrophyIllustrationSvg } from '../components/game-art.js';
import { openConfirmModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { ensureGuestProfile, getLevelProgress } from '../services/guest.js';
import {
  addSimulatedPeerToRoom,
  createPrivateRoom,
  fillRoomWithBots,
  getArenaGameConfig,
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

const ARENA_GAME_IDS = ['uno-2v2', 'quiz-battle', 'chess', 'ludo', 'memory-battle', 'typing-race'];
const ARENA_GAMES = ARENA_GAME_IDS.map((id) => getGameById(id)).filter(Boolean);

function formatRoomSettingSummary(room) {
  const cfg = getArenaGameConfig(room.gameId);
  if (cfg.controlType === 'chess_clock') {
    const mode = room.opponentMode === 'local' ? 'Local 2P' : 'vs AI';
    return `${mode} · ${room.clockMinutes || 10} min clock`;
  }
  if (cfg.controlType === 'quiz_timer') {
    return `${room.turnTimer || 12}s per question`;
  }
  const paceLabel = room.aiPace === 'relaxed' ? 'Relaxed AI' : room.aiPace === 'snappy' ? 'Snappy AI' : 'Standard AI';
  return `${room.opponentMode === 'local' ? 'Local 2P' : paceLabel}`;
}

export function renderMultiplayerHubPage() {
  const publicRooms = listPublicRooms();
  const statusLabel = getRealtimeStatusLabel();

  const gameOptionsHtml = ARENA_GAMES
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
              Host: ${escapeHtml(room.hostName)} • Seats: <span class="tabular-nums">${room.players.length}/${room.maxSeats}</span> • ${escapeHtml(formatRoomSettingSummary(room))}
            </p>
          </div>
        </div>
        <button type="button" class="btn btn--secondary btn--sm" data-quick-seat="${escapeHtml(room.code)}">
          <span>Take Seat</span>
          ${iconSvg('arrowRight', 15)}
        </button>
      </div>
    `)
    .join('');

  const html = `
    <section aria-labelledby="multi-hub-heading">
      <div class="section-header" style="margin-bottom:var(--space-5);flex-wrap:wrap;">
        <div class="section-header__copy">
          <span class="section-kicker">Arena Hub</span>
          <h1 id="multi-hub-heading" class="section-h2" style="font-size:clamp(1.75rem,3vw,2.35rem);">Play Against Smart AI &amp; Pass-and-Play</h1>
          <p class="section-subtitle">
            Jump straight into an instant AI table, customize match clocks and AI pace, or play 2-player classics side by side on this device.
          </p>
        </div>
        <span class="badge badge--teal">${escapeHtml(statusLabel)}</span>
      </div>

      <div class="notice-banner" style="margin-bottom:var(--space-6);">
        <span class="notice-banner__icon">${iconSvg('info', 18)}</span>
        <p>
          <strong>Local Arena Tables:</strong> Tables below pair you instantly with adaptive AI opponents (or Local 2P Pass-and-Play on 1v1 boards) with zero waiting.
        </p>
      </div>

      <div class="multi-pillars">
        <article class="pillar-card">
          <div style="display:flex;flex-direction:column;gap:12px;">
            <span class="section-kicker" style="color:var(--accent-multi-text);">Instant Seat</span>
            <h2 class="card-h3">Quick AI Table</h2>
            <p style="font-size:0.9rem;color:var(--ink-secondary);">
              Pick any arena game and open a ready-to-play table with smart AI opponents right away.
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
            <span>Open Table Now</span>
          </button>
        </article>

        <article class="pillar-card">
          <div style="display:flex;flex-direction:column;gap:12px;">
            <span class="section-kicker">Custom Rules</span>
            <h2 class="card-h3">Configure a Table</h2>
            <p style="font-size:0.9rem;color:var(--ink-secondary);">
              Customize game rules, Chess clock or Quiz timer, AI speed, and seat roster before starting.
            </p>
            <div style="display:flex;flex-wrap:wrap;gap:6px;padding-top:4px;">
              <span class="badge badge--neutral">Chess Clock</span>
              <span class="badge badge--neutral">Quiz Timer</span>
              <span class="badge badge--neutral">AI Pace</span>
              <span class="badge badge--neutral">Local 2P</span>
            </div>
          </div>
          <a href="#/multiplayer/create" class="btn btn--primary btn--full">
            <span>Configure Table</span>
            ${iconSvg('arrowRight', 16)}
          </a>
        </article>

        <article class="pillar-card">
          <div style="display:flex;flex-direction:column;gap:12px;">
            <span class="section-kicker">Saved Table Code</span>
            <h2 class="card-h3">Reopen a Local Table</h2>
            <p style="font-size:0.9rem;color:var(--ink-secondary);">
              Re-enter a local preset code like <strong>MND482</strong>, <strong>QUIZ99</strong>, or <strong>CHSS10</strong>.
            </p>
            <form id="hub-join-form" style="display:flex;flex-direction:column;gap:10px;" novalidate>
              <label for="hub-join-input" class="sr-only">Table code</label>
              <input
                id="hub-join-input"
                type="text"
                maxlength="6"
                placeholder="MND482"
                class="input-control input-control--code"
                autocomplete="off"
              />
              <p id="hub-join-error" class="field-error" aria-live="polite"></p>
              <button type="submit" class="btn btn--secondary btn--full">
                <span>Open Table</span>
              </button>
            </form>
          </div>
        </article>
      </div>
    </section>

    <section class="section-block--compact" aria-labelledby="public-rooms-heading">
      <div class="section-header">
        <div class="section-header__copy">
          <span class="section-kicker">Ready-to-Play Directory</span>
          <h2 id="public-rooms-heading">Open Arena Tables</h2>
        </div>
        <a href="#/multiplayer/join" class="btn btn--ghost btn--sm">Enter Code</a>
      </div>
      <div style="display:flex;flex-direction:column;gap:12px;">
        ${publicRowsHtml}
      </div>
    </section>
  `;

  return {
    html,
    onMount(container) {
      const gameSelect = container.querySelector('#quick-match-game');

      container.querySelector('#start-quick-match')?.addEventListener('click', () => {
        const gameId = gameSelect?.value || 'quiz-battle';
        const room = createPrivateRoom({
          gameId,
          visibility: 'public',
          autoFillBots: true
        });
        fillRoomWithBots(room.code);
        showToast({ message: `Table ${room.code} ready!`, type: 'success' });
        navigateTo(`/multiplayer/lobby/${room.code}`);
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
    }
  };
}

export function renderCreateRoomPage() {
  let selectedGameId = 'uno-2v2';

  const renderDynamicFields = (gameId) => {
    const cfg = getArenaGameConfig(gameId);
    const seatSummary = `
      <div class="field-group">
        <span class="field-label">Table Size</span>
        <div class="badge badge--navy" style="align-self:flex-start;max-width:100%;white-space:normal;line-height:1.35;padding:6px 12px;">
          ${cfg.maxSeats} seats &middot; open seats auto-fill with AI
        </div>
      </div>
    `;

    if (cfg.controlType === 'chess_clock') {
      return `
        ${seatSummary}
        <div class="field-group">
          <label for="create-opponent-mode" class="field-label">Opponent Mode</label>
          <select id="create-opponent-mode" class="select-control">
            <option value="bot" selected>Solo vs AI Tactician</option>
            <option value="local">Local 2P Pass-and-Play</option>
          </select>
        </div>
        <div class="field-group">
          <label for="create-clock-minutes" class="field-label">Match Clock (per player)</label>
          <select id="create-clock-minutes" class="select-control">
            <option value="3">3 Minutes (Blitz)</option>
            <option value="5">5 Minutes (Rapid)</option>
            <option value="10" selected>10 Minutes (Standard)</option>
          </select>
        </div>
      `;
    }

    if (cfg.controlType === 'quiz_timer') {
      return `
        ${seatSummary}
        <div class="field-group">
          <label for="create-timer" class="field-label">Time per Question</label>
          <select id="create-timer" class="select-control">
            <option value="10">10 Seconds (Fast)</option>
            <option value="12" selected>12 Seconds (Standard)</option>
            <option value="15">15 Seconds (Comfortable)</option>
            <option value="20">20 Seconds (Relaxed)</option>
          </select>
        </div>
      `;
    }

    const supportsLocal2P = gameId === 'memory-battle';
    return `
      ${seatSummary}
      ${supportsLocal2P ? `
        <div class="field-group">
          <label for="create-opponent-mode" class="field-label">Opponent Mode</label>
          <select id="create-opponent-mode" class="select-control">
            <option value="bot" selected>Solo vs AI</option>
            <option value="local">Local 2P Pass-and-Play</option>
          </select>
        </div>
      ` : ''}
      <div class="field-group">
        <label for="create-ai-pace" class="field-label">AI Pace</label>
        <select id="create-ai-pace" class="select-control">
          <option value="relaxed">Relaxed</option>
          <option value="standard" selected>Standard</option>
          <option value="snappy">Snappy</option>
        </select>
      </div>
    `;
  };

  const optionsHtml = ARENA_GAMES.map((g) => `
    <button
      type="button"
      class="selectable-game-option ${g.id === selectedGameId ? 'is-selected' : ''}"
      data-select-game="${escapeHtml(g.id)}"
      aria-pressed="${g.id === selectedGameId ? 'true' : 'false'}"
    >
      <div style="width:76px;height:46px;border-radius:8px;overflow:hidden;border:1px solid var(--border-crisp);flex-shrink:0;">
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
          <span>Back to Arena</span>
        </a>
      </div>

      <div class="section-header" style="margin-bottom:var(--space-6);">
        <div class="section-header__copy">
          <span class="section-kicker">Custom Match Builder</span>
          <h1 id="create-room-heading" class="section-h2" style="font-size:clamp(1.75rem,3vw,2.4rem);">Configure a Table</h1>
          <p class="section-subtitle">Pick an arena game — table size and clock controls adapt automatically to each game’s rules.</p>
        </div>
      </div>

      <div class="create-room-grid">
        <div class="bento-card">
          <p class="section-kicker" style="margin-bottom:14px;">1. Select Game</p>
          <div class="selectable-game-grid" id="create-game-options">
            ${optionsHtml}
          </div>
        </div>

        <form class="bento-card" id="create-room-form" style="display:flex;flex-direction:column;gap:16px;">
          <p class="section-kicker">2. Table Settings</p>
          <p style="font-weight:700;" id="create-selected-label">Selected: UNO 2v2 Team Mode</p>

          <div id="create-dynamic-fields" style="display:flex;flex-direction:column;gap:14px;">
            ${renderDynamicFields(selectedGameId)}
          </div>

          <div class="field-group">
            <label for="create-visibility" class="field-label">Directory Listing</label>
            <select id="create-visibility" class="select-control">
              <option value="private" selected>Private Table Code</option>
              <option value="public">List in Open Arena Tables</option>
            </select>
          </div>

          <label style="display:flex;align-items:center;gap:10px;font-size:0.9rem;font-weight:600;cursor:pointer;">
            <input type="checkbox" id="create-autofill" checked style="width:18px;height:18px;" />
            <span>Pre-seat 1 AI opponent in lobby</span>
          </label>

          <button type="submit" class="btn btn--primary btn--lg btn--full" style="margin-top:8px;">
            <span>Create Table</span>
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
      const dynEl = container.querySelector('#create-dynamic-fields');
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
          if (dynEl) dynEl.innerHTML = renderDynamicFields(selectedGameId);
        });
      });

      container.querySelector('#create-room-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const turnTimer = Number(container.querySelector('#create-timer')?.value || 0) || undefined;
        const clockMinutes = Number(container.querySelector('#create-clock-minutes')?.value || 0) || undefined;
        const aiPace = container.querySelector('#create-ai-pace')?.value || undefined;
        const opponentMode = container.querySelector('#create-opponent-mode')?.value || undefined;
        const visibility = container.querySelector('#create-visibility')?.value || 'private';
        const autoFillBots = Boolean(container.querySelector('#create-autofill')?.checked);

        const room = createPrivateRoom({
          gameId: selectedGameId,
          turnTimer,
          clockMinutes,
          aiPace,
          opponentMode,
          visibility,
          autoFillBots
        });

        showToast({ message: `Table ${room.code} created!`, type: 'success' });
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
          <span>Back to Arena</span>
        </a>
      </div>

      <div class="bento-card join-center-card" style="display:flex;flex-direction:column;gap:20px;">
        <div>
          <span class="section-kicker">Open Saved Table</span>
          <h1 id="join-room-heading" class="section-h2" style="margin-top:6px;">Enter 6-Character Code</h1>
          <p style="color:var(--ink-secondary);margin-top:6px;">
            Enter a table code created on this device, or pick one of the preset arena tables below.
          </p>
        </div>

        <form id="join-room-form" style="display:flex;flex-direction:column;gap:14px;" novalidate>
          <div class="field-group">
            <label for="join-code-input" class="field-label">Table Code</label>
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
            <span>Enter Table Lobby</span>
            ${iconSvg('arrowRight', 17)}
          </button>
        </form>

        <div style="padding-top:16px;border-top:1.5px solid var(--border-crisp);">
          <p class="section-kicker" style="margin-bottom:10px;">Preset Arena Tables</p>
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
          <h1 class="section-h2">Table "${escapeHtml(code)}" Not Found</h1>
          <p class="error-state__desc">This table code does not exist or is no longer stored on this device.</p>
          <div style="display:flex;gap:12px;">
            <a href="#/multiplayer/join" class="btn btn--primary">Try Another Code</a>
            <a href="#/multiplayer" class="btn btn--secondary">Back to Arena</a>
          </div>
        </div>
      `
    };
  }

  const profile = ensureGuestProfile();
  const readyCount = room.players.filter((p) => p.ready).length;
  const game = getGameById(room.gameId);
  const isLocal2P = room.opponentMode === 'local';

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
                ${seat.isBot ? '<span class="badge badge--neutral badge--tech">Arena AI</span>' : ''}
                ${teamBadge}
              </div>
            </div>
          </div>
          <span class="badge ${seat.ready ? 'badge--teal' : 'badge--neutral'}">
            ${seat.ready ? 'READY' : 'WAITING'}
          </span>
        </div>
      `);
    } else if (isLocal2P) {
      seatsHtml.push(`
        <div class="lobby-seat">
          <span style="font-weight:700;">Player 2 (Same Device)</span>
          <span class="badge badge--teal">PASS &amp; PLAY</span>
        </div>
      `);
    } else {
      seatsHtml.push(`
        <div class="lobby-seat lobby-seat--empty">
          <span style="color:var(--ink-secondary);font-weight:700;">Open Seat #${i + 1} (auto-fills on start)</span>
          <button type="button" class="btn btn--secondary btn--sm" data-add-bot="true">
            ${iconSvg('plus', 15)}
            <span>Seat AI Now</span>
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
          <span>Leave Table</span>
        </button>
        <span class="badge badge--teal tabular-nums">${readyCount}/${room.maxSeats} Seated</span>
      </div>

      <div class="room-code-card" style="margin-bottom:var(--space-6);">
        <div>
          <span class="section-kicker">Local Table Code</span>
          <div class="room-code-card__code" id="lobby-code-text">${escapeHtml(room.code)}</div>
          <p style="font-size:0.875rem;color:var(--ink-secondary);margin-top:4px;">
            Saved locally on this device. Start immediately and any open seat fills automatically with an AI opponent.
          </p>
        </div>
        <button type="button" class="btn btn--secondary" id="copy-room-code-btn">
          ${iconSvg('copy', 16)}
          <span>Copy Code</span>
        </button>
      </div>

      <div class="lobby-grid">
        <div class="bento-card" style="display:flex;flex-direction:column;gap:12px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:4px;">
            <h1 id="lobby-heading" class="card-h3">${escapeHtml(room.gameTitle)} — Table Roster</h1>
            <span class="badge badge--neutral">${room.visibility === 'public' ? 'Listed' : 'Private'}</span>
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
              <span style="color:var(--ink-secondary);">Rules</span>
              <strong>${escapeHtml(formatRoomSettingSummary(room))}</strong>
            </div>
            <div style="display:flex;justify-content:space-between;">
              <span style="color:var(--ink-secondary);">Seats</span>
              <strong class="tabular-nums">${room.maxSeats} Players</strong>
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
          message: ok ? `Table code ${room.code} copied!` : `Table code: ${room.code}`,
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
          showToast({ message: 'Arena AI joined the table.', type: 'info' });
          navigateTo(`/multiplayer/lobby/${room.code}`);
        });
      });

      container.querySelector('#lobby-toggle-ready')?.addEventListener('click', () => {
        toggleGuestReadyInRoom(room.code);
        navigateTo(`/multiplayer/lobby/${room.code}`);
      });

      container.querySelector('#lobby-start-match')?.addEventListener('click', () => {
        fillRoomWithBots(room.code);
        const route = game?.route?.replace(/^#/, '') || `/play/${room.gameId}`;
        navigateTo(`${route}?room=${room.code}`);
      });

      container.querySelector('#lobby-leave-btn')?.addEventListener('click', () => {
        openConfirmModal({
          title: 'Leave Table?',
          message: `Exit table ${room.code} and return to Arena?`,
          confirmLabel: 'Leave Table',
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
        <span class="badge badge--navy tabular-nums" style="grid-column:-2 / -1;justify-self:end;">${escapeHtml(row.score)}</span>
      </div>
    `)
    .join('');

  const replayRoute = getGameById(record.gameId)?.route || '#/games';

  const html = `
    <section aria-labelledby="results-heading" style="max-width:680px;margin-inline:auto;">
      <div class="bento-card" style="display:flex;flex-direction:column;align-items:center;text-align:center;gap:20px;">
        ${getTrophyIllustrationSvg()}
        <div>
          <span class="section-kicker">${escapeHtml(record.gameTitle)} • ${escapeHtml(record.mode || 'Match')}</span>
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
            <span class="stat-card__value" style="font-size:1.35rem;color:var(--accent-multi-text);">+${formatNumber(record.xpEarned || 0)} XP</span>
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
            <p class="section-kicker">Match Standings</p>
            ${standingsHtml}
          </div>
        ` : ''}

        <div style="display:flex;flex-wrap:wrap;gap:12px;width:100%;justify-content:center;padding-top:8px;">
          <a href="${escapeHtml(replayRoute)}" class="btn btn--primary btn--lg">
            ${iconSvg('refresh', 16)}
            <span>Rematch / Play Again</span>
          </a>
          <a href="#/multiplayer" class="btn btn--secondary btn--lg">
            <span>Back to Arena</span>
          </a>
        </div>
      </div>
    </section>
  `;

  return { html };
}
