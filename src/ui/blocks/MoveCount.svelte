<!--
  The move count of the open character (step 8.1): a red warning when more of the playbook's moves are
  taken than the level allows, a quiet note when moves are still to pick ("1 move left to pick, from
  your playbook or an insert"). Nothing while all is fine, or without a character, or in guided creation.
-->
<script lang="ts">
  import type { Entry } from '../../core/model'
  import { moveCountWarnings, movesLeft } from '../../core/levelUp'
  import { entriesTagged } from '../../content/library'
  import { t } from '../../texts/texts'
  import RuleWarnings from './RuleWarnings.svelte'
  import { useSheet } from './sheetContext'

  const sheet = useSheet()
  const playbook = $derived(sheet.playbookId && !sheet.creating ? sheet.entry(sheet.playbookId) : undefined)
  const warnings = $derived(playbook ? moveCountWarnings(playbook, sheet.values, sheet.entry) : [])
  const left = $derived.by(() => {
    if (!playbook || warnings.length) return 0
    const inserts = (sheet.insertIds ?? []).map((id) => sheet.entry(id)).filter((e): e is Entry => !!e)
    return movesLeft(playbook, inserts, sheet.values, sheet.entry, new Set(entriesTagged('follower-move').map((m) => m.name.en)))
  })
</script>

<RuleWarnings {warnings} />
{#if left > 0}
  <p class="left" role="status">{left === 1 ? t('rules.movesLeft') : t('rules.movesLeftMany', { count: left })}</p>
{/if}

<style>
  .left {
    margin: 0 0 var(--space-1);
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
</style>
