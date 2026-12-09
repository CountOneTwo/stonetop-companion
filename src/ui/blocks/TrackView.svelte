<!--
  A number with − and + (HP, armor, XP, level), or a row of boxes to mark (uses, loyalty, a move's marks).
  Every number can be changed by hand in both directions (INTERFACE.md C0). `tile`: a small box with the
  label on top, the number large and − + under it (HP, Armor, Level on the Sheet tab, decided 2026-12-06).
  Changed 2026-12-06 (the user): the left part of the tile is −, the right part +, each the tile's full
  height; on a narrow screen the tiles are rows (SheetTab), so each zone is wide enough for a finger.
  Moves that change a number (2026-12-09, core/moveEffects.ts): the character's max HP and armor add
  what the taken moves give, a track's boxes follow Big Magic / Greater Conduit. Where moves change the
  number, a small ⓘ line under it opens the breakdown ("Max HP 24 = 20 + Carved Out of Wood 4") and
  what holds only sometimes ("2 armor while you touch the earth"). The armor set by hand is the part
  without the moves: − and + change that part.
-->
<script lang="ts">
  import { textIn, type TrackBlock } from '../../core/model'
  import { clampTrack, trackShape, trackValue, valueReference } from '../../core/sheet'
  import { prosperityOf, smallItemsMarked, trackMaximum, undefinedReference } from '../../core/load'
  import { armor, breakdownLine, maxHp, signedAmount, trackMaximumWithMoves, type Breakdown, type Holder } from '../../core/moveEffects'
  import { bookLanguage } from '../../texts/language.svelte'
  import { t } from '../../texts/texts'
  import { saveNumberWhileTyping } from '../pendingSaves'
  import BookText from './BookText.svelte'
  import { useSheet } from './sheetContext'
  import Tick from './Tick.svelte'
  import StepTile from './StepTile.svelte'

  let { block, entryId, prefix = '', compact = false, tile = false }: { block: TrackBlock; entryId: string; prefix?: string; compact?: boolean; tile?: boolean } = $props()
  const sheet = useSheet()
  const reference = $derived(valueReference(entryId, block.id, prefix))
  // Uses that follow the Prosperity ("4+Prosperity uses") get as many boxes as that is (decided 2026-12-06).
  // Boxes that grow with the level (the Blessed's Stock) read the character's level.
  const level = $derived.by(() => {
    const value = sheet.playbookId ? sheet.values[`${sheet.playbookId}#level`] : undefined
    return typeof value === 'number' ? value : 1
  })
  const holder: Holder = $derived({ values: sheet.values, entryOf: sheet.entry, heldArcana: sheet.heldArcana })
  // The character's own HP and Armor: what the taken moves change (not a follower's, not a copy's).
  const own = $derived(!prefix && !!sheet.playbookId && entryId === sheet.playbookId)
  const hpBreakdown: Breakdown | undefined = $derived(own && block.id === 'hp' && block.maximum !== undefined ? maxHp(block.maximum, holder) : undefined)
  const stored = $derived(trackValue(sheet.values[reference], block))
  const armorBreakdown: Breakdown | undefined = $derived(own && block.id === 'armor' ? armor(stored, holder) : undefined)
  const breakdown = $derived(hpBreakdown ?? armorBreakdown)
  const shaped = $derived({ ...block, maximum: hpBreakdown ? hpBreakdown.value : trackMaximumWithMoves(entryId, block, trackMaximum(block, sheet.values, level), holder, level) })
  /** Armor from moves: shown on top of what is set by hand. */
  const added = $derived(armorBreakdown ? armorBreakdown.value - armorBreakdown.base : 0)
  const value = $derived(armorBreakdown ? armorBreakdown.value : Math.min(trackValue(sheet.values[reference], shaped), shaped.maximum ?? Infinity))
  const moved = $derived(breakdown ? breakdown.sources.reduce((sum, s) => sum + s.amount, 0) : 0)
  const showWhy = $derived(!!breakdown && (breakdown.sources.length > 0 || breakdown.hints.length > 0))
  let why = $state(false)
  const whyLine = $derived.by(() => {
    if (!breakdown) return ''
    const lang = bookLanguage()
    if (hpBreakdown) return t('effects.maxHpLine', { value: String(breakdown.value), line: breakdownLine(breakdown, lang) })
    return t('effects.armorLine', { value: String(breakdown.value), line: breakdownLine(breakdown, lang, t('effects.byHand')) })
  })
  const whyShort = $derived(moved ? t('effects.fromMoves', { amount: signedAmount(moved) }) : t('effects.sometimes'))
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
    if (armorBreakdown) sheet.set(reference, Math.max(0, to - added))
    else sheet.set(reference, clampTrack(to, shaped))
  }
</script>

{#if block.style === 'number' && tile}
  <StepTile {name} {value} min={added} max={shaped.maximum} suffix={shaped.maximum !== undefined ? `/ ${shaped.maximum}` : undefined} disabled={sheet.readonly} onchange={change}>
    {#snippet label()}<BookText text={block.label} />{/snippet}
    {#snippet children()}
      {#if showWhy}<button type="button" class="why" class:changed={moved !== 0} aria-expanded={why} onclick={() => (why = !why)}>{whyShort} ⓘ</button>{/if}
    {/snippet}
  </StepTile>
  {#if showWhy && why}{@render whyPanel()}{/if}
{:else if block.style === 'number'}
  <div class="track number" class:compact>
    <span class="label"><BookText text={block.label} /></span>
    <span class="counter">
      <button type="button" aria-label={t('sheet.less', { name })} disabled={sheet.readonly || value <= added} onclick={() => change(value - 1)}>−</button>
      <input
        type="number"
        inputmode="numeric"
        aria-label={name}
        value={value}
        disabled={sheet.readonly}
        use:saveNumberWhileTyping={(typed) => change(typed)}
      />
      <button type="button" aria-label={t('sheet.more', { name })} disabled={sheet.readonly || (shaped.maximum !== undefined && value >= shaped.maximum)} onclick={() => change(value + 1)}>+</button>
      {#if shaped.maximum !== undefined}<span class="maximum">/ {shaped.maximum}</span>{/if}
    </span>
    {#if showWhy}<button type="button" class="why" class:changed={moved !== 0} aria-expanded={why} onclick={() => (why = !why)}>{whyShort} ⓘ</button>{/if}
  </div>
  {#if showWhy && why}{@render whyPanel()}{/if}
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

{#snippet whyPanel()}
  <div class="why-panel" role="note">
    {#if breakdown?.sources.length}<p><strong>{whyLine}</strong></p>{/if}
    {#each breakdown?.hints ?? [] as hint (hint.en)}<p class="hint"><span aria-hidden="true">ⓘ</span> {textIn(hint, bookLanguage())}</p>{/each}
  </div>
{/snippet}

<style>
  .why {
    font: inherit;
    font-size: var(--font-size-small);
    border: none;
    background: none;
    color: var(--color-muted);
    cursor: pointer;
    padding: 0;
  }
  .why.changed {
    color: var(--color-accent);
  }
  .why-panel {
    grid-column: 1 / -1;
    border: 1px solid var(--color-line);
    border-left: 3px solid var(--color-accent);
    border-radius: var(--radius-small);
    background: var(--color-paper);
    padding: var(--space-1) var(--space-3);
    font-size: var(--font-size-small);
  }
  .why-panel p {
    margin: var(--space-1) 0;
  }
  .why-panel .hint {
    color: var(--color-muted);
  }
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
</style>
