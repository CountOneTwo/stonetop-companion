<!--
  A box to tick, e.g. a move taken. A move that can be taken several times shows one box per time.
-->
<script lang="ts">
  import type { CheckboxBlock } from '../../core/model'
  import { blankTextReference, timesTicked, valueReference } from '../../core/sheet'
  import { textIn } from '../../core/model'
  import { bookLanguage } from '../../texts/language.svelte'
  import BlankLine from './BlankLine.svelte'
  import BookText from './BookText.svelte'
  import { useSheet } from './sheetContext'
  import Tick from './Tick.svelte'

  let { block, entryId, prefix = '', big = false }: { block: CheckboxBlock; entryId: string; prefix?: string; big?: boolean } = $props()
  const sheet = useSheet()
  const reference = $derived(valueReference(entryId, block.id, prefix))
  const ticked = $derived(timesTicked(sheet.values[reference], block.startsChecked))
  const boxes = $derived(block.timesTakeable ?? 1)

  /** Ticking box n sets the count to n; ticking the last ticked box again unticks it. */
  function tick(box: number) {
    const count = ticked === box ? box - 1 : box
    sheet.set(reference, boxes === 1 ? count === 1 : count)
  }
</script>

<div class="checkbox" class:big>
  {#each { length: boxes } as _, index (index)}
    <Tick checked={ticked > index} disabled={sheet.readonly} label={textIn(block.label, bookLanguage())} onclick={() => tick(index + 1)} />
  {/each}
  <span class="label"><BookText text={block.label} /></span>
  {#if block.blank}
    <BlankLine reference={blankTextReference(reference)} label={textIn(block.label, bookLanguage())} />
  {/if}
</div>

<style>
  .checkbox {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0 var(--space-1);
    margin: var(--space-1) 0;
  }
  .big .label {
    font-weight: 700;
    color: var(--color-accent);
    font-size: var(--font-size-large);
  }
</style>
