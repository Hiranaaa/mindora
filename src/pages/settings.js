import { openConfirmModal } from '../components/modal.js';
import { showToast } from '../components/toast.js';
import { ensureGuestProfile } from '../services/guest.js';
import { getLanguage, setLanguage, t } from '../services/i18n.js';
import { getPwaInstallState, onPwaStateChange, promptPwaInstall, refreshOfflineCacheCount, syncOfflineCache } from '../services/pwa.js';
import { getSettings, resetAllLocalProgress, saveSettings } from '../services/storage.js';
import { escapeHtml, iconSvg } from '../utils/helpers.js';
import { navigateTo } from '../utils/router.js';

export function renderSettingsPage({ onReset, onThemeChange, onLanguageChange } = {}) {
  const settings = getSettings();
  const profile = ensureGuestProfile();
  const isDark = settings.theme === 'dark';
  const lang = getLanguage();
  const pwa = getPwaInstallState();

  const toggleRow = (key, title, desc, checked, extraAttr = '') => `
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
        ${extraAttr}
      >
        <span class="switch-btn__thumb"></span>
      </button>
    </div>
  `;

  const html = `
    <section aria-labelledby="settings-heading" style="max-width:820px;margin-inline:auto;">
      <div class="section-header" style="margin-bottom:var(--space-6);">
        <div class="section-header__copy">
          <span class="eyebrow">${escapeHtml(t('settings.kicker'))}</span>
          <h1 id="settings-heading" class="section-h2" style="font-size:clamp(1.75rem,3vw,2.3rem);">${escapeHtml(t('settings.title'))}</h1>
          <p class="section-subtitle">
            ${escapeHtml(t('settings.subtitle', { name: profile.username }))}
          </p>
        </div>
      </div>

      <div class="settings-list">
        <div class="setting-row">
          <div>
            <strong style="display:block;font-family:var(--font-display);">${escapeHtml(t('settings.langTitle'))}</strong>
            <span style="font-size:0.875rem;color:var(--ink-secondary);">${escapeHtml(t('settings.langDesc'))}</span>
          </div>
          <div class="lang-segmented" role="group" aria-label="${escapeHtml(t('lang.label'))}">
            <button type="button" class="btn btn--sm ${lang === 'en' ? 'btn--primary' : 'btn--secondary'}" data-pick-lang="en" aria-pressed="${lang === 'en' ? 'true' : 'false'}">EN · English</button>
            <button type="button" class="btn btn--sm ${lang === 'id' ? 'btn--primary' : 'btn--secondary'}" data-pick-lang="id" aria-pressed="${lang === 'id' ? 'true' : 'false'}">ID · Indonesia</button>
          </div>
        </div>

        ${toggleRow('theme', t('settings.themeTitle'), t('settings.themeDesc'), isDark, 'id="settings-theme-switch"')}
        ${toggleRow('soundEnabled', t('settings.soundTitle'), t('settings.soundDesc'), settings.soundEnabled)}
        ${toggleRow('reducedMotion', t('settings.motionTitle'), t('settings.motionDesc'), settings.reducedMotion)}
        ${toggleRow('highContrastBoards', t('settings.contrastTitle'), t('settings.contrastDesc'), settings.highContrastBoards)}
        ${toggleRow('confirmExit', t('settings.exitTitle'), t('settings.exitDesc'), settings.confirmExit)}

        <div class="setting-row">
          <div>
            <strong style="display:block;font-family:var(--font-display);">${escapeHtml(t('settings.pwaTitle'))}</strong>
            <span style="font-size:0.875rem;color:var(--ink-secondary);">${escapeHtml(t('settings.pwaDesc'))}</span>
          </div>
          <button
            type="button"
            class="btn ${pwa.installed ? 'btn--secondary' : 'btn--primary'} btn--sm"
            id="settings-pwa-install-btn"
            ${pwa.installed ? 'disabled' : ''}
          >
            ${iconSvg(pwa.installed ? 'check' : 'download', 15)}
            <span>${escapeHtml(pwa.installed ? t('settings.pwaInstalled') : t('settings.pwaBtn'))}</span>
          </button>
        </div>

        <div class="setting-row">
          <div>
            <strong style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-family:var(--font-display);">
              <span>${escapeHtml(t('settings.offlineTitle'))}</span>
              <span class="badge ${pwa.offlineReady ? 'badge--teal' : 'badge--neutral'}" id="settings-offline-badge">
                ${escapeHtml(pwa.offlineReady ? `✓ ${t('settings.offlineReady')}${pwa.cachedCount ? ` (${pwa.cachedCount})` : ''}` : t('settings.offlinePending'))}
              </span>
            </strong>
            <span style="font-size:0.875rem;color:var(--ink-secondary);">
              ${escapeHtml(t('settings.offlineDesc'))}
            </span>
          </div>
          <button type="button" class="btn btn--secondary btn--sm" id="settings-offline-sync-btn">
            ${iconSvg('refresh', 15)}
            <span>${escapeHtml(t('settings.offlineSyncBtn'))}</span>
          </button>
        </div>

        <div class="setting-row" style="border-color:var(--status-danger);background-color:var(--status-danger-soft);">
          <div>
            <strong style="display:block;font-family:var(--font-display);color:var(--status-danger);">${escapeHtml(t('settings.resetTitle'))}</strong>
            <span style="font-size:0.875rem;color:var(--ink-secondary);">
              ${escapeHtml(t('settings.resetDesc'))}
            </span>
          </div>
          <button type="button" class="btn btn--danger" id="settings-reset-btn">
            ${iconSvg('alert', 16)}
            <span>${escapeHtml(t('settings.resetBtn'))}</span>
          </button>
        </div>
      </div>
    </section>
  `;

  return {
    html,
    onMount(container) {
      const offlineBadge = container.querySelector('#settings-offline-badge');
      const syncOfflineBadge = (state) => {
        if (!offlineBadge) return;
        const ready = Boolean(state?.offlineReady);
        offlineBadge.className = `badge ${ready ? 'badge--teal' : 'badge--neutral'}`;
        offlineBadge.textContent = ready
          ? `✓ ${t('settings.offlineReady')}${state.cachedCount ? ` (${state.cachedCount})` : ''}`
          : t('settings.offlinePending');
      };
      const unsubscribePwa = onPwaStateChange(syncOfflineBadge);
      refreshOfflineCacheCount().then(() => syncOfflineBadge(getPwaInstallState()));

      container.querySelectorAll('[data-pick-lang]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const picked = btn.getAttribute('data-pick-lang');
          setLanguage(picked);
          showToast({
            message: picked === 'id' ? t('lang.switchedToId') : t('lang.switchedToEn'),
            type: 'info'
          });
          if (typeof onLanguageChange === 'function') onLanguageChange(picked);
          else navigateTo('/settings');
        });
      });

      container.querySelectorAll('[data-setting-key]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const key = btn.getAttribute('data-setting-key');
          const nextVal = btn.getAttribute('aria-checked') !== 'true';
          btn.setAttribute('aria-checked', nextVal ? 'true' : 'false');
          if (key === 'theme') {
            saveSettings({ theme: nextVal ? 'dark' : 'light' });
            if (typeof onThemeChange === 'function') onThemeChange();
            showToast({
              message: nextVal ? 'Switched to Midnight Console (Dark Mode).' : 'Switched to Playground Pop (Light Mode).',
              type: 'info'
            });
            return;
          }
          saveSettings({ [key]: nextVal });
          showToast({ message: lang === 'id' ? 'Pengaturan tersimpan.' : 'Preference saved.', type: 'info' });
        });
      });

      container.querySelector('#settings-pwa-install-btn')?.addEventListener('click', async (e) => {
        const res = await promptPwaInstall();
        showToast({ message: res.message, type: res.outcome === 'accepted' ? 'success' : 'info', duration: 4200 });
        if (res.outcome === 'accepted' || res.outcome === 'already-installed') {
          const btn = e.currentTarget;
          btn.disabled = true;
          btn.className = 'btn btn--secondary btn--sm';
          btn.innerHTML = `${iconSvg('check', 15)}<span>${escapeHtml(t('settings.pwaInstalled'))}</span>`;
        }
      });

      container.querySelector('#settings-offline-sync-btn')?.addEventListener('click', async (e) => {
        const btn = e.currentTarget;
        btn.disabled = true;
        const res = await syncOfflineCache();
        syncOfflineBadge(getPwaInstallState());
        showToast({ message: res.message, type: res.ok ? 'success' : 'info', duration: 4200 });
        btn.disabled = false;
      });

      container.querySelector('#settings-reset-btn')?.addEventListener('click', () => {
        openConfirmModal({
          title: lang === 'id' ? 'Reset Semua Data Lokal?' : 'Reset All Local Progress?',
          message: lang === 'id'
            ? 'Semua XP, riwayat game, level yang terbuka, streak, dan pencapaian akan dihapus dari browser ini.'
            : 'This removes your Guest XP, match history, unlocked game levels, streak, and achievements from this browser permanently.',
          confirmLabel: lang === 'id' ? 'Ya, Reset Semua' : 'Yes, Reset Everything',
          cancelLabel: lang === 'id' ? 'Batal' : 'Cancel',
          danger: true,
          onConfirm: () => {
            resetAllLocalProgress();
            ensureGuestProfile();
            showToast({
              message: lang === 'id' ? 'Data lokal berhasil direset.' : 'Local progress reset. Fresh Guest session created.',
              type: 'success'
            });
            if (typeof onReset === 'function') onReset();
            navigateTo('/');
          }
        });
      });

      return () => {
        unsubscribePwa();
      };
    }
  };
}
