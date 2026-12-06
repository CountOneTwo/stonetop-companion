<!--
  What can be done with a saved report (ACCURACY.md 4): open it as a pre-filled GitHub issue (marks it
  sent), copy it as text, and in the list also mark it open again or delete it.
-->
<script lang="ts">
  import type { ContentReport } from '../../core/reports'
  import { t } from '../../texts/texts'
  import { reports } from '../reports.svelte'

  let { report, inList = false }: { report: ContentReport; inList?: boolean } = $props()
  let copied = $state<boolean | undefined>()

  async function copy() {
    copied = await reports.copy(report)
  }
  function remove() {
    if (confirm(t('report.deleteConfirm'))) reports.remove(report.id)
  }
</script>

<div class="actions">
  <button type="button" class="main" onclick={() => reports.sendAsIssue(report)}>{t('report.asIssue')}</button>
  <button type="button" onclick={copy}>{copied === true ? t('report.copied') : copied === false ? t('report.copyFailed') : t('report.copy')}</button>
  {#if inList}
    {#if report.status === 'sent'}
      <button type="button" onclick={() => reports.mark(report.id, 'open')}>{t('report.markOpen')}</button>
    {:else}
      <button type="button" onclick={() => reports.mark(report.id, 'sent')}>{t('report.markSent')}</button>
    {/if}
    <button type="button" class="delete" onclick={remove}>{t('report.delete')}</button>
  {/if}
</div>
{#if !inList}<p class="small">{t('report.issueNote')}</p>{/if}

<style>
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
  }
  button {
    font: inherit;
    font-size: var(--font-size-small);
    padding: var(--space-1) var(--space-2);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: var(--color-ink);
    cursor: pointer;
  }
  .main {
    border-color: var(--color-accent);
    color: var(--color-accent);
    font-weight: 600;
  }
  .delete {
    color: var(--color-bad);
  }
  .small {
    font-size: var(--font-size-small);
    color: var(--color-muted);
    margin: var(--space-1) 0 0;
  }
</style>
