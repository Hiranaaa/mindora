import { getAvatarSvg, getTrophyIllustrationSvg } from '../../components/game-art.js';
import { closeModal, openConfirmModal, openModal } from '../../components/modal.js';
import { showToast } from '../../components/toast.js';
import { ensureGuestProfile, recordCompletedGame } from '../../services/guest.js';
import { getLanguage, t } from '../../services/i18n.js';
import { launchConfetti } from '../../utils/fx.js';
import { escapeHtml, formatTime, iconSvg } from '../../utils/helpers.js';
import { playTone } from '../../utils/sound.js';
import {
  FILES,
  applyMove,
  cloneBoard,
  createInitialChessState,
  findKing,
  getAllLegalMoves,
  getLegalMoves,
  isKingInCheck,
  pickChessBotMove,
  toNotation
} from './chess-engine.js';

function pieceSvg(type, color, size = 36) {
  const fill = color === 'w' ? '#FFFDF9' : '#23201E';
  const stroke = color === 'w' ? '#23201E' : '#141210';
  const detail = color === 'w' ? '#23201E' : '#E8DCC8';

  const shapes = {
    p: `<circle cx="16" cy="10" r="4.2" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>
        <path d="M12.5 14h7l-1.5 2.5 2.5 7.5h-9l2.5-7.5-1.5-2.5z" fill="${fill}" stroke="${stroke}" stroke-width="1.6" stroke-linejoin="round"/>
        <rect x="8.5" y="24" width="15" height="3.5" rx="1.6" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`,
    r: `<path d="M9 7h3v3h2.5V7h3v3H20V7h3v5.5l-2 2V23l2 2v2.5H9V25l2-2v-8.5l-2-2V7z" fill="${fill}" stroke="${stroke}" stroke-width="1.6" stroke-linejoin="round"/>
        <line x1="11" y1="14.5" x2="21" y2="14.5" stroke="${detail}" stroke-width="1.4"/>
        <line x1="11" y1="23" x2="21" y2="23" stroke="${detail}" stroke-width="1.3"/>`,
    n: `<path d="M9.5 27.5h13.5v-3L21 22c1-4 1-9-2-12.5L17 7l-1.5 2.2-2.8-1.4.4 3.2-3.6 3.5 1.8 2.8 3.7-1.2-1 3.7-3.5 4.2-1 3.5z" fill="${fill}" stroke="${stroke}" stroke-width="1.6" stroke-linejoin="round"/>
        <circle cx="14.5" cy="12.5" r="1.15" fill="${detail}"/>
        <path d="M18 11.5c1.5 2.2 1.8 5.2 1.2 8.2" stroke="${detail}" stroke-width="1.2" stroke-linecap="round"/>`,
    b: `<circle cx="16" cy="6.2" r="2" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>
        <path d="M16 8.6c-4.2 2.4-5.2 6.8-3.5 10.9L10 24.5h12l-2.5-5C21.2 15.4 20.2 11 16 8.6z" fill="${fill}" stroke="${stroke}" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M13.5 14.2h5M16 11.7v5" stroke="${detail}" stroke-width="1.4" stroke-linecap="round"/>
        <rect x="8.5" y="24.5" width="15" height="3" rx="1.4" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`,
    q: `<circle cx="6.8" cy="10" r="1.7" fill="${fill}" stroke="${stroke}" stroke-width="1.4"/>
        <circle cx="11.5" cy="7.5" r="1.7" fill="${fill}" stroke="${stroke}" stroke-width="1.4"/>
        <circle cx="16" cy="6.5" r="1.9" fill="${fill}" stroke="${stroke}" stroke-width="1.4"/>
        <circle cx="20.5" cy="7.5" r="1.7" fill="${fill}" stroke="${stroke}" stroke-width="1.4"/>
        <circle cx="25.2" cy="10" r="1.7" fill="${fill}" stroke="${stroke}" stroke-width="1.4"/>
        <path d="M7.5 12l3.8 6.5L12 9.5l4 8.5 4-8.5.7 9 3.8-6.5-2.2 12.5H9.7L7.5 12z" fill="${fill}" stroke="${stroke}" stroke-width="1.6" stroke-linejoin="round"/>
        <rect x="8.8" y="24.5" width="14.4" height="3" rx="1.4" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`,
    k: `<line x1="16" y1="4.2" x2="16" y2="10.2" stroke="${stroke}" stroke-width="2" stroke-linecap="round"/>
        <line x1="13.2" y1="6.8" x2="18.8" y2="6.8" stroke="${stroke}" stroke-width="2" stroke-linecap="round"/>
        <path d="M9 14c0-2.6 2.2-4.2 4.5-4.2 1.3 0 2.5.8 2.5.8s1.2-.8 2.5-.8c2.3 0 4.5 1.6 4.5 4.2 0 3.6-2.4 6.4-2.4 10.5H11.4C11.4 20.4 9 17.6 9 14z" fill="${fill}" stroke="${stroke}" stroke-width="1.6" stroke-linejoin="round"/>
        <line x1="11.8" y1="20.5" x2="20.2" y2="20.5" stroke="${detail}" stroke-width="1.3"/>
        <rect x="8.8" y="24.5" width="14.4" height="3" rx="1.4" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`
  };

  return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" fill="none" aria-hidden="true">${shapes[type] || ''}</svg>`;
}

