<!--
  One entry as a card: a move (its box with the name, then its text) or an item (its name and blocks).
  Untaken moves are drawn lighter when `dimUntaken` is set (Moves tab and the playbook's move list on a character, INTERFACE.md A2).
-->
<script lang="ts">
  import type { CheckboxBlock, Entry } from '../../core/model'
  import { timesTicked, valueReference } from '../../core/sheet'
  import BlockList from './BlockList.svelte'
  import BookText from './BookText.svelte'
  import CheckboxView from './CheckboxView.svelte'
  import { useSheet } from './sheetContext'

  let { entry, dimUntaken = false }: { entry: Entry; dimUntaken?: boolean } = $props()
  const sheet = useSheet()
  // A move's first block is the box that says it's taken; its label is the move's name.
  const box = $derived(entry.blocks[0]?.type === 'checkbox' ? (entry.blocks[0] as CheckboxBlock) : undefined)
  const taken = $derived(box ? timesTicked(sheet.values[valueReference(entry.id, box.id)], box.startsChecked) > 0 : true)
  const rest = $derived(box ? entry.blocks.slice(1) : entry.blocks)
</script>

<article class="card" class:dim={dimUntaken && !taken} id={entry.id}>
  {#if box}
    <CheckboxView block={box} entryId={entry.id} big />
  {:else}
    <h4><BookText text={entry.name} /></h4>
  {/if}
  <div class="body"><BlockList blocks={rest} entryId={entry.id} /></div>
</article>

<style>
  .card {
    background: var(--color-card);
    border: 1px solid var(--color-line);
    border-radius: var(--radius);
    padding: var(--space-1) var(--space-3) var(--space-2);
  }
  .dim {
    opacity: 0.55;
  }
  h4 {
    margin: var(--space-2) 0 0;
    color: var(--color-accent);
  }
  .body :global(p) {
    margin: var(--space-1) 0;
  }
</style>
