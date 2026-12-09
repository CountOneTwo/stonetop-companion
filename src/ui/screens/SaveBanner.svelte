<!--
  Something wasn't saved (code review 2026-12-09, finding 6), or something went wrong in the background
  (finding 5): a bar at the bottom of every screen until dismissed. What is on screen is still there,
  so the user can try again or copy it.
-->
<script lang="ts">
  import { t } from '../../texts/texts'
  import { dismissSaveProblem, saveStatus } from '../saveStatus.svelte'
</script>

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

<style>
  .save-banner {
    position: fixed;
    left: var(--space-3);
    right: var(--space-3);
    bottom: calc(var(--space-3) + env(safe-area-inset-bottom));
    z-index: 50;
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
