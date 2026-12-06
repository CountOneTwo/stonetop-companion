<!--
  A number with − and + (HP, armor, XP, level), or a row of boxes to mark (uses, loyalty, a move's marks).
  Every number can be changed by hand in both directions (INTERFACE.md C0). `tile`: a small box with the
  label on top, the number large and − + under it (HP, Armor, Level on the Sheet tab, decided 2026-12-06).
-->
<script lang="ts">
  import { textIn, type TrackBlock } from '../../core/model'
  import { clampTrack, trackShape, trackValue, valueReference } from '../../core/sheet'
  import { bookLanguage } from '../../texts/language.svelte'
  import { t } from '../../texts/texts'
  import BookText from './BookText.svelte'
  import { useSheet } from './sheetContext'
  import Tick from './Tick.svelte'

  let { block, entryId, prefix = '', compact = false, tile = false }: { block: TrackBlock; entryId: string; prefix?: string; compact?: boolean; tile?: boolean } = $props()
  const sheet = useSheet()
  const reference = $derived(valueReference(entryId, block.id, prefix))
  const value = $derived(trackValue(sheet.values[reference], block))
  const name = $derived(textIn(block.label, bookLanguage()))

  function change(to: number) {
    sheet.set(reference, clampTrack(to, block))
  }
</script>

{#if block.style === 'number' && tile}
  <div class="tile">
    <span class="label"><BookText text={block.label} /></span>
    <span class="value">
      <input type="number" inputmode="numeric" aria-label={name} value={value} disabled={sheet.readonly} onchange={(event) => change(Number(event.currentTarget.value) || 0)} />
      {#if block.maximum !== undefined}<span class="maximum">/ {block.maximum}</span>{/if}
    </span>
    <span class="counter">
      <button type="button" aria-label={t('sheet.less', { name })} disabled={sheet.readonly || value <= 0} onclick={() => change(value - 1)}>−</button>
      <button type="button" aria-label={t('sheet.more', { name })} disabled={sheet.readonly || (block.maximum !== undefined && value >= block.maximum)} onclick={() => change(value + 1)}>+</button>
    </span>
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
      {#each { length: block.maximum ?? 5 } as _, index (index)}
        <Tick checked={value > index} shape={trackShape(block)} disabled={sheet.readonly} label={`${name} ${index + 1}`} onclick={() => change(value === index + 1 ? index : index + 1)} />
      {/each}
    </span>
  </div>
{/if}

<style>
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
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-1);
    padding: var(--space-2) var(--space-1);
    background: var(--color-card);
    border: 1px solid var(--color-line);
    border-radius: var(--radius);
    min-width: 0;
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
  .tile .counter button {
    width: 2rem;
    height: 2rem;
  }
</style>
