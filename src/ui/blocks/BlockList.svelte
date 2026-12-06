<!--
  Draws a list of blocks in book order (DATA_MODEL.md 2). Rule data the book text already says
  (trigger, roll, results, hold, starting moves) isn't drawn. Parts added by the app get a mark.
-->
<script lang="ts">
  import type { Block } from '../../core/model'
  import { isDrawnInBookForm } from '../../core/sheet'
  import { t } from '../../texts/texts'
  import BlockView from './BlockView.svelte'

  let { blocks, entryId, prefix = '' }: { blocks: Block[]; entryId: string; prefix?: string } = $props()
</script>

{#each blocks.filter(isDrawnInBookForm) as block (block.id)}
  {#if block.appExtra}
    <div class="app-extra" title={t('sheet.appExtra')}><BlockView {block} {entryId} {prefix} /></div>
  {:else if !block.hidden}
    <BlockView {block} {entryId} {prefix} />
  {/if}
{/each}

<style>
  .app-extra {
    border-left: 3px dotted var(--color-good);
    padding-left: var(--space-2);
  }
</style>
