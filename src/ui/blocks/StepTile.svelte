<!--
  A number in a tile with − and + (decided 2026-12-06, the user): the label on top, the number large,
  the left part of the tile is −, the right part +, each the tile's full height. On a narrow screen
  (inside a `tiles` container under 30rem) the tile is a row, so each zone is wide enough for a finger.
  Used for HP, Armor and Level on the Sheet tab (TrackView) and the steading's stats (step 8.5b).
  `signed` shows +1 / −1 instead of a field to type in; `children` goes under the number.
-->
<script lang="ts">
  import type { Snippet } from 'svelte'
  import { t } from '../../texts/texts'
  import { saveNumberWhileTyping } from '../pendingSaves'

  let {
    name,
    value,
    min = 0,
    max,
    suffix,
    signed = false,
    disabled = false,
    title,
    onchange,
    label,
    children,
  }: {
    /** The name said by screen readers (and shown, unless `label` is given). */
    name: string
    value: number
    min?: number
    max?: number
    /** After the number, e.g. "/ 10". */
    suffix?: string
    signed?: boolean
    disabled?: boolean
    /** A tooltip on the number (e.g. where it comes from). */
    title?: string
    onchange: (value: number) => void
    label?: Snippet
    children?: Snippet
  } = $props()
  const shown = $derived(signed ? (value >= 0 ? `+${value}` : `−${-value}`) : String(value))
</script>

<div class="tile">
  <button type="button" class="zone" aria-label={t('sheet.less', { name })} disabled={disabled || value <= min} onclick={() => onchange(value - 1)}>−</button>
  <span class="middle" {title}>
    <span class="label">{#if label}{@render label()}{:else}{name}{/if}</span>
    <span class="value">
      {#if signed}
        <span class="number" aria-label={name}>{shown}</span>
      {:else}
        <input type="number" inputmode="numeric" aria-label={name} {value} {disabled} use:saveNumberWhileTyping={(typed) => onchange(typed)} />
      {/if}
      {#if suffix}<span class="suffix">{suffix}</span>{/if}
    </span>
    {#if children}<span class="extra">{@render children()}</span>{/if}
  </span>
  <button type="button" class="zone" aria-label={t('sheet.more', { name })} disabled={disabled || (max !== undefined && value >= max)} onclick={() => onchange(value + 1)}>+</button>
</div>

<style>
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
    text-align: center;
  }
  .label {
    font-weight: 600;
    min-width: 0;
  }
  .value {
    display: inline-flex;
    align-items: baseline;
    gap: var(--space-1);
  }
  input,
  .number {
    width: 3rem;
    border: none;
    background: none;
    font: inherit;
    font-size: 1.6rem;
    font-weight: 700;
    text-align: center;
    padding: 0;
    -moz-appearance: textfield;
    appearance: textfield;
  }
  input::-webkit-inner-spin-button {
    display: none;
  }
  .suffix {
    color: var(--color-muted);
  }
  .extra {
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  /* As a row (narrow screens): label and number side by side in the middle. */
  @container tiles (max-width: 30rem) {
    .tile {
      grid-template-columns: minmax(0, 1fr) minmax(0, 2fr) minmax(0, 1fr);
      min-height: 3.5rem;
    }
    .middle {
      flex-direction: row;
      flex-wrap: wrap;
      justify-content: center;
      column-gap: var(--space-3);
    }
  }
</style>
