<!--
  Death's Door (decided 2026-12-06, the user): the move's text, with its 🎲 roll +nothing on a
  character (BlockList draws it where the sheet can be changed), and what of the character's own
  changes it (a taken move, the background), each with the text that says how.
-->
<script lang="ts">
  import { allEntries, getEntry } from '../../content/library'
  import { deathsDoorId, deathsDoorMoves, deathsDoorTwists } from '../../core/deathsDoor'
  import type { BlockValue, Entry } from '../../core/model'
  import { t } from '../../texts/texts'
  import BlockList from './BlockList.svelte'
  import BookText from './BookText.svelte'

  let { playbook, values }: { playbook: Entry; values: Record<string, BlockValue> } = $props()
  const move = getEntry(deathsDoorId)
  const moves = deathsDoorMoves(allEntries())
  const twists = $derived(deathsDoorTwists(playbook, values, moves))
</script>

{#if move}
  <BlockList blocks={move.blocks} entryId={move.id} />
  {#if twists.length}
    <div class="twists">
      <p class="label">{t('deathsDoor.yours')}</p>
      {#each twists as twist, i (i)}
        <p><strong><BookText text={twist.name} />:</strong> <BookText text={twist.text} /></p>
      {/each}
    </div>
  {/if}
  <p class="page">{t('finder.bookPage', { book: 'I', page: move.source.type === 'book' ? (move.source.page ?? 0) : 0 })}</p>
{/if}

<style>
  .twists {
    border-left: 3px solid var(--color-accent);
    padding-left: var(--space-2);
    margin-top: var(--space-2);
  }
  .twists p {
    margin: 0 0 var(--space-1);
  }
  .label,
  .page {
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  .page {
    margin: var(--space-1) 0 0;
    text-align: right;
  }
</style>
