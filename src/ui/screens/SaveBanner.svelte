<!--
  Something wasn't saved (code review 2026-12-09, finding 6), or something went wrong in the background
  (finding 5): a bar at the bottom of every screen until dismissed. What is on screen is still there,
  so the user can try again or copy it. Above it, when a new version of the app is ready or another tab
  changed the database (finding 12): a bar with Reload.
-->
<script lang="ts">
  import { t } from '../../texts/texts'
  import { dismissSaveProblem, saveStatus } from '../saveStatus.svelte'
  import { appUpdate, dismissUpdate, reloadForUpdate } from '../appUpdate.svelte'
</script>

<div class="bottom-bars">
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
