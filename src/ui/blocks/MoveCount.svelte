<!--
  The move count of the open character (step 8.1): a red warning when more of the playbook's moves are
  taken than the level allows, a quiet note when moves are still to pick ("1 move left to pick, from
  your playbook or an insert"). Nothing while all is fine, or without a character, or in guided creation.
  `compact` (Moves tab, step 10.1): one short chip in the filter line ("⚠ 8 moves, level 4 allows 7")
  that unfolds the full text under the line.
-->
<script lang="ts">
  import type { Entry } from '../../core/model'
  import { moveCountWarnings, movesLeft } from '../../core/levelUp'
  import { entriesTagged } from '../../content/library'
  import { t } from '../../texts/texts'
  import RuleWarnings from './RuleWarnings.svelte'
  import { useSheet } from './sheetContext'

  let { compact = false }: { compact?: boolean } = $props()
  const sheet = useSheet()
  const playbook = $derived(sheet.playbookId && !sheet.creating ? sheet.entry(sheet.playbookId) : undefined)
  const warnings = $derived(playbook ? moveCountWarnings(playbook, sheet.values, sheet.entry) : [])
  const left = $derived.by(() => {
    if (!playbook || warnings.length) return 0
    const inserts = (sheet.insertIds ?? []).map((id) => sheet.entry(id)).filter((e): e is Entry => !!e)
    return movesLeft(playbook, inserts, sheet.values, sheet.entry, new Set(entriesTagged('follower-move').map((m) => m.name.en)))
  })
  let open = $state(false)
  const short = $derived(
    warnings[0]
      ? `⚠ ${t('rules.tooManyMovesShort', { count: warnings[0].count ?? 0, level: warnings[0].level ?? '', maximum: warnings[0].maximum ?? '' })}`
      : left === 1
        ? t('rules.movesLeftShort')
        : t('rules.movesLeftManyShort', { count: left }),
  )
</script>

{#if compact}
  {#if warnings.length || left > 0}
    <button type="button" class="count" class:bad={warnings.length > 0} aria-expanded={open} onclick={() => (open = !open)}>
      {short} <span class="caret" aria-hidden="true">{open ? '▴' : '▾'}</span>
    </button>
    {#if open}
      <div class="unfolded">
        <RuleWarnings {warnings} />
        {#if warnings.length}<p class="left">{t('rules.hint')}</p>{/if}
        {#if left > 0}<p class="left" role="status">{left === 1 ? t('rules.movesLeft') : t('rules.movesLeftMany', { count: left })}</p>{/if}
      </div>
    {/if}
  {/if}
{:else}
  <RuleWarnings {warnings} />
  {#if left > 0}
    <p class="left" role="status">{left === 1 ? t('rules.movesLeft') : t('rules.movesLeftMany', { count: left })}</p>
  {/if}
{/if}

<style>
  .left {
    margin: 0 0 var(--space-1);
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  .count {
    font: inherit;
    font-size: var(--font-size-small);
    min-height: 2rem;
    padding: 2px var(--space-2);
    border: 1px solid var(--color-line);
    border-radius: 1rem;
    background: var(--color-card);
    color: var(--color-muted);
    cursor: pointer;
    text-align: left;
  }
  .count.bad {
    color: var(--color-bad);
    border-color: var(--color-bad);
  }
  .caret {
    color: var(--color-muted);
  }
  .unfolded {
    flex-basis: 100%;
    padding: var(--space-1) var(--space-2);
    border-left: 2px solid var(--color-line);
  }
</style>
