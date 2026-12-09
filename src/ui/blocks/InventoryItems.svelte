<!--
  The Inventory insert's item lists on a character (step 10.2, decided 2026-12-09, the user: "carried
  first", on the Gear tab and the Inserts tab): what is marked (◇ or □ ticked, or a ○ in use) as the
  list, and under it "From the book's list (n) ▸", which unfolds the book's whole list, unchanged
  (marked items included, so a row never jumps away while you tick it), to mark more. With nothing
  marked yet (a new character, Outfit) the book's list starts unfolded.
-->
<script lang="ts">
  import { untrack } from 'svelte'
  import type { Entry, EntryListBlock } from '../../core/model'
  import { timesTicked, valueReference } from '../../core/sheet'
  import { t } from '../../texts/texts'
  import ItemList from './ItemList.svelte'
  import { useSheet } from './sheetContext'

  let { block, entries }: { block: EntryListBlock; entries: Entry[] } = $props()
  const sheet = useSheet()
  function isMarked(entry: Entry): boolean {
    return entry.blocks.some((b) => (b.type === 'item' || b.type === 'track') && timesTicked(sheet.values[valueReference(entry.id, b.id)]) > 0)
  }
  const marked = $derived(entries.filter(isMarked))
  // Decided once, when the list is first drawn: open while nothing is marked.
  let open = $state(untrack(() => entries.every((e) => !isMarked(e))))
</script>

{#if marked.length}
  <ItemList entries={marked} />
{:else if !open}
  <p class="none">{t('gear.noneMarked')}</p>
{/if}
<button type="button" class="more" aria-expanded={open} onclick={() => (open = !open)}>
  <span class="chevron" class:open aria-hidden="true"></span>
  {t('gear.fromBookList', { count: entries.length })}
</button>
{#if open}
  <div class="book"><ItemList {entries} groups={block.groups} /></div>
{/if}

<style>
  .none {
    margin: var(--space-1) 0;
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  .more {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    margin: var(--space-1) 0;
    padding: var(--space-1) var(--space-2);
    font: inherit;
    font-size: var(--font-size-small);
    border: 1px solid var(--color-line);
    border-radius: 1rem;
    background: var(--color-card);
    color: var(--color-ink);
    cursor: pointer;
  }
  .chevron {
    width: 0.45rem;
    height: 0.45rem;
    border-right: 2px solid var(--color-accent);
    border-bottom: 2px solid var(--color-accent);
    transform: rotate(-45deg);
    transition: transform 0.15s;
  }
  .chevron.open {
    transform: rotate(45deg);
  }
  .book {
    padding-left: var(--space-2);
    border-left: 2px solid var(--color-line);
  }
</style>
