<!--
  An entry in book form: its name and all its blocks in book order (INTERFACE.md A2, Playbook tab).
  With `spread`, wide screens show it as two columns, like the paper sheet's two pages.
  The header has the strip (step 8.5c): ⚑ and notes on the whole entry.
-->
<script lang="ts">
  import type { Entry } from '../../core/model'
  import BlockList from './BlockList.svelte'
  import BookText from './BookText.svelte'
  import { t } from '../../texts/texts'
  import RailCard from './RailCard.svelte'

  let { entry, spread = false }: { entry: Entry; spread?: boolean } = $props()
  const page = $derived(
    entry.source.type !== 'book' ? '' : entry.source.page ? t('source.bookPage', { book: entry.source.book, page: entry.source.page }) : t('source.book', { book: entry.source.book }),
  )
</script>

<article class="book" class:spread>
  <RailCard noteKey={entry.id} report={entry}>
    <header>
      <h2><BookText text={entry.name} /></h2>
      {#if page}<span class="source">{page}</span>{/if}
    </header>
  </RailCard>
  <div class="pages"><BlockList blocks={entry.blocks} entryId={entry.id} /></div>
</article>

<style>
  header {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-2);
  }
  /* Headings in ink; brown is for things to tap (step 10.6). */
  h2 {
    margin: var(--space-2) 0;
    color: var(--color-ink);
    font-size: 1.5rem;
  }
  .source {
    font-size: var(--font-size-small);
    color: var(--color-muted);
    white-space: nowrap;
  }
  @media (min-width: 1000px) {
    .spread .pages {
      columns: 2;
      column-gap: var(--space-6);
      column-rule: 1px solid var(--color-line);
    }
    .spread .pages :global(.card),
    .spread .pages :global(fieldset),
    .spread .pages :global(.pairs) {
      break-inside: avoid;
    }
  }
</style>
