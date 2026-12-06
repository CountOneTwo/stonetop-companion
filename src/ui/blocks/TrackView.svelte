<!--
  A number with − and + (HP, armor, XP, level), or a row of boxes to mark (uses, loyalty, a move's marks).
  Every number can be changed by hand in both directions (INTERFACE.md C0). `tile`: a small box with the
  label on top, the number large and − + under it (HP, Armor, Level on the Sheet tab, decided 2026-12-06).
  Changed 2026-12-06 (the user): the left part of the tile is −, the right part +, each the tile's full
  height; on a narrow screen the tiles are rows (SheetTab), so each zone is wide enough for a finger.
-->
<script lang="ts">
  import { textIn, type TrackBlock } from '../../core/model'
  import { clampTrack, trackShape, trackValue, valueReference } from '../../core/sheet'
  import { prosperityOf, smallItemsMarked, trackMaximum, undefinedReference } from '../../core/load'
  import { bookLanguage } from '../../texts/language.svelte'
  import { t } from '../../texts/texts'
  import BookText from './BookText.svelte'
  import { useSheet } from './sheetContext'
  import Tick from './Tick.svelte'

  let { block, entryId, prefix = '', compact = false, tile = false }: { block: TrackBlock; entryId: string; prefix?: string; compact?: boolean; tile?: boolean } = $props()
  const sheet = useSheet()
  const reference = $derived(valueReference(entryId, block.id, prefix))
  // Uses that follow the Prosperity ("4+Prosperity uses") get as many boxes as that is (decided 2026-12-06).
  // Boxes that grow with the level (the Blessed's Stock) read the character's level.
  const level = $derived.by(() => {
    const value = sheet.playbookId ? sheet.values[`${sheet.playbookId}#level`] : undefined
    return typeof value === 'number' ? value : 1
  })
  const shaped = $derived({ ...block, maximum: trackMaximum(block, sheet.values, level) })
  const value = $derived(trackValue(sheet.values[reference], shaped))
  const name = $derived(textIn(block.label, bookLanguage()))
  // Under Undefined small items: how many small items are marked against the 4+Prosperity of Outfit.
  const outfit = $derived.by(() => {
    if (reference !== undefinedReference.small) return undefined
    const prosperity = prosperityOf(sheet.values)
    const inventory = sheet.entry(entryId)
    if (prosperity === undefined || !inventory) return undefined
    return { marked: smallItemsMarked(inventory, sheet.values, sheet.entry), total: Math.max(0, 4 + prosperity) }
  })

  function change(to: number) {
    sheet.set(reference, clampTrack(to, shaped))
  }
</script>

{#if block.style === 'number' && tile}
  <div class="tile">
    <button type="button" class="zone" aria-label={t('sheet.less', { name })} disabled={sheet.readonly || value <= 0} onclick={() => change(value - 1)}>−</button>
    <span class="middle">
      <span class="label"><BookText text={block.label} /></span>
      <span class="value">
        <input type="number" inputmode="numeric" aria-label={name} value={value} disabled={sheet.readonly} onchange={(event) => change(Number(event.currentTarget.value) || 0)} />
        {#if block.maximum !== undefined}<span class="maximum">/ {block.maximum}</span>{/if}
      </span>
    </span>
    <button type="button" class="zone" aria-label={t('sheet.more', { name })} disabled={sheet.readonly || (block.maximum !== undefined && value >= block.maximum)} onclick={() => change(value + 1)}>+</button>
  </div>
{:else if block.style === 'number'}
  <div class="track number" class:compact>
    <span class="label"><BookText text={block.label} /></span>
    <span class="counter">
      <button type="button" aria-label={t('sheet.less', { name })} disabled={sheet.readonly || value <= 0} onclick={() => change(value - 1)}>−</button>
      <input
        type="number"
        inputmode="numeric"
        aria-label={name}
        value={value}
        disabled={sheet.readonly}
        onchange={(event) => change(Number(event.currentTarget.value) || 0)}
      />
      <button type="button" aria-label={t('sheet.more', { name })} disabled={sheet.readonly || (block.maximum !== undefined && value >= block.maximum)} onclick={() => change(value + 1)}>+</button>
      {#if block.maximum !== undefined}<span class="maximum">/ {block.maximum}</span>{/if}
    </span>
  </div>
{:else}
  <div class="track boxes">
    <span class="label"><BookText text={block.label} /></span>
    <span class="row">
      {#each { length: shaped.maximum ?? 5 } as _, index (index)}
        <Tick checked={value > index} shape={trackShape(block)} disabled={sheet.readonly} label={`${name} ${index + 1}`} onclick={() => change(value === index + 1 ? index : index + 1)} />
      {/each}
    </span>
    {#if outfit}<span class="outfit" class:done={outfit.marked === outfit.total} class:over={outfit.marked > outfit.total}>{t('gear.smallMarked', { marked: String(outfit.marked), total: String(outfit.total) })}</span>{/if}
  </div>
{/if}

<style>
  .outfit {
    flex-basis: 100%;
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  .outfit.done {
    color: var(--color-good);
  }
  .outfit.over {
    color: var(--color-bad);
  }
  .track {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-2);
    margin: var(--space-2) 0;
  }
  .label {
    font-weight: 600;
    min-width: 4rem;
  }
  .counter {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
  }
  .counter button {
    width: 2.25rem;
    height: 2.25rem;
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-card);
    font-size: var(--font-size-large);
    color: var(--color-accent);
    cursor: pointer;
  }
  .counter button:disabled {
    color: var(--color-line);
    cursor: default;
  }
  input {
    width: 3.25rem;
    height: 2.25rem;
    text-align: center;
    font: inherit;
    font-size: var(--font-size-large);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-card);
    -moz-appearance: textfield;
    appearance: textfield;
  }
  input::-webkit-inner-spin-button {
    display: none;
  }
  .maximum {
    color: var(--color-muted);
  }
  .row {
    display: inline-flex;
    flex-wrap: wrap;
  }
  .compact {
    margin: 0;
  }
  .tile {
    display: grid;
    grid-template-columns: minmax(2.5rem, 1fr) minmax(0, 1.4fr) minmax(2.5rem, 1fr);
    align-items: stretch;
    min-height: 4.5rem;
    background: var(--tile-bg, var(--color-card));
    border: var(--tile-border, 1px solid var(--color-line));
    border-radius: var(--radius);
    overflow: hidden;
    min-width: 0;
  }
  .zone {
    font: inherit;
    font-size: 1.5rem;
    border: none;
    background: var(--tile-side, var(--color-paper));
    color: var(--color-accent);
    cursor: pointer;
    padding: 0;
  }
  .zone:active:not(:disabled) {
    background: color-mix(in srgb, var(--color-accent) 18%, var(--tile-side, var(--color-paper)));
  }
  .zone:disabled {
    color: var(--color-line);
    cursor: default;
  }
  .middle {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-width: 0;
    padding: var(--space-1) 0;
  }
  .tile .label {
    min-width: 0;
  }
  .tile .value {
    display: inline-flex;
    align-items: baseline;
    gap: var(--space-1);
  }
  .tile input {
    width: 3rem;
    border: none;
    background: none;
    font-size: 1.6rem;
    font-weight: 700;
    height: auto;
    padding: 0;
  }
  /* As a row (narrow screens): label and number side by side in the middle. */
  @container tiles (max-width: 30rem) {
    .tile {
      grid-template-columns: minmax(0, 1fr) minmax(0, 2fr) minmax(0, 1fr);
      min-height: 3.5rem;
    }
    .middle {
      flex-direction: row;
      gap: var(--space-3);
    }
  }
</style>
