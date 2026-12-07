<!--
  A card's content with the strip down its right edge (step 8.5c, decided 2026-12-07, the user): the ⚑
  (Report a problem, for book entries), under it a faint 🗒+ to link a note, then the linked notes
  stacked downward. Nothing appears or moves on hover; with many notes the strip grows and the card
  gets taller. Used by every card that can take notes; a card inside another card (a move's choice)
  draws no second strip.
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
    children,
  }: {
    /** What a note links to (core/notes.ts linkKey). */
    noteKey: string
    /** More keys whose notes are shown here too (e.g. a board card's entry). */
    also?: string[]
    /** A book entry: its ⚑ Report a problem. */
    report?: Entry
    children: Snippet
  } = $props()
  const inner = getContext<boolean>(railed) ?? false
  setContext(railed, true)
  const flag = $derived(report?.source.type === 'book' ? report : undefined)
</script>

{#if inner || (!notes.scope && !flag)}
  {@render children()}
{:else}
  <div class="rail-card">
    <div class="main">{@render children()}</div>
    <div class="strip">
      {#if flag}<button type="button" class="report" title={t('report.button')} aria-label={t('report.button')} onclick={() => reports.open(flag)}>⚑</button>{/if}
      <NoteLinks entryId={noteKey} {also} rail />
    </div>
  </div>
{/if}

<style>
  .rail-card {
    container: railcard / inline-size;
    display: flex;
    gap: var(--space-1);
    align-items: flex-start;
  }
  .main {
    flex: 1;
    min-width: 0;
  }
  .strip {
    flex: none;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 2px;
    margin-right: calc(-1 * var(--space-2));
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
