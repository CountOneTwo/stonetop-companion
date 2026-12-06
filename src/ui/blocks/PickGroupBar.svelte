<!--
  The count above boxes that are one "pick 2–3" (the Initiates of Danu, decided 2026-12-06): as on a
  choice, tap the number you settle on; once that many are marked, the rest fold away.
-->
<script lang="ts">
  import type { PickGroup } from '../../core/sheet'
  import { t } from '../../texts/texts'
  import { useSheet } from './sheetContext'

  let { group }: { group: PickGroup } = $props()
  const sheet = useSheet()
  const range = $derived(
    group.minimumPick !== undefined && group.minimumPick !== group.pick ? t('sheet.pickRange', { from: group.minimumPick, to: group.pick }) : t('sheet.pick', { count: group.pick }),
  )
</script>

<p class="bar">
  {#if group.counts.length && !sheet.readonly}
    <span>{t('sheet.pickWord')}</span>
    {#each group.counts as n (n)}
      <button
        type="button"
        class:chosen={n === group.count}
        aria-pressed={n === group.count}
        aria-label={t('sheet.pickCount', { count: n })}
        title={t('sheet.pickCount', { count: n })}
        onclick={() => sheet.set(group.reference, n === group.pick ? undefined : n)}>{n}</button
      >
    {/each}
  {:else}
    <span>{range}</span>
  {/if}
  <span class="picked" class:done={group.picked >= group.count}>{group.picked}/{group.count}</span>
</p>

<style>
  .bar {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    margin: var(--space-3) 0 0;
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  button {
    font: inherit;
    min-width: 1.6rem;
    padding: 1px 0;
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: var(--color-ink);
    cursor: pointer;
  }
  button.chosen {
    background: var(--color-accent);
    border-color: var(--color-accent);
    color: var(--color-on-accent);
  }
  .picked {
    margin-left: var(--space-2);
  }
  .picked.done {
    color: var(--color-good);
  }
</style>
