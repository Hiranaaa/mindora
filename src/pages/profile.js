import { getAvatarSvg } from '../components/game-art.js';
import { showToast } from '../components/toast.js';
import { ensureGuestProfile, getLevelProgress, updateGuestProfile } from '../services/guest.js';
import { getAchievements, getHistory, getStats } from '../services/storage.js';
import { ACHIEVEMENTS_LIST, AVATARS } from '../utils/constants.js';
import { getActiveStreak } from '../utils/date-streak.js';
import { escapeHtml, formatNumber, formatRelativeTime, iconSvg } from '../utils/helpers.js';

export function renderProfilePage({ onProfileChange } = {}) {
  const profile = ensureGuestProfile();
  const levelInfo = getLevelProgress(profile);
  const stats = getStats();
  const history = getHistory();
  const unlocked = getAchievements();
  const activeStreak = getActiveStreak(stats);

  const winRate = stats.totalGames > 0
    ? ((stats.wins / stats.totalGames) * 100).toFixed(1)
    : '0.0';

  const avatarGridHtml = AVATARS.map((av) => {
    const selected = av.id === profile.avatarId;
    return `
      <button
        type="button"
        class="avatar-option ${selected ? 'is-selected' : ''}"
        data-pick-avatar="${escapeHtml(av.id)}"
        aria-pressed="${selected ? 'true' : 'false'}"
        title="${escapeHtml(av.name)}"
      >
        ${getAvatarSvg(av.id, 'avatar--md', { eager: true })}
        <span style="font-size:0.74rem;font-weight:700;color:var(--ink-secondary);text-align:center;line-height:1.2;">${escapeHtml(av.name)}</span>
      </button>
    `;
  }).join('');

  const historyHtml = history.length
    ? history.slice(0, 8).map((item) => {
      const badgeClass = item.result === 'win' || item.result === 'complete'
        ? 'badge--success'
        : item.result === 'loss'
          ? 'badge--danger'
          : 'badge--neutral';
      return `
        <div class="history-row">
          <div style="min-width:0;">
            <strong style="display:block;font-family:var(--font-display);font-size:0.95rem;">${escapeHtml(item.gameTitle)}</strong>
            <span style="font-size:0.8rem;color:var(--ink-secondary);">${escapeHtml(item.mode)} &middot; ${formatRelativeTime(item.timestamp)}</span>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
            <span class="badge ${badgeClass}" style="text-transform:capitalize;">${escapeHtml(item.result)}</span>
            <span class="badge badge--navy tabular-nums">+${item.xpEarned} XP</span>
          </div>
        </div>
      `;
    }).join('')
    : `<p style="color:var(--ink-secondary);font-size:0.9rem;">No completed matches yet. Play any game to start building your local match log.</p>`;

  const achievementsHtml = ACHIEVEMENTS_LIST.map((ach) => {
    const isUnlocked = unlocked.some((u) => u.id === ach.id);
    return `
      <div class="achievement-badge ${isUnlocked ? '' : 'is-locked'}">
        <div class="achievement-badge__icon">
          ${iconSvg(isUnlocked ? 'check' : 'trophy', 18)}
        </div>
        <div>
          <strong style="display:block;font-size:0.9rem;">${escapeHtml(ach.title)}</strong>
          <span style="font-size:0.78rem;color:var(--ink-secondary);">${escapeHtml(ach.desc)}</span>
        </div>
      </div>
    `;
  }).join('');

  const html = `
    <section aria-labelledby="profile-heading">
      <div class="notice-banner" style="margin-bottom:var(--space-6);">
        <span class="notice-banner__icon">${iconSvg('info', 18)}</span>
        <p>
          <strong>Private Local Play Pass:</strong> Your display name, mascot avatar, XP, calendar streak, and match log are saved strictly in this browser with zero sign-up or tracking.
        </p>
      </div>

      <div class="bento-card profile-header-card">
        <div class="profile-identity-row">
          <div id="profile-avatar-preview">
            ${getAvatarSvg(profile.avatarId, 'avatar--lg', { eager: true })}
          </div>

          <div style="flex:1 1 280px;display:flex;flex-direction:column;gap:12px;">
            <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">
              <div>
                <span class="eyebrow">Play Pass &middot; #${escapeHtml(profile.id)}</span>
                <h1 id="profile-heading" class="section-h2" style="margin-top:2px;">${escapeHtml(profile.username)}</h1>
              </div>
              <a href="#/settings" class="btn btn--secondary btn--sm">
                ${iconSvg('settings', 16)}
                <span>Settings</span>
              </a>
            </div>

            <form id="profile-name-form" style="display:flex;flex-wrap:wrap;gap:10px;align-items:flex-start;" novalidate>
              <div style="flex:1 1 220px;">
                <label for="profile-username-input" class="sr-only">Display name</label>
                <input
                  id="profile-username-input"
                  type="text"
                  maxlength="18"
                  class="input-control"
                  value="${escapeHtml(profile.username)}"
                  placeholder="Enter display name"
                />
                <p id="profile-name-error" class="field-error" style="min-height:18px;margin-top:4px;" role="alert"></p>
              </div>
              <button type="submit" class="btn btn--primary">Save Name</button>
            </form>

            <div class="xp-bar">
              <div class="xp-bar__meta">
                <span>Level ${levelInfo.level} &middot; ${formatNumber(profile.totalXp || 0)} Total XP</span>
                <span>${levelInfo.current} / ${levelInfo.needed} XP to Lv.${levelInfo.level + 1}</span>
              </div>
              <div class="xp-bar__track">
                <div class="xp-bar__fill" style="width:${levelInfo.pct}%;"></div>
              </div>
            </div>
          </div>
        </div>

        <div style="padding-top:16px;border-top:1.5px solid var(--border-crisp);">
          <p class="eyebrow" style="margin-bottom:12px;">Choose Your Club Portrait</p>
          <div class="avatar-picker-grid">
            ${avatarGridHtml}
          </div>
        </div>
      </div>
    </section>

    <section class="section-block--compact" aria-label="Career Statistics">
      <div class="stats-strip-4">
        <div class="stat-card">
          <span class="stat-card__label">Total Games</span>
          <span class="stat-card__value">${formatNumber(stats.totalGames)}</span>
        </div>
        <div class="stat-card">
          <span class="stat-card__label">Wins</span>
          <span class="stat-card__value">${formatNumber(stats.wins)}</span>
        </div>
        <div class="stat-card">
          <span class="stat-card__label">Win Rate</span>
          <span class="stat-card__value">${winRate}%</span>
        </div>
        <div class="stat-card">
          <span class="stat-card__label">Play Streak</span>
          <span class="stat-card__value">${activeStreak}d</span>
          <span class="stat-card__hint tabular-nums">Best: ${stats.bestStreak || 0}d</span>
        </div>
      </div>
    </section>

    <section class="section-block--compact" aria-label="Activity and Achievements">
      <div class="profile-split">
        <article class="bento-card" style="display:flex;flex-direction:column;gap:14px;">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <h2 class="card-h3">Recent Match Log</h2>
            <span class="badge badge--neutral tabular-nums">${history.length}</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${historyHtml}
          </div>
        </article>

        <article class="bento-card" style="display:flex;flex-direction:column;gap:14px;">
          <div style="display:flex;align-items:center;justify-content:space-between;">
            <h2 class="card-h3">Club Achievements</h2>
            <span class="badge badge--yellow tabular-nums">${unlocked.length} / ${ACHIEVEMENTS_LIST.length}</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${achievementsHtml}
          </div>
        </article>
      </div>
    </section>
  `;

  return {
    html,
    onMount(container) {
      const form = container.querySelector('#profile-name-form');
      const input = container.querySelector('#profile-username-input');
      const errEl = container.querySelector('#profile-name-error');
      const heading = container.querySelector('#profile-heading');
      const avatarPreview = container.querySelector('#profile-avatar-preview');

      form?.addEventListener('submit', (e) => {
        e.preventDefault();
        const res = updateGuestProfile({ username: input?.value });
        if (!res.ok) {
          input?.classList.add('is-error');
          if (errEl) errEl.textContent = res.error;
          return;
        }
        input?.classList.remove('is-error');
        if (errEl) errEl.textContent = '';
        if (heading) heading.textContent = res.profile.username;
        showToast({ message: `Display name updated to ${res.profile.username}`, type: 'success' });
        if (res.newlyUnlocked) {
          showToast({ message: `Achievement unlocked: ${res.newlyUnlocked.title}`, type: 'info' });
        }
        if (typeof onProfileChange === 'function') onProfileChange(res.profile);
      });

      container.querySelectorAll('[data-pick-avatar]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const avatarId = btn.getAttribute('data-pick-avatar');
          const res = updateGuestProfile({ avatarId });
          if (!res.ok) return;

          container.querySelectorAll('[data-pick-avatar]').forEach((b) => {
            const active = b === btn;
            b.classList.toggle('is-selected', active);
            b.setAttribute('aria-pressed', active ? 'true' : 'false');
          });

          if (avatarPreview) avatarPreview.innerHTML = getAvatarSvg(avatarId, 'avatar--lg');
          showToast({ message: 'Club portrait updated!', type: 'success' });
          if (typeof onProfileChange === 'function') onProfileChange(res.profile);
        });
      });
    }
  };
}
