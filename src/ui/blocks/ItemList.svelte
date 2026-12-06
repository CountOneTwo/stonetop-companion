<!--
  The Inventory's items, compact (decided 2026-12-06): one line per item instead of a card, its ◇ (or
  □) first, then its name and tags, then its uses (○) on the same line where they fit; in parallel
  columns where the screen has room. Small items have short names, so they get narrower columns.
-->
<script lang="ts">
  import type { Entry, ItemBlock } from '../../core/model'
  import BlockView from './BlockView.svelte'
  import ItemView from './ItemView.svelte'

  let { entries }: { entries: Entry[] } = $props()
  /** The ○ printed in the text, where the item has a row of them to tick: shown once, tickable. */
  function withoutCircles(block: ItemBlock, entry: Entry): ItemBlock {
    if (!block.details || !entry.blocks.some((b) => b.type === 'track')) return block
    const strip = (text: string) => text.replace(/○+\s?/g, '').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')')
    return { ...block, details: { en: strip(block.details.en), ...(block.details.de ? { de: strip(block.details.de) } : {}) } }
  }
  const small = $derived(entries.every((e) => e.blocks.some((b) => b.type === 'item' && b.small)))
</script>

<ul class="items" class:small>
  {#each entries as entry (entry.id)}
    <li id={entry.id}>
      {#each entry.blocks as block (block.id)}
        {#if block.type === 'item'}
          <ItemView block={withoutCircles(block, entry)} entryId={entry.id} name={entry.name} />
        {:else}
          <span class="extra"><BlockView {block} entryId={entry.id} /></span>
        {/if}
      {/each}
    </li>
  {/each}
</ul>

<style>
  .items {
    list-style: none;
    padding: 0;
    margin: var(--space-2) 0;
    columns: 18rem;
    column-gap: var(--space-5, 1.5rem);
  }
  .items.small {
    columns: 9rem;
  }
  li {
    break-inside: avoid;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0 var(--space-2);
    padding: 2px 0;
    border-bottom: 1px dotted var(--color-line);
  }
  /* Uses (○) on the item's line, without their own label and spacing. */
  .extra :global(.track) {
    margin: 0;
  }
  .extra :global(.track .label) {
    display: none;
  }
</style>
