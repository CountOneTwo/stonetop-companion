<!--
  A card's content with its strip (step 8.5c, decided 2026-12-07, the user): the ⚑ (Report a problem,
  for book entries), a faint 🗒+ to link a note, then the linked notes. Since 9.4 (97 d) the strip is a
  row at the top right, in the card's label line, never a column down the edge. Nothing appears or
  moves on hover. Used by every card that can take notes; a card inside another card (a move's choice)
  draws no second strip.
  `header` (step 8.5f, the Sheet tab's zones): the strip lies in that header line instead, as a row at
  its right end, so it takes no width from the content below (the Stats zone on a phone).
-->
<script lang="ts" module>
  const railed = Symbol('railed')
</script>

<script lang="ts">
  import { getContext, setContext, type Snippet } from 'svelte'
  import type { Entry } from '../../core/model'
  import { t } from '../../texts/texts'
  import { notes } from '../notes.svelte'
  import { reports } from '../reports.svelte'
  import NoteLinks from '../screens/notes/NoteLinks.svelte'

  let {
    noteKey,
    also = [],
    report,
    header,
    children,
  }: {
    /** What a note links to (core/notes.ts linkKey). */
    noteKey: string
    /** More keys whose notes are shown here too (e.g. a board card's entry). */
    also?: string[]
    /** A book entry: its ⚑ Report a problem. */
    report?: Entry
    /** A header line: the strip goes at its right end instead of down the edge. */
    header?: Snippet
    children: Snippet
  } = $props()
  const inner = getContext<boolean>(railed) ?? false
  setContext(railed, true)
  const flag = $derived(report?.source.type === 'book' ? report : undefined)
</script>

{#if inner || (!notes.scope && !flag)}
  {#if header}{@render header()}{/if}
  {@render children()}
{:else if header}
  <div class="rail-head">
    <div class="main">{@render header()}</div>
    <div class="strip row">
      {#if flag}<button type="button" class="report" title={t('report.button')} aria-label={t('report.button')} onclick={() => reports.open(flag)}>⚑</button>{/if}
      <NoteLinks entryId={noteKey} {also} rail row />
    </div>
  </div>
  {@render children()}
{:else}
  <div class="rail-card">
    <div class="strip row float">
      {#if flag}<button type="button" class="report" title={t('report.button')} aria-label={t('report.button')} onclick={() => reports.open(flag)}>⚑</button>{/if}
      <NoteLinks entryId={noteKey} {also} rail row />
    </div>
    {@render children()}
  </div>
{/if}

<style>
  /* The strip floats at the top right, in the card's label line (9.4, decided 2026-12-08): the title
     wraps beside it, everything below gets the card's full width. */
  .rail-card {
    container: railcard / inline-size;
    display: flow-root;
  }
  .strip.float {
    float: right;
    max-width: 60%;
    margin: 0 calc(-1 * var(--space-1)) 0 var(--space-1);
  }
  .main {
    flex: 1;
    min-width: 0;
  }
  .strip {
    flex: 0 1 auto;
    min-width: 0;
    max-width: 60%;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 2px;
    margin-right: calc(-1 * var(--space-2));
  }
  .rail-head {
    container: railcard / inline-size;
    display: flex;
    align-items: flex-end;
    gap: var(--space-1);
  }
  .strip.row {
    flex-direction: row;
    align-items: center;
    flex-wrap: wrap;
    justify-content: flex-end;
    margin-right: 0;
  }
  .report {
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
</style>
