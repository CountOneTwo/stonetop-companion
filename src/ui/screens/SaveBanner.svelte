<!--
  Something wasn't saved (code review 2026-12-09, finding 6), or something went wrong in the background
  (finding 5): a bar at the bottom of every screen until dismissed. What is on screen is still there,
  so the user can try again or copy it. Above it, when a new version of the app is ready or another tab
  changed the database (finding 12): a bar with Reload. After an import that merged (Phase 11.2): what the
  GM changed on your character ("GM: HP 14 → 9"), and values both sides changed, with "Use mine".
-->
<script lang="ts">
  import { t } from '../../texts/texts'
  import { dismissSaveProblem, saveStatus } from '../saveStatus.svelte'
  import { appUpdate, dismissUpdate, reloadForUpdate } from '../appUpdate.svelte'
  import { valueLabel } from '../../core/changeLabels'
  import { dismissMergeNotice, mergeNotice, useMine } from '../merging.svelte'
  import { driveAuth } from '../../drive/driveAuth.svelte'
  import { driveSync } from '../driveSync.svelte'
  import { GoogleAuthError } from '../../drive/google'
  let usingMine = $state(false)

  // Drive sync needs one tap after Google's hour (Phase 12; the user's decision: a clear message, no
  // hidden renewal). Hidden with ✕ until the app is next opened; the chips still say it.
  let driveLater = $state(false)
  let driveError = $state('')
  async function reconnectDrive() {
    driveError = ''
    try {
      await driveAuth.connect()
      driveSync.syncAll()
    } catch (e) {
      driveError = e instanceof GoogleAuthError && e.reason === 'popup_failed_to_open' ? t('drive.error.popup') : e instanceof GoogleAuthError && e.reason === 'popup_closed' ? t('drive.error.cancelled') : t('drive.error.other')
    }
  }
</script>

<div class="bottom-bars">
{#if driveSync.linked.length && driveAuth.needsReconnect && !driveLater}
  <div class="save-banner update-banner" role="status">
    <p>
      <strong>{t('drive.bar.title')}</strong>
      <span class="hint">{driveError || t('drive.bar.hint')}</span>
    </p>
    <button type="button" class="primary" onclick={() => void reconnectDrive()}>{t('drive.bar.reconnect')}</button>
    <button type="button" class="dismiss" aria-label={t('update.later')} title={t('update.later')} onclick={() => (driveLater = true)}>✕</button>
  </div>
{/if}
{#if (appUpdate.ready || appUpdate.database) && !appUpdate.dismissed}
  <div class="save-banner update-banner" role="status">
    <p>
      <strong>{appUpdate.database ? t('update.database') : t('update.ready')}</strong>
      <span class="hint">{appUpdate.database ? t('update.databaseHint') : t('update.readyHint')}</span>
    </p>
    <button type="button" class="primary" onclick={() => void reloadForUpdate()}>{t('update.reload')}</button>
    <button type="button" class="dismiss" aria-label={t('update.later')} title={t('update.later')} onclick={dismissUpdate}>✕</button>
  </div>
{/if}
{#if mergeNotice.gm.length}
  <div class="save-banner update-banner" role="status">
    <p>
      <strong>{t('merge.gmTitle')}</strong>
      {#each mergeNotice.gm.slice(0, 6) as line, i (i)}<span class="hint">{line}</span>{/each}
      {#if mergeNotice.gm.length > 6}<span class="detail">{t('merge.more', { count: mergeNotice.gm.length - 6 })}</span>{/if}
    </p>
    {#if !mergeNotice.clashes.length}<button type="button" class="dismiss" aria-label={t('save.dismiss')} title={t('save.dismiss')} onclick={dismissMergeNotice}>✕</button>{/if}
  </div>
{/if}
{#if mergeNotice.clashes.length}
  <div class="save-banner update-banner" role="status">
    <p>
      <strong>{t('merge.clashTitle', { count: mergeNotice.clashes.length })}</strong>
      {#each mergeNotice.clashes.slice(0, 4) as clash, i (i)}<span class="hint">{t('merge.clashLine', { what: clash.label, kept: valueLabel(clash.kept), mine: valueLabel(clash.mine) })}</span>{/each}
      {#if mergeNotice.clashes.length > 4}<span class="detail">{t('merge.more', { count: mergeNotice.clashes.length - 4 })}</span>{/if}
    </p>
    <button type="button" class="primary" disabled={usingMine} onclick={async () => { usingMine = true; try { await useMine() } finally { usingMine = false } }}>{t('merge.useMine')}</button>
    <button type="button" class="dismiss" aria-label={t('merge.keepFile')} title={t('merge.keepFile')} onclick={dismissMergeNotice}>✕</button>
  </div>
{/if}
{#if saveStatus.problem}
  {@const problem = saveStatus.problem}
  <div class="save-banner" role="alert">
    <p>
      <strong>{problem.what === 'unexpected' ? t('save.unexpected') : t('save.failed', { what: t(`save.what.${problem.what}`) })}</strong>
      <span class="hint">{problem.what === 'unexpected' ? t('save.unexpectedHint') : t('save.failedHint')}</span>
      <span class="detail">{problem.error}</span>
    </p>
    <button type="button" class="dismiss" aria-label={t('save.dismiss')} title={t('save.dismiss')} onclick={dismissSaveProblem}>✕</button>
  </div>
{/if}
</div>

<style>
  .bottom-bars {
    position: fixed;
    left: var(--space-3);
    right: var(--space-3);
    bottom: calc(var(--space-3) + env(safe-area-inset-bottom));
    z-index: 50;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    pointer-events: none;
  }
  .save-banner {
    pointer-events: auto;
    width: 100%;
    box-sizing: border-box;
    display: flex;
    gap: var(--space-2);
    align-items: flex-start;
    background: var(--color-card);
    border: 1px solid var(--color-warning);
    border-left-width: 4px;
    border-radius: var(--radius);
    padding: var(--space-2) var(--space-3);
    box-shadow: 0 2px 10px rgb(0 0 0 / 0.2);
    max-width: 40rem;
    margin: 0 auto;
  }
  .update-banner {
    border-color: var(--color-accent);
    align-items: center;
  }
  .primary {
    flex: none;
    background: var(--color-accent);
    color: var(--color-on-accent);
    border: 1px solid var(--color-accent);
  }
  p {
    margin: 0;
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .hint {
    font-size: var(--font-size-small);
  }
  .detail {
    color: var(--color-muted);
    font-size: var(--font-size-small);
    overflow-wrap: anywhere;
  }
  .dismiss {
    flex: none;
  }
</style>
