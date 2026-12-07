<!--
  One entry as a card: a move (its box with the name, then its text) or an item (its name and blocks).
  A book entry has a faint ⚑ in its corner: Report a problem (ACCURACY.md 4, step 3.4).
  A minor arcanum whose hidden side isn't shown goes by its first heading ("A rusty steel blade"), not
  its true name (step 5.3); the heading that would repeat the title isn't drawn again.
  Untaken moves are drawn lighter when `dimUntaken` is set (Moves tab and the playbook's move list on a character, INTERFACE.md A2).
-->
<script lang="ts">
  import type { CheckboxBlock, Entry } from '../../core/model'
  import { timesTicked, valueReference } from '../../core/sheet'
  import { shownName } from '../../core/arcana'
  import BlockList from './BlockList.svelte'
  import { useHidden } from './hiddenContext'
  import BookText from './BookText.svelte'
  import CheckboxView from './CheckboxView.svelte'
  import { useSheet } from './sheetContext'
  import { t } from '../../texts/texts'
  import { reports } from '../reports.svelte'
  import NoteLinks from '../screens/notes/NoteLinks.svelte'

  let { entry, dimUntaken = false }: { entry: Entry; dimUntaken?: boolean } = $props()
  const sheet = useSheet()
  // A move's first block is the box that says it's taken; its label is the move's name.
  const box = $derived(entry.blocks[0]?.type === 'checkbox' ? (entry.blocks[0] as CheckboxBlock) : undefined)
  const taken = $derived(box ? timesTicked(sheet.values[valueReference(entry.id, box.id)], box.startsChecked) > 0 : true)
  const hiddenMode = useHidden()
  const title = $derived(shownName(entry, hiddenMode() === 'shown'))
  const rest = $derived(box ? entry.blocks.slice(1) : entry.blocks.filter((b) => !(b.type === 'text' && b.style === 'heading' && b.text.en === title.en)))
</script>

<article class="card" class:dim={dimUntaken && !taken} id={entry.id}>
  {#if box}
    <CheckboxView block={box} entryId={entry.id} big />
  {:else}
    <h4><BookText text={title} /></h4>
  {/if}
  <div class="body"><BlockList blocks={rest} entryId={entry.id} /></div>
  <NoteLinks entryId={entry.id} hoverAdd />
  {#if entry.source.type === 'book'}
    <button type="button" class="report" title={t('report.button')} aria-label={t('report.button')} onclick={() => reports.open(entry)}>⚑</button>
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
  .report {
    position: absolute;
    top: var(--space-1);
    right: var(--space-1);
    border: none;
    background: none;
    color: var(--color-muted);
    opacity: 0.35;
    font-size: 0.9rem;
    cursor: pointer;
    padding: 2px 4px;
  }
  .report:hover,
  .report:focus-visible {
    opacity: 1;
    color: var(--color-accent);
  }
  .dim {
    opacity: 0.55;
  }
  /* "+ Note" only while the card is hovered or focused, on a PC (decided 2026-12-07, the user). */
  @media (hover: hover) and (pointer: fine) {
    .card:not(:hover):not(:focus-within) :global(.hover-add .add-holder) {
      display: none;
    }
    .card:not(:hover):not(:focus-within) :global(.only-add) {
      display: none;
    }
  }
  h4 {
    margin: var(--space-2) 0 0;
    color: var(--color-accent);
  }
  .body :global(p) {
    margin: var(--space-1) 0;
  }
</style>
