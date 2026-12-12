<!--
  One held arcanum's moves on the Moves tab (decided 2026-12-06, the user): each of its rules as a
  card named by its trigger (2026-12-12), then its named moves like the character's own (taken first, untaken
  greyed out). The hidden side's moves only once revealed (same rule as its card on the Gear tab);
  until then a line says there is more on the hidden side.
-->
<script lang="ts">
  import { arcanumMoves } from '../../../core/arcana'
  import type { Entry, InventoryItem } from '../../../core/model'
  import { getEntry } from '../../../content/library'
  import { t } from '../../../texts/texts'
  import EntryCard from '../../blocks/EntryCard.svelte'
  import MoveList from '../../blocks/MoveList.svelte'
  import { provideHidden } from '../../blocks/hiddenContext'

  let { item, rules, taken, rest, searching }: { item: InventoryItem; rules: Entry[]; taken: Entry[]; rest: Entry[]; searching: boolean } = $props()
  provideHidden(() => (item.revealed ? 'shown' : 'hidden'))
  const more = $derived(arcanumMoves(getEntry(item.entryId)!, !!item.revealed, getEntry).more)
</script>

{#each rules as rule (rule.id)}<div class="rule"><EntryCard entry={rule} part={{ entryId: item.entryId, noteKey: rule.id }} /></div>{/each}
{#if taken.length}<div class="moves"><MoveList entries={taken} headings={false} /></div>{/if}
{#if rest.length}<div class="moves"><MoveList entries={rest} dimUntaken /></div>{/if}
{#if more && !searching}<p class="more">🔒 {t('arcana.moreMoves')}</p>{/if}

<style>
  .rule + .rule {
    margin-top: var(--space-2);
  }
  .moves {
    margin-top: var(--space-2);
  }
  .more {
    color: var(--color-muted);
    font-size: var(--font-size-small);
  }
</style>
