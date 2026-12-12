<!--
  One entry as a card: a move (its box with the name, then its text) or an item (its name and blocks).
  Down its right edge the strip (RailCard, step 8.5c): a book entry's faint ⚑ Report a problem
  (ACCURACY.md 4, step 3.4), 🗒+ to link a note, and the notes linked to it.
  A minor arcanum whose hidden side isn't shown goes by its first heading ("A rusty steel blade"), not
  its true name (step 5.3); the heading that would repeat the title isn't drawn again.
  Untaken moves are drawn lighter when `dimUntaken` is set (Moves tab and the playbook's move list on a character, INTERFACE.md A2).
  Names-only mode on the Moves tab (step 8.5e, foldContext.ts): folded, a card is one line with ▸, the
  name, its 🎲 and a faint 🗒 when notes are linked; ▾ folds it again. Step 8.5f: the ▸ / ▾ is one
  button in the card's left gutter in both states, a drawn chevron (font triangles looked broken on
  phones), 44px tall, and the name starts at the same place folded or not.
  `part` (step 8.5f, the Moves tab's background): the card shows a part of another entry (the
  background option of a playbook); its blocks' values, rolls and notes belong to that entry.
  On a character (step 8.5f) the text is tailored to it (core/tailor.ts: Level Up's steps for other
  playbooks left out); elsewhere (library, finder) the full book text.
  A place (step 8.6) draws its text with PlaceBody: its lists as pick-or-roll chips, its GM-only sections
  folded. Picks are kept on a library copy (saved here) or wherever `onpicks` says (a board card).
-->
<script lang="ts">
  import type { CheckboxBlock, Entry, RollBlock } from '../../core/model'
  import { timesTicked, valueReference } from '../../core/sheet'
  import { ruleOwner, shownName } from '../../core/arcana'
  import { givesFollower } from '../../core/followerMaking'
  import { t } from '../../texts/texts'
  import { notes } from '../notes.svelte'
  import BlockList from './BlockList.svelte'
  import { useFold } from './foldContext'
  import FollowerOfferButton from './FollowerOfferButton.svelte'
  import { useHidden } from './hiddenContext'
  import BookText from './BookText.svelte'
  import CheckboxView from './CheckboxView.svelte'
  import { useSheet } from './sheetContext'
  import RailCard from './RailCard.svelte'
  import RollButtons from './RollButtons.svelte'
  import { tailoredEntry } from '../../core/tailor'
  import PlaceBody from './PlaceBody.svelte'
  import { isTabled } from '../../core/places'
  import { saveCustom } from '../customLibrary.svelte'
  import SeasonsDialog from '../screens/steading/SeasonsDialog.svelte'

  let {
    entry: given,
    dimUntaken = false,
    part,
    picks,
    onpicks,
  }: {
    entry: Entry
    dimUntaken?: boolean
    /** A part of another entry: whose values the blocks use, the option they belong to, the note key. */
    part?: { entryId: string; owner?: string; noteKey: string }
    /** A place's picks on the copy that holds them (a board card), and how to keep a change. */
    picks?: Record<string, string[]>
    onpicks?: (picks: Record<string, string[]>) => void
  } = $props()
  /** A library copy of a place keeps its own picks. */
  const keepPicks = $derived(onpicks ?? (isTabled(given) && given.source.type === 'custom' ? (next: Record<string, string[]>) => saveCustom({ ...(JSON.parse(JSON.stringify(given)) as Entry), picks: next }) : undefined))
  const sheet = useSheet()
  let seasonsOpen = $state(false)
  const entry = $derived(sheet.playbookId ? tailoredEntry(given, { playbookId: sheet.playbookId, insertIds: sheet.insertIds ?? [], values: sheet.values }, sheet.entry) : given)
  const valuesId = $derived(part?.entryId ?? entry.id)
  const noteKey = $derived(part?.noteKey ?? entry.id)
  // A move's first block is the box that says it's taken; its label is the move's name.
  const box = $derived(entry.blocks[0]?.type === 'checkbox' ? (entry.blocks[0] as CheckboxBlock) : undefined)
  const taken = $derived(box ? timesTicked(sheet.values[valueReference(entry.id, box.id)], box.startsChecked) > 0 : true)
  const hiddenMode = useHidden()
  const title = $derived(shownName(entry, hiddenMode() === 'shown'))
  const rest = $derived(box ? entry.blocks.slice(1) : entry.blocks.filter((b) => !(b.type === 'text' && b.style === 'heading' && b.text.en === title.en)))
  const fold = useFold()
  const foldable = $derived(!!fold?.on())
  const folded = $derived(foldable && !fold?.open(entry.id))
  const rolls = $derived(entry.blocks.filter((b): b is RollBlock => b.type === 'roll'))
  const noteCount = $derived(folded && notes.scope ? notes.linkedTo(noteKey).length : 0)
