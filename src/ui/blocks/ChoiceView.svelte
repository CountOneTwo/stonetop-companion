<!--
  "Pick N from this list": each option with its box, a blank line where the book prints one, and
  what comes with it (its text, its own move or a nested choice). Once N are picked, the other
  options are hidden; untick one and they come back (decided 2026-12-06). Not on a read-only sheet.
  Layout (decided 2026-12-06): the count stands in a narrow column left of the options, not on a line
  of its own; short options stand side by side, as in the book. A "pick 2–3" choice lets you tap the
  number you want, and the rest fold away after that many. A move can add picks (Magnificent
  Specimen: +2 companion traits each time it's taken).
  A write-in gear line (GEAR.md 3a) has ✎ to open the item editor; the item's tags show under it, and
  its uses or ammo to tick once the line is ticked.
-->
<script lang="ts">
  import { textIn, type ChoiceBlock } from '../../core/model'
  import { blankTextReference, hasShortOptions, pickCount, pickCountReference, pickCounts, pickedOptions, toggleOption, valueReference, withExtraPicks } from '../../core/sheet'
  import { bookLanguage } from '../../texts/language.svelte'
  import { t } from '../../texts/texts'
  import BlankLine from './BlankLine.svelte'
  import BlockList from './BlockList.svelte'
  import BookText from './BookText.svelte'
  import { useSheet } from './sheetContext'
  import Tick from './Tick.svelte'
  import ItemEditor from './ItemEditor.svelte'
  import TrackView from './TrackView.svelte'
  import { customItemOf, detailsOf, isGearLine, lineReference, usesTrackOf } from '../../core/customItems'
  import { prosperityOf, prosperityReference, withPiercing } from '../../core/load'
  import { hintEffects, hintsOn } from '../../core/insertHints'

  let { block: given, entryId, prefix = '' }: { block: ChoiceBlock; entryId: string; prefix?: string } = $props()
  const sheet = useSheet()
  /** Picks a hint added (step 8.2: Veteran Crew's "2 new tags"), on a character's own insert. */
  const hintPicks = $derived(sheet.playbookId && !prefix ? (hintEffects(hintsOn(entryId, sheet.values, sheet.entry)).picks[given.id] ?? 0) : 0)
  const block = $derived.by(() => {
    const choice = withExtraPicks(given, sheet.values, sheet.entry)
    return hintPicks ? { ...choice, pick: choice.pick + hintPicks } : choice
  })
  const reference = $derived(valueReference(entryId, block.id, prefix))
  const countReference = $derived(pickCountReference(reference))
  const picked = $derived(pickedOptions(sheet.values[reference], block))
  /** The Inventory's Prosperity in a campaign: the steading's, not ticked here (9.7). */
  const fromSteading = $derived(reference === prosperityReference ? sheet.prosperityFrom : undefined)
  const counts = $derived(sheet.readonly ? [] : pickCounts(block))
  const count = $derived(pickCount(sheet.values[countReference], block))
  const full = $derived(!sheet.readonly && picked.length >= count)
  const short = $derived(hasShortOptions(block))
  /** The gear line whose item editor is open. */
  let editing: string | undefined = $state()
  const range = $derived(
    block.minimumPick !== undefined && block.minimumPick !== block.pick
      ? t('sheet.pickRange', { from: block.minimumPick, to: block.pick })
      : t('sheet.pick', { count: block.pick }),
  )
</script>

<fieldset class="choice">
  <legend class="hidden">{textIn(block.label, bookLanguage())}: {range}</legend>
  <div class="side">
    {#if counts.length}
      <span class="count">{t('sheet.pickWord')}</span>
      <span class="counts">
        {#each counts as n (n)}
          <button
            type="button"
            class:chosen={n === count}
            aria-pressed={n === count}
            aria-label={t('sheet.pickCount', { count: n })}
            title={t('sheet.pickCount', { count: n })}
            onclick={() => sheet.set(countReference, n === block.pick ? undefined : n)}>{n}</button
          >
        {/each}
      </span>
    {:else}
      <span class="count">{range}</span>
    {/if}
    <span class="picked" class:done={picked.length >= count}>{picked.length}/{count}</span>
  </div>
  <div class="options" class:short>
    {#each block.options as option (option.id)}
      {@const checked = picked.includes(option.id)}
      {#if checked || !full}
        <div class="option" class:checked>
          <div class="line">
            <Tick
              {checked}
              shape={option.load ? 'diamond' : 'square'}
              disabled={sheet.readonly || !!fromSteading}
              label={textIn(option.label, bookLanguage())}
              onclick={() => sheet.set(reference, toggleOption(picked, option.id, block, count))}
            />
            {#if option.load}<span class="load" title={t('sheet.load')}>{'◇'.repeat(option.load)}</span>{/if}
            {#if option.blank && option.label.en.trim() === '___'}
              <BlankLine reference={blankTextReference(reference, option.id)} label={textIn(block.label, bookLanguage())} />
              {#if isGearLine(block, option) && !sheet.readonly}
                <button type="button" class="edit" title={t('itemEditor.edit')} aria-label={t('itemEditor.edit')} onclick={() => (editing = option.id)}>✎</button>
              {/if}
            {:else}
              <span class="label"><BookText text={option.label} /></span>
              {#if option.blank}<BlankLine reference={blankTextReference(reference, option.id)} label={textIn(option.label, bookLanguage())} />{/if}
            {/if}
          </div>
          {#if isGearLine(block, option)}
            {@const custom = customItemOf(sheet.values, lineReference(reference, option.id))}
            {@const details = custom && detailsOf(custom)}
            {@const track = custom && usesTrackOf(custom, block.id, option.id)}
            {#if details}<div class="item-tags"><BookText text={withPiercing(details, prosperityOf(sheet.values))} /></div>{/if}
            {#if track && checked}<div class="item-tags"><TrackView block={track} {entryId} /></div>{/if}
            {#if editing === option.id}<ItemEditor {block} {option} {reference} onclose={() => (editing = undefined)} />{/if}
          {/if}
          {#if option.details?.length}
            <div class="details"><BlockList blocks={option.details} {entryId} {prefix} owner={option.label.en} /></div>
          {/if}
        </div>
      {/if}
    {/each}
  </div>
  {#if fromSteading}<p class="from-steading">{t(fromSteading.lacking ? 'inventory.prosperityLacking' : 'inventory.prosperityFromSteading', { value: fromSteading.value >= 0 ? `+${fromSteading.value}` : `${fromSteading.value}` })}</p>{/if}
</fieldset>

<style>
  .from-steading {
    grid-column: 2;
    margin: 0;
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  .edit {
    font: inherit;
    flex: none;
    min-width: 2rem;
    min-height: 1.8rem;
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: var(--color-accent);
    cursor: pointer;
  }
  .item-tags {
    margin-left: 1.8rem;
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  .choice {
    display: grid;
    grid-template-columns: 3.75rem 1fr;
    gap: var(--space-2);
    border: none;
    padding: 0;
    margin: var(--space-2) 0;
    min-width: 0;
  }
  .hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .side {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    padding-top: 0.35rem;
    font-size: var(--font-size-small);
    color: var(--color-muted);
    line-height: 1.2;
    border-right: 1px solid var(--color-line);
    padding-right: var(--space-1);
  }
  .counts {
    display: flex;
    flex-wrap: wrap;
    gap: 2px;
  }
  .counts button {
    font: inherit;
    min-width: 1.6rem;
    padding: 1px 0;
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: var(--color-ink);
    cursor: pointer;
  }
  .counts button.chosen {
    background: var(--color-accent);
    border-color: var(--color-accent);
    color: var(--color-on-accent);
  }
  .picked.done {
    color: var(--color-good);
  }
  .options {
    min-width: 0;
  }
  .options.short {
    display: flex;
    flex-wrap: wrap;
    gap: 0 var(--space-4);
    align-content: flex-start;
  }
  .line {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0 var(--space-1);
  }
  /* A long option wraps beside its box instead of dropping below it. */
  .options:not(.short) .line > .label {
    flex: 1 1 10rem;
  }
  .option.checked > .line > .label {
    font-weight: 600;
  }
  .load {
    color: var(--color-accent);
    letter-spacing: -2px;
  }
  .details {
    margin-left: 2.25rem;
    font-size: 0.95em;
    color: var(--color-ink);
  }
  .details :global(p) {
    margin-top: 0;
  }
</style>
