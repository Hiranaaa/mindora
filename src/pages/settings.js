import { openConfirmModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { ensureGuestProfile } from '../services/guest.js';
import { getSettings, resetAllLocalProgress, saveSettings } from '../services/storage.js';
import { escapeHtml, iconSvg } from '../utils/helpers.js';
import { navigateTo } from '../utils/router.js';

export function renderSettingsPage({ onReset } = {}) {
  const settings = getSettings();
  const profile = ensureGuestProfile();

  const toggleRow = (key, title, desc, checked) => `
    <div class="setting-row">
      <div>
        <strong style="display:block;font-family:var(--font-display);">${escapeHtml(title)}</strong>
        <span style="font-size:0.875rem;color:var(--ink-secondary);">${escapeHtml(desc)}</span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked="${checked ? 'true' : 'false'}"
        aria-label="${escapeHtml(title)}"
        class="switch-btn"
        data-setting-key="${escapeHtml(key)}"
      >
        <span class="switch-btn__thumb"></span>
      </button>
    </div>
  `;

  const html = `
    <section aria-labelledby="settings-heading">
      <div class="section-header" style="margin-bottom:var(--space-6);">
        <div class="section-header__copy">
          <span class="eyebrow">Preferences &amp; Storage</span>
          <h1 id="settings-heading" class="section-h2" style="font-size:clamp(1.75rem,3vw,2.4rem);">Settings</h1>
          <p class="section-subtitle">
            Customize motion, board contrast, gameplay confirmations, and local storage data for <strong>${escapeHtml(profile.username)}</strong>.
          </p>
        </div>
      </div>

      <div class="settings-list">
        ${toggleRow('soundEnabled', 'Tactile Audio Feedback', 'Enable subtle Web Audio clicks and completion cues during gameplay.', settings.soundEnabled)}
        ${toggleRow('reducedMotion', 'Reduced Motion', 'Minimize transition movement across cards, buttons, and overlays.', settings.reducedMotion)}
        ${toggleRow('highContrastBoards', 'High-Contrast Board Borders', 'Strengthen border and ink contrast on Chess, Sudoku, and Ludo grids.', settings.highContrastBoards)}
        ${toggleRow('confirmExit', 'Confirm Leaving Active Games', 'Prompt before exiting an active match from the gameplay top bar.', settings.confirmExit)}

        <div class="setting-row" style="border-color:var(--status-danger);background-color:var(--status-danger-soft);">
          <div>
            <strong style="display:block;font-family:var(--font-display);color:var(--status-danger);">Reset Local Progress</strong>
            <span style="font-size:0.875rem;color:var(--ink-secondary);">
              Clears local XP, stats, game history, achievements, and generates a fresh Guest ID.
            </span>
          </div>
          <button type="button" class="btn btn--danger" id="settings-reset-btn">
            ${iconSvg('alert', 16)}
            <span>Reset Data</span>
          </button>
        </div>
      </div>
    </section>
  `;

  return {
    html,
    onMount(container) {
      container.querySelectorAll('[data-setting-key]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const key = btn.getAttribute('data-setting-key');
          const nextVal = btn.getAttribute('aria-checked') !== 'true';
          btn.setAttribute('aria-checked', nextVal ? 'true' : 'false');
          saveSettings({ [key]: nextVal });
          showToast({ message: 'Preference saved.', type: 'info' });
        });
      });

      container.querySelector('#settings-reset-btn')?.addEventListener('click', () => {
        openConfirmModal({
          title: 'Reset All Local Progress?',
          message: 'This removes your Guest XP, match history, streak, and unlocked achievements from this browser permanently.',
          confirmLabel: 'Yes, Reset Everything',
          danger: true,
          onConfirm: () => {
            resetAllLocalProgress();
            ensureGuestProfile();
            showToast({ message: 'Local progress reset. Fresh Guest session created.', type: 'success' });
            if (typeof onReset === 'function') onReset();
            navigateTo('/');
          }
        });
      });
    }
  };
}