export function mountChessGame(container, { game, roomConfig = null, shellControl = null, onFinish } = {}) {
  const profile = ensureGuestProfile();
  const initialMode = roomConfig?.opponentMode === 'local' ? 'local' : 'bot';
  const clockSec = Math.max(60, (Number(roomConfig?.clockMinutes) || 10) * 60);
  const botPeer = roomConfig?.players?.find((p) => p.isBot) || null;
  const botName = botPeer?.username || 'Tactician Bot';
  const botAvatar = botPeer?.avatarId || 'avatar-07';

  let botDifficulty = 6; // 2 (Casual) | 6 (Tactical) | 10 (Grandmaster)
  let selectedClockSec = clockSec;
  let state = null;
  let timerInterval = null;
  let botTimeout = null;

  shellControl?.hideTimer?.();

  const clearTimers = () => {
    if (botTimeout) window.clearTimeout(botTimeout);
    botTimeout = null;
  };

  const initMatch = (opponentMode = initialMode, nextDiff = botDifficulty, nextClock = selectedClockSec) => {
    clearTimers();
    botDifficulty = nextDiff;
    selectedClockSec = nextClock;
    shellControl?.markFinished?.(false);
    const base = createInitialChessState();
    state = {
      opponentMode,
      difficulty: botDifficulty,
      board: base.board,
      castling: base.castling,
      turn: 'w',
      selected: null,
      legalTargets: [],
      lastMove: null,
      moveHistory: [],
      capturedByW: [],
      capturedByB: [],
      undoStack: [],
      clocks: { w: selectedClockSec, b: selectedClockSec },
      status: 'playing', // playing | won_w | won_b | draw
      resultReason: '',
      startedAt: Date.now()
    };
    render();
  };

  const finalizeMatch = (status, reason) => {
    if (!state || state.status !== 'playing') return;
    state.status = status;
    state.resultReason = reason;
    clearTimers();
    closeModal();
    shellControl?.markFinished?.(true);

    const durationSec = Math.max(5, Math.round((Date.now() - state.startedAt) / 1000));
    const result = status === 'won_w' ? 'win' : status === 'draw' ? 'draw' : 'loss';
    const xpEarned = result === 'win' ? game.xpBase : result === 'draw' ? 35 : 20;

    playTone(result === 'win' ? 'win' : result === 'draw' ? 'success' : 'lose');

    const summary = recordCompletedGame({
      gameId: 'chess',
      gameTitle: game.title,
      category: game.category,
      mode: state.opponentMode === 'bot' ? 'Solo vs AI' : 'Local 2P',
      result,
      score: result === 'win' ? 1000 : result === 'draw' ? 500 : 150,
      xpEarned,
      durationSec
    });
    summary.newlyUnlocked.forEach((ach) => {
      showToast({ message: `Achievement Unlocked: ${ach.title}`, type: 'info' });
    });
    if (typeof onFinish === 'function') onFinish();
    render();
    if (result === 'win') {
      launchConfetti(container.querySelector('.chess-result-card'));
    }
  };

  const executeMove = (fromR, fromC, toR, toC, promoteTo = 'q') => {
    if (!state || state.status !== 'playing') return;
    const piece = state.board[fromR][fromC];
    if (!piece) return;

    state.undoStack.push({
      board: cloneBoard(state.board),
      castling: { ...state.castling },
      turn: state.turn,
      lastMove: state.lastMove,
      moveHistory: [...state.moveHistory],
      capturedByW: [...state.capturedByW],
      capturedByB: [...state.capturedByB]
    });

    const captured = state.board[toR][toC];
    if (captured) {
      if (state.turn === 'w') state.capturedByW.push(captured);
      else state.capturedByB.push(captured);
    }

    const castle = piece.type === 'k' && Math.abs(toC - fromC) === 2 ? (toC === 6 ? 'K' : 'Q') : null;
    const nextEngine = applyMove(
      { board: state.board, castling: state.castling, turn: state.turn },
      fromR,
      fromC,
      toR,
      toC,
      promoteTo
    );

    state.board = nextEngine.board;
    state.castling = nextEngine.castling;
    const nextTurn = nextEngine.turn;
    const givesCheck = isKingInCheck(state.board, nextTurn);
    const notation = toNotation(piece, fromR, fromC, toR, toC, captured, givesCheck, castle, promoteTo);

    state.moveHistory.push(notation);
    state.lastMove = { fromR, fromC, toR, toC };
    state.selected = null;
    state.legalTargets = [];
    state.turn = nextTurn;

    playTone(givesCheck ? 'king' : captured || castle ? 'capture' : 'pieceMove');

    const oppMoves = getAllLegalMoves(state, nextTurn);
    if (oppMoves.length === 0) {
      const isId = getLanguage() === 'id';
      if (givesCheck) {
        const winner = nextTurn === 'b' ? 'won_w' : 'won_b';
        finalizeMatch(
          winner,
          nextTurn === 'b'
            ? (isId ? 'Skakmat — Putih Menang' : 'Checkmate — White Wins')
            : (isId ? 'Skakmat — Hitam Menang' : 'Checkmate — Black Wins')
        );
      } else {
        finalizeMatch('draw', isId ? 'Pat — Seri' : 'Stalemate — Draw');
      }
      return;
    }

    render();

    if (state.status === 'playing' && state.opponentMode === 'bot' && state.turn === 'b') {
      botTimeout = window.setTimeout(runBotMove, 440);
    }
  };

  const promptPromotionChoice = (fromR, fromC, toR, toC, color) => {
    const isId = getLanguage() === 'id';
    const choices = [
      { type: 'q', label: isId ? 'Ratu' : 'Queen' },
      { type: 'r', label: isId ? 'Benteng' : 'Rook' },
      { type: 'b', label: isId ? 'Gajah' : 'Bishop' },
      { type: 'n', label: isId ? 'Kuda' : 'Knight' }
    ];
    openModal({
      title: isId ? 'Promosi Pion' : 'Promote Pawn',
      closeOnBackdrop: false,
      maxWidth: '400px',
      bodyHtml: `
        <p style="color:var(--ink-secondary);">${isId ? 'Pilih bidak pengganti untuk pionmu:' : 'Choose the piece for your promoted pawn:'}</p>
        <div class="grid-cards-2" style="gap:10px;">
          ${choices.map((ch) => `
            <button type="button" class="btn btn--secondary btn--lg" data-promo-choice="${ch.type}" style="gap:10px;">
              ${pieceSvg(ch.type, color, 26)}
              <span>${ch.label}</span>
            </button>
          `).join('')}
        </div>
      `,
      onMount: (root, close) => {
        root.querySelectorAll('[data-promo-choice]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const chosen = btn.getAttribute('data-promo-choice') || 'q';
            close();
            executeMove(fromR, fromC, toR, toC, chosen);
          });
        });
      }
    });
  };

  const runBotMove = () => {
    if (!state || state.status !== 'playing' || state.turn !== 'b') return;
    const chosen = pickChessBotMove(state, 'b', state.difficulty || 6);
    if (!chosen) return;
    executeMove(chosen.fromR, chosen.fromC, chosen.toR, chosen.toC, 'q');
  };

  const renderCaptured = (list) => list.map((p) => pieceSvg(p.type, p.color, 18)).join('');

  const render = () => {
    const inCheckColor = isKingInCheck(state.board, state.turn) ? state.turn : null;
    const checkKingPos = inCheckColor ? findKing(state.board, inCheckColor) : null;

    const squaresHtml = [];
    for (let r = 0; r < 8; r += 1) {
      for (let c = 0; c < 8; c += 1) {
        const isLight = (r + c) % 2 === 0;
        const piece = state.board[r][c];
        const isSelected = state.selected?.r === r && state.selected?.c === c;
        const isLegal = state.legalTargets.some((t) => t.r === r && t.c === c);
        const isLast = state.lastMove && (
          (state.lastMove.fromR === r && state.lastMove.fromC === c)
          || (state.lastMove.toR === r && state.lastMove.toC === c)
        );
        const isJustLanded = state.lastMove && state.lastMove.toR === r && state.lastMove.toC === c;
        const isCheckSq = checkKingPos && checkKingPos.r === r && checkKingPos.c === c;

        const cls = [
          'chess-sq',
          isLight ? 'chess-sq--light' : 'chess-sq--dark',
          isLast ? 'chess-sq--last' : '',
          isSelected ? 'chess-sq--selected' : '',
          isCheckSq ? 'chess-sq--check' : '',
          isJustLanded ? 'chess-sq--landed' : ''
        ].filter(Boolean).join(' ');

        const coordRank = c === 0 ? `<span class="chess-sq__coord-rank">${8 - r}</span>` : '';
        const coordFile = r === 7 ? `<span class="chess-sq__coord-file">${FILES[c]}</span>` : '';
        const legalMarker = isLegal
          ? (piece ? '<span class="chess-sq__capture-ring"></span>' : '<span class="chess-sq__dot"></span>')
          : '';

        squaresHtml.push(`
          <button
            type="button"
            class="${cls}"
            data-sq-r="${r}"
            data-sq-c="${c}"
            aria-label="${FILES[c]}${8 - r}${piece ? ` ${piece.color === 'w' ? 'White' : 'Black'} ${piece.type}` : ''}"
          >
            ${coordRank}
            ${piece ? pieceSvg(piece.type, piece.color, 36) : ''}
            ${legalMarker}
            ${coordFile}
          </button>
        `);
      }
    }

    const moveRows = [];
    for (let i = 0; i < state.moveHistory.length; i += 2) {
      moveRows.push(`
        <span style="color:var(--ink-secondary);font-weight:700;">${i / 2 + 1}.</span>
        <strong>${escapeHtml(state.moveHistory[i] || '')}</strong>
        <strong>${escapeHtml(state.moveHistory[i + 1] || '')}</strong>
      `);
    }

    const isId = getLanguage() === 'id';

    container.innerHTML = `
      <div class="arena-split arena-split--chess animate-fade-up">
        <div class="chess-board-wrap">
          <div class="arena-hud-bar ${state.turn === 'b' && state.status === 'playing' ? 'is-turn' : ''}">
            <div style="display:flex;align-items:center;gap:10px;">
              ${getAvatarSvg(botAvatar, 'avatar--sm')}
              <div>
                <strong style="font-size:0.9rem;">${state.opponentMode === 'bot' ? `${escapeHtml(botName)} (${isId ? 'Hitam' : 'Black'})` : (isId ? 'Pemain 2 (Hitam)' : 'Player 2 (Black)')}</strong>
                <div class="captured-tray">${renderCaptured(state.capturedByB)}</div>
              </div>
            </div>
            <span class="timer-badge" id="chess-clock-b">${formatTime(state.clocks.b)}</span>
          </div>

          <div class="chess-board" role="grid" aria-label="8 by 8 Chess board">
            ${squaresHtml.join('')}
          </div>

          <div class="arena-hud-bar ${state.turn === 'w' && state.status === 'playing' ? 'is-turn' : ''}">
            <div style="display:flex;align-items:center;gap:10px;">
              ${getAvatarSvg(profile.avatarId, 'avatar--sm')}
              <div>
                <strong style="font-size:0.9rem;">${escapeHtml(profile.username)} (${isId ? 'Putih' : 'White'})</strong>
                <div class="captured-tray">${renderCaptured(state.capturedByW)}</div>
              </div>
            </div>
            <span class="timer-badge" id="chess-clock-w">${formatTime(state.clocks.w)}</span>
          </div>
        </div>

        <aside class="arena-panel">
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn btn--sm ${state.opponentMode === 'bot' ? 'btn--primary' : 'btn--secondary'}" data-chess-mode="bot" style="flex:1;">${escapeHtml(t('play.vsAi'))}</button>
            <button type="button" class="btn btn--sm ${state.opponentMode === 'local' ? 'btn--primary' : 'btn--secondary'}" data-chess-mode="local" style="flex:1;">${escapeHtml(t('play.local2p'))}</button>
          </div>

          ${state.opponentMode === 'bot' ? `
            <div class="difficulty-bar">
              <span class="difficulty-bar__label">${isId ? 'Tantangan AI' : 'AI Challenge'}</span>
              <div class="difficulty-pills">
                <button type="button" class="difficulty-pill ${botDifficulty === 2 ? 'is-active' : ''}" data-chess-diff="2">${isId ? 'Santai' : 'Casual'}</button>
                <button type="button" class="difficulty-pill ${botDifficulty === 6 ? 'is-active' : ''}" data-chess-diff="6">${isId ? 'Taktis' : 'Tactical'}</button>
                <button type="button" class="difficulty-pill ${botDifficulty === 10 ? 'is-active' : ''}" data-chess-diff="10">Master</button>
              </div>
            </div>
          ` : ''}

          <div class="difficulty-bar">
            <span class="difficulty-bar__label">${isId ? 'Waktu' : 'Clock'}</span>
            <div class="difficulty-pills">
              <button type="button" class="difficulty-pill ${selectedClockSec === 600 ? 'is-active' : ''}" data-chess-clock="600">10m</button>
              <button type="button" class="difficulty-pill ${selectedClockSec === 300 ? 'is-active' : ''}" data-chess-clock="300">5m Blitz</button>
              <button type="button" class="difficulty-pill ${selectedClockSec === 180 ? 'is-active' : ''}" data-chess-clock="180">3m Bullet</button>
            </div>
          </div>

          ${state.status !== 'playing' ? `
            <div class="bento-card chess-result-card animate-pop" style="padding:16px;text-align:center;background-color:var(--bg-canvas);display:flex;flex-direction:column;gap:10px;">
              <div style="display:flex;justify-content:center;">${getTrophyIllustrationSvg()}</div>
              <span class="badge badge--navy">${escapeHtml(state.resultReason)}</span>
              <button type="button" class="btn btn--primary btn--full" id="chess-new-match">${isId ? 'Main Tanding Baru' : 'Play New Match'}</button>
            </div>
          ` : `
            <div style="display:flex;align-items:center;justify-content:space-between;">
              <span class="eyebrow">Status</span>
              <span class="badge ${inCheckColor ? 'badge--danger' : 'badge--navy'}">
                ${inCheckColor ? (isId ? 'SKAK!' : 'CHECK!') : state.turn === 'w' ? (isId ? 'Giliran Putih' : 'White to Move') : (isId ? 'Giliran Hitam' : 'Black to Move')}
              </span>
            </div>
          `}

          <div>
            <p class="eyebrow" style="margin-bottom:8px;">${isId ? 'Riwayat Langkah' : 'Move History'}</p>
            <div class="chess-move-log">
              ${moveRows.length ? moveRows.join('') : `<span style="grid-column:span 3;color:var(--ink-secondary);">${isId ? 'Buat langkah pembuka (Putih).' : 'Make your opening move (White).'}</span>`}
            </div>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <button type="button" class="btn btn--secondary btn--sm" id="chess-undo" ${state.undoStack.length && state.status === 'playing' ? '' : 'disabled'}>
              ${iconSvg('undo', 14)}<span>${isId ? 'Batal' : 'Undo'}</span>
            </button>
            <button type="button" class="btn btn--secondary btn--sm" id="chess-draw" ${state.status === 'playing' ? '' : 'disabled'}>
              ${isId ? 'Tawar Seri' : 'Offer Draw'}
            </button>
            <button type="button" class="btn btn--danger btn--sm" id="chess-resign" ${state.status === 'playing' ? '' : 'disabled'}>
              ${isId ? 'Menyerah' : 'Resign'}
            </button>
            <button type="button" class="btn btn--secondary btn--sm" id="chess-restart">
              ${iconSvg('refresh', 14)}<span>${escapeHtml(t('play.restart'))}</span>
            </button>
          </div>
        </aside>
      </div>
    `;

    container.querySelectorAll('.chess-sq').forEach((sqBtn) => {
      sqBtn.addEventListener('click', () => {
        if (state.status !== 'playing') return;
        if (state.opponentMode === 'bot' && state.turn === 'b') return;

        const r = Number(sqBtn.getAttribute('data-sq-r'));
        const c = Number(sqBtn.getAttribute('data-sq-c'));
        const legalTarget = state.legalTargets.find((t) => t.r === r && t.c === c);

        if (state.selected && legalTarget) {
          const movingPiece = state.board[state.selected.r][state.selected.c];
          if (legalTarget.promotion && movingPiece?.type === 'p') {
            promptPromotionChoice(state.selected.r, state.selected.c, r, c, movingPiece.color);
          } else {
            executeMove(state.selected.r, state.selected.c, r, c);
          }
          return;
        }

        const clickedPiece = state.board[r][c];
        if (clickedPiece && clickedPiece.color === state.turn) {
          playTone('uiTap');
          state.selected = { r, c };
          state.legalTargets = getLegalMoves(state, r, c);
          render();
        } else {
          state.selected = null;
          state.legalTargets = [];
          render();
        }
      });
    });

    container.querySelectorAll('[data-chess-mode]').forEach((btn) => {
      btn.addEventListener('click', () => initMatch(btn.getAttribute('data-chess-mode'), botDifficulty, selectedClockSec));
    });
    container.querySelectorAll('[data-chess-diff]').forEach((btn) => {
      btn.addEventListener('click', () => initMatch(state.opponentMode, Number(btn.getAttribute('data-chess-diff')), selectedClockSec));
    });
    container.querySelectorAll('[data-chess-clock]').forEach((btn) => {
      btn.addEventListener('click', () => initMatch(state.opponentMode, botDifficulty, Number(btn.getAttribute('data-chess-clock'))));
    });

    container.querySelector('#chess-undo')?.addEventListener('click', () => {
      if (!state.undoStack.length || state.status !== 'playing') return;
      clearTimers();
      playTone('uiTap');
      const steps = state.opponentMode === 'bot' && state.turn === 'w' && state.undoStack.length >= 2 ? 2 : 1;
      for (let i = 0; i < steps; i += 1) {
        const snap = state.undoStack.pop();
        if (snap) {
          state.board = snap.board;
          state.castling = snap.castling;
          state.turn = snap.turn;
          state.lastMove = snap.lastMove;
          state.moveHistory = snap.moveHistory;
          state.capturedByW = snap.capturedByW;
          state.capturedByB = snap.capturedByB;
        }
      }
      state.selected = null;
      state.legalTargets = [];
      render();
    });

    container.querySelector('#chess-draw')?.addEventListener('click', () => {
      openConfirmModal({
        title: isId ? 'Sepakati Seri?' : 'Agree to a Draw?',
        message: isId ? 'Akhiri pertandingan Catur ini sebagai seri dan ambil XP partisipasi?' : 'Conclude this Chess match as a draw and award participation XP?',
        confirmLabel: isId ? 'Terima Seri' : 'Accept Draw',
        onConfirm: () => finalizeMatch('draw', isId ? 'Seri Disepakati' : 'Agreed Draw')
      });
    });

    container.querySelector('#chess-resign')?.addEventListener('click', () => {
      openConfirmModal({
        title: isId ? 'Menyerah?' : 'Resign Match?',
        message: isId ? 'Serahkan kemenangan pertandingan ini kepada lawan?' : 'Forfeit this game to your opponent?',
        confirmLabel: isId ? 'Menyerah' : 'Resign',
        danger: true,
        onConfirm: () => finalizeMatch(
          state.opponentMode === 'bot' ? 'won_b' : (state.turn === 'w' ? 'won_b' : 'won_w'),
          isId ? 'Menyerah' : 'Resignation'
        )
      });
    });

    container.querySelector('#chess-restart')?.addEventListener('click', () => initMatch(state.opponentMode));
    container.querySelector('#chess-new-match')?.addEventListener('click', () => initMatch(state.opponentMode));
  };

  initMatch(initialMode);

  timerInterval = window.setInterval(() => {
    if (!state || state.status !== 'playing') return;
    state.clocks[state.turn] = Math.max(0, state.clocks[state.turn] - 1);
    const wEl = container.querySelector('#chess-clock-w');
    const bEl = container.querySelector('#chess-clock-b');
    if (wEl) wEl.textContent = formatTime(state.clocks.w);
    if (bEl) bEl.textContent = formatTime(state.clocks.b);

    if (state.clocks[state.turn] === 0) {
      finalizeMatch(state.turn === 'w' ? 'won_b' : 'won_w', 'Time Flagged');
    }
  }, 1000);

  return () => {
    clearTimers();
    window.clearInterval(timerInterval);
  };
}