</script>

<article class="card" class:dim={dimUntaken && !taken} class:foldable class:folded id={entry.id}>
  {#if foldable}
    <button type="button" class="fold" aria-expanded={!folded} aria-label={t(folded ? 'moves.unfold' : 'moves.fold')} title={t(folded ? 'moves.unfold' : 'moves.fold')} onclick={() => fold?.toggle(entry.id)}><span class="chevron" aria-hidden="true"></span></button>
  {/if}
  {#if folded}
    <div class="line">
      <button type="button" class="name" aria-expanded="false" title={t('moves.unfold')} onclick={() => fold?.toggle(entry.id)}><BookText text={title} /></button>
      {#if dimUntaken && !taken}<span class="untaken">{t('moves.notTaken')}</span>{/if}
      {#if noteCount}<span class="has-notes" title={t('moves.hasNotes', { count: noteCount })}>🗒</span>{/if}
      {#each rolls as roll (roll.id)}<RollButtons block={roll} entryId={valuesId} />{/each}
    </div>
  {:else}
    <RailCard {noteKey} report={part ? undefined : entry}>
      {#if box}
        <CheckboxView block={box} entryId={entry.id} big />
      {:else}
        <h4><BookText text={title} /></h4>
      {/if}
      <div class="body">
        {#if isTabled(entry)}<PlaceBody entry={{ ...entry, blocks: rest }} {picks} onpicks={keepPicks} />{:else}<BlockList blocks={rest} entryId={valuesId} owner={part?.owner ?? ''} />{/if}
        {#if sheet.addFollower && taken && (entry.kind === 'move' || entry.kind === 'arcanum') && entry.blocks.some(givesFollower)}
          {@const giver = entry.tags.includes('arcanum-rule') ? sheet.entry(ruleOwner(entry.id)) : entry}
          {#if giver}<FollowerOfferButton entry={giver} />{/if}
        {/if}
        {#if entry.id === 'move/seasons-change' && sheet.campaignId}
          <!-- Seasons Change as a flow (9.8), for the campaign's steading. -->
          <p class="seasons"><button type="button" onclick={() => (seasonsOpen = true)}>🍂 {t('seasons.button')}</button></p>
          <SeasonsDialog campaignId={sheet.campaignId} bind:open={seasonsOpen} />
        {/if}
      </div>
    </RailCard>
  {/if}
</article>

<style>
  .card {
    position: relative;
    background: var(--color-card);
    border: 1px solid var(--color-line);
    border-radius: var(--radius);
    padding: var(--space-1) var(--space-3) var(--space-2);
  }
  /* Not taken (step 10.6): a dashed edge and a little faded, so "not yours" doesn't read as "can't tap". */
  .dim {
    opacity: 0.75;
    border-style: dashed;
    border-color: color-mix(in srgb, var(--color-muted) 60%, transparent);
  }
  .untaken {
    font-size: var(--font-size-small);
    color: var(--color-muted);
    font-style: italic;
    white-space: nowrap;
  }
  /* Headings in ink; brown is for things to tap (step 10.6). */
  h4 {
    margin: var(--space-2) 0 0;
    color: var(--color-ink);
  }
  .body :global(p) {
    margin: var(--space-1) 0;
  }
  /* Names-only mode: a gutter on the left for the fold button, so names line up folded or not. */
  .foldable {
    padding-left: 2.25rem;
  }
  .folded {
    padding-top: 2px;
    padding-bottom: 2px;
  }
  /* One button in both states: the gutter's width, 44px tall (the folded line is as tall), the
     chevron centred 22px from the top either way. */
  .fold {
    position: absolute;
    left: 0;
    top: 0;
    width: 2.25rem;
    height: 44px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: none;
    background: none;
    border-radius: var(--radius) 0 0 var(--radius);
    color: var(--color-muted);
    cursor: pointer;
    padding: 0;
  }
  .fold:hover,
  .fold:focus-visible {
    color: var(--color-accent);
    background: var(--color-paper);
  }
  .chevron {
    width: 0.5rem;
    height: 0.5rem;
    border-right: 2px solid currentColor;
    border-bottom: 2px solid currentColor;
    transform: translateY(-2px) rotate(45deg);
  }
  .folded .chevron {
    transform: translateX(-2px) rotate(-45deg);
  }
  .line {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0 var(--space-2);
    min-height: 40px;
  }
  .name {
    flex: 1;
    min-width: 8rem;
    display: flex;
    align-items: baseline;
    gap: var(--space-2);
    border: none;
    background: none;
    color: var(--color-accent);
    font: inherit;
    font-weight: 700;
    text-align: left;
    cursor: pointer;
    padding: var(--space-1) 0;
  }
  .has-notes {
    opacity: 0.45;
    font-size: var(--font-size-small);
  }
  .line :global(.rolls) {
    margin: 0;
  }
</style>
