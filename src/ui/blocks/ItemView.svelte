<!--
  An item as printed in the Inventory: its ◇ load boxes to mark, and its tags and notes. A small item
  has one □ to mark instead (it has no load). With `name`, the item's name stands after its boxes
  (one line per item in the Inventory's compact list). Marking it while Undefined ◇ (or □) are left
  offers to take them from there, as with Have What You Need (decided 2026-12-06).
-->
<script lang="ts">
  import RailCard from './RailCard.svelte'
  import type { ItemBlock, LocalizedText } from '../../core/model'
  import { prosperityOf, takeableFromUndefined, undefinedReference, withPiercing } from '../../core/load'
  import { timesTicked, valueReference } from '../../core/sheet'
  import { t } from '../../texts/texts'
  import BookText from './BookText.svelte'
  import { useSheet } from './sheetContext'
  import Tick from './Tick.svelte'

  let { block, entryId, prefix = '', name }: { block: ItemBlock; entryId: string; prefix?: string; name?: LocalizedText } = $props()
  const sheet = useSheet()
  const reference = $derived(valueReference(entryId, block.id, prefix))
  const marked = $derived(timesTicked(sheet.values[reference]))
  const fromReference = $derived(block.small ? undefinedReference.small : undefinedReference.load)
  const undefinedLeft = $derived(timesTicked(sheet.values[fromReference]))
  /** Marks just made that could come from Undefined; 0 when nothing is offered. */
  let offer = $state(0)

  function mark(to: number) {
    offer = sheet.readonly ? 0 : takeableFromUndefined(marked, to, undefinedLeft)
    sheet.set(reference, to)
  }
  function take() {
    sheet.set(fromReference, Math.max(0, undefinedLeft - offer))
    offer = 0
  }
</script>

{#snippet row()}
<div class="item">
  {#each { length: block.load } as _, index (index)}
    <Tick checked={marked > index} shape="diamond" disabled={sheet.readonly} label={`${t('sheet.load')} ${index + 1}`} onclick={() => mark(marked === index + 1 ? index : index + 1)} />
  {/each}
  {#if block.small}
    <Tick checked={marked > 0} disabled={sheet.readonly} label={t('sheet.smallItem')} onclick={() => mark(marked > 0 ? 0 : 1)} />
  {/if}
  {#if name}<span class="name"><BookText text={name} /></span>{/if}
  {#if block.details}<span class:details={!!name}><BookText text={withPiercing(block.details, prosperityOf(sheet.values))} /></span>{/if}
  {#if offer > 0}
    <span class="offer" role="group">
      {block.small ? t('gear.fromUndefinedSmall') : t('gear.fromUndefined', { count: offer })}
      <button type="button" class="yes" onclick={take}>{t('gear.take')}</button>
      <button type="button" onclick={() => (offer = 0)}>{t('gear.dontTake')}</button>
    </span>
  {/if}
</div>
{/snippet}
{#if name}<RailCard noteKey={entryId}>{@render row()}</RailCard>{:else}{@render row()}{/if}

<style>
  .offer {
    flex-basis: 100%;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-1) var(--space-2);
    margin: var(--space-1) 0;
    padding: var(--space-1) var(--space-2);
    font-size: var(--font-size-small);
    background: var(--color-paper, #f6f1e7);
    border: 1px dashed var(--color-accent);
    border-radius: var(--radius-small);
  }
  .offer button {
    font: inherit;
    padding: 0 var(--space-2);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-card);
    cursor: pointer;
  }
  .offer .yes {
    border-color: var(--color-accent);
    color: var(--color-accent);
    font-weight: 600;
  }
  .name {
    font-weight: 600;
  }
  .details {
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  .item {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0 var(--space-1);
  }
</style>
