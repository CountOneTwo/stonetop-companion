<!--
  Blocks taken out of their entry for an aspect tab (Sheet, Story, Gear). In the book a heading
  says what a list is for; here each choice or list gets its own label instead (once for a run of
  lines with the same label, like the four Appearance lines).
-->
<script lang="ts">
  import type { Block } from '../../core/model'
  import BlockView from './BlockView.svelte'
  import BookText from './BookText.svelte'

  let { blocks, entryId }: { blocks: Block[]; entryId: string } = $props()

  /** The label shown above a block, unless the block before it has the same one. */
  function labelOf(block: Block, index: number) {
    const label = block.type === 'choice' || block.type === 'repeat' ? block.label : undefined
    const before = blocks[index - 1]
    const labelBefore = before && (before.type === 'choice' || before.type === 'repeat') ? before.label : undefined
    return label && label.en !== labelBefore?.en ? label : undefined
  }
</script>

{#each blocks as block, index (block.id)}
  {@const label = labelOf(block, index)}
  {#if label}<h4><BookText text={label} /></h4>{/if}
  <BlockView {block} {entryId} />
{/each}

<style>
  /* Headings in ink; brown is for things to tap (step 10.6). */
  h4 {
    margin: var(--space-3) 0 0;
    color: var(--color-ink);
  }
</style>
