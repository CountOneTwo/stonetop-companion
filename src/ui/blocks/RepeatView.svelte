<!--
  A set of blocks filled in as often as the player likes, e.g. followers or the Fox's tall tales.
  The number of copies is stored at the block's own reference; each copy's blocks under its own prefix.
-->
<script lang="ts">
  import type { RepeatBlock } from '../../core/model'
  import { repeatCopyPrefix, valueReference } from '../../core/sheet'
  import { t } from '../../texts/texts'
  import BlockList from './BlockList.svelte'
  import BookText from './BookText.svelte'
  import { useSheet } from './sheetContext'

  let { block, entryId, prefix = '' }: { block: RepeatBlock; entryId: string; prefix?: string } = $props()
  const sheet = useSheet()
  const reference = $derived(valueReference(entryId, block.id, prefix))
  const copies = $derived(typeof sheet.values[reference] === 'number' ? (sheet.values[reference] as number) : 0)
</script>

<section class="repeat">
  {#each { length: copies } as _, index (index)}
    <div class="copy">
      <p class="copy-title"><BookText text={block.itemLabel} /> {index + 1}</p>
      <BlockList blocks={block.blocks} {entryId} prefix={repeatCopyPrefix(block.id, index, prefix)} />
    </div>
  {/each}
  {#if !sheet.readonly}
    <div class="actions">
      <button type="button" onclick={() => sheet.set(reference, copies + 1)}>+ <BookText text={block.itemLabel} /></button>
      {#if copies > 0}
        <button type="button" class="quiet" onclick={() => confirm(t('sheet.removeLastCopy')) && sheet.set(reference, copies - 1)}>{t('sheet.removeLast')}</button>
      {/if}
    </div>
  {:else if copies === 0}
    <p class="empty">{t('sheet.noCopies')}</p>
  {/if}
</section>

<style>
  .copy {
    border: 1px solid var(--color-line);
    border-radius: var(--radius);
    background: var(--color-card);
    padding: var(--space-2) var(--space-3);
    margin: var(--space-2) 0;
  }
  .copy-title {
    font-weight: 700;
    color: var(--color-accent);
    margin: 0;
  }
  .actions {
    display: flex;
    gap: var(--space-2);
  }
  button {
    font: inherit;
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--color-accent);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: var(--color-accent);
    cursor: pointer;
  }
  .quiet {
    border-color: var(--color-line);
    color: var(--color-muted);
  }
  .empty {
    color: var(--color-muted);
    font-style: italic;
  }
</style>
