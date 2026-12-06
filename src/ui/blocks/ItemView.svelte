<!--
  An item as printed in the Inventory: its ◇ load boxes to mark, and its tags and notes.
-->
<script lang="ts">
  import type { ItemBlock } from '../../core/model'
  import { timesTicked, valueReference } from '../../core/sheet'
  import { t } from '../../texts/texts'
  import BookText from './BookText.svelte'
  import { useSheet } from './sheetContext'
  import Tick from './Tick.svelte'

  let { block, entryId, prefix = '' }: { block: ItemBlock; entryId: string; prefix?: string } = $props()
  const sheet = useSheet()
  const reference = $derived(valueReference(entryId, block.id, prefix))
  const marked = $derived(timesTicked(sheet.values[reference]))
</script>

<div class="item">
  {#each { length: block.load } as _, index (index)}
    <Tick checked={marked > index} shape="diamond" disabled={sheet.readonly} label={`${t('sheet.load')} ${index + 1}`} onclick={() => sheet.set(reference, marked === index + 1 ? index : index + 1)} />
  {/each}
  {#if block.small}<span class="small">{t('sheet.smallItem')}</span>{/if}
  {#if block.details}<span><BookText text={block.details} /></span>{/if}
</div>

<style>
  .item {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0 var(--space-1);
  }
  .small {
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
</style>
