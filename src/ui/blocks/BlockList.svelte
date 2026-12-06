<!--
  Draws a list of blocks in book order (DATA_MODEL.md 2). Rule data the book text already says
  (trigger, roll, results, hold, starting moves) isn't drawn. Parts added by the app get a mark.
  A heading followed by a box with the same text (an initiate's name with its box to pick them) is
  drawn once: the box with the name as its heading. A choice's own question or lead-in ("What do the
  folk of Stonetop leave as offerings?", "rites of...") is drawn above it where it adds something
  (choiceLabelsDrawn). `owner`: the name of the option these blocks belong to, if any.
-->
<script lang="ts">
  import type { Block } from '../../core/model'
  import { choiceLabelsDrawn, isDrawnInBookForm } from '../../core/sheet'
  import { t } from '../../texts/texts'
  import BlockView from './BlockView.svelte'
  import BookText from './BookText.svelte'
  import CheckboxView from './CheckboxView.svelte'

  let { blocks, entryId, prefix = '', owner = '' }: { blocks: Block[]; entryId: string; prefix?: string; owner?: string } = $props()
  const drawn = $derived(blocks.filter(isDrawnInBookForm))
  const labelled = $derived(choiceLabelsDrawn(drawn, owner))
  const isNameOfNext = (block: Block, index: number): boolean => {
    const next = drawn[index + 1]
    return block.type === 'text' && block.style === 'heading' && next?.type === 'checkbox' && next.label.en === block.text.en
  }
  const isNamedBox = (index: number): boolean => index > 0 && isNameOfNext(drawn[index - 1], index - 1)
</script>

{#each drawn as block, index (block.id)}
  {#if isNameOfNext(block, index)}
    <!-- drawn with the box after it -->
  {:else if block.type === 'checkbox' && isNamedBox(index) && !block.hidden}
    <div class="named"><CheckboxView {block} {entryId} {prefix} big /></div>
  {:else if block.appExtra}
    <div class="app-extra" title={t('sheet.appExtra')}><BlockView {block} {entryId} {prefix} /></div>
  {:else if !block.hidden}
    {#if block.type === 'choice' && labelled.has(block.id)}<p class="lead"><BookText text={block.label} /></p>{/if}
    <BlockView {block} {entryId} {prefix} />
  {/if}
{/each}

<style>
  .lead {
    margin: var(--space-3) 0 0;
    font-weight: 600;
  }
  .named {
    margin-top: var(--space-4);
  }
  .app-extra {
    border-left: 3px dotted var(--color-good);
    padding-left: var(--space-2);
  }
</style>
