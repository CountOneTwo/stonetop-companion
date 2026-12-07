<!--
  One entry as a card: a move (its box with the name, then its text) or an item (its name and blocks).
  Down its right edge the strip (RailCard, step 8.5c): a book entry's faint ⚑ Report a problem
  (ACCURACY.md 4, step 3.4), 🗒+ to link a note, and the notes linked to it.
  A minor arcanum whose hidden side isn't shown goes by its first heading ("A rusty steel blade"), not
  its true name (step 5.3); the heading that would repeat the title isn't drawn again.
  Untaken moves are drawn lighter when `dimUntaken` is set (Moves tab and the playbook's move list on a character, INTERFACE.md A2).
  Names-only mode on the Moves tab (step 8.5e, foldContext.ts): folded, a card is one line with ▸, the
  name, its 🎲 and a faint 🗒 when notes are linked; ▾ folds it again.
-->
<script lang="ts">
  import type { CheckboxBlock, Entry, RollBlock } from '../../core/model'
  import { timesTicked, valueReference } from '../../core/sheet'
  import { shownName } from '../../core/arcana'
  import { t } from '../../texts/texts'
  import { notes } from '../notes.svelte'
  import BlockList from './BlockList.svelte'
  import { useFold } from './foldContext'
  import { useHidden } from './hiddenContext'
  import BookText from './BookText.svelte'
  import CheckboxView from './CheckboxView.svelte'
  import { useSheet } from './sheetContext'
  import RailCard from './RailCard.svelte'
  import RollButtons from './RollButtons.svelte'

  let { entry, dimUntaken = false }: { entry: Entry; dimUntaken?: boolean } = $props()
  const sheet = useSheet()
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
  const noteCount = $derived(folded && notes.scope ? notes.linkedTo(entry.id).length : 0)
</script>

<article class="card" class:dim={dimUntaken && !taken} class:foldable class:folded id={entry.id}>
  {#if folded}
    <div class="line">
      <button type="button" class="name" aria-expanded="false" title={t('moves.unfold')} onclick={() => fold?.toggle(entry.id)}><span class="arrow" aria-hidden="true">▸</span><BookText text={title} /></button>
      {#if noteCount}<span class="has-notes" title={t('moves.hasNotes', { count: noteCount })}>🗒</span>{/if}
      {#each rolls as roll (roll.id)}<RollButtons block={roll} entryId={entry.id} />{/each}
    </div>
  {:else}
    {#if foldable}<button type="button" class="arrow fold" aria-expanded="true" aria-label={t('moves.fold')} title={t('moves.fold')} onclick={() => fold?.toggle(entry.id)}>▾</button>{/if}
    <RailCard noteKey={entry.id} report={entry}>
      {#if box}
        <CheckboxView block={box} entryId={entry.id} big />
      {:else}
        <h4><BookText text={title} /></h4>
      {/if}
      <div class="body"><BlockList blocks={rest} entryId={entry.id} /></div>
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
  .dim {
    opacity: 0.55;
  }
  h4 {
    margin: var(--space-2) 0 0;
    color: var(--color-accent);
  }
  .body :global(p) {
    margin: var(--space-1) 0;
  }
  /* Names-only mode: a gutter on the left for ▸ / ▾, so names line up folded or not. */
  .foldable {
    padding-left: 1.6rem;
  }
  .folded {
    padding-top: 2px;
    padding-bottom: 2px;
  }
  .arrow {
    color: var(--color-muted);
    font-size: var(--font-size-small);
  }
  .fold {
    position: absolute;
    left: 0.35rem;
    top: var(--space-2);
    border: none;
    background: none;
    cursor: pointer;
    padding: 2px;
  }
  .line {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0 var(--space-2);
  }
  .name {
    flex: 1;
    min-width: 8rem;
    display: flex;
    align-items: baseline;
    gap: var(--space-2);
    margin-left: -1.25rem;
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
