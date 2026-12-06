<!--
  A list of moves laid out for finding things (decided 2026-12-06, core/moveOrder.ts): a short heading
  per level group ("From level 1", "From level 6") when there is more than one, A–Z within a group,
  a move that needs another of its group indented under it. `search` hides the moves that don't match.
  A move taken from another playbook (Seasoned Warrior, Versatile) is indented under the move it was
  taken with, one row per box ticked, so its text is right there (decided 2026-12-06).
-->
<script lang="ts">
  import type { CheckboxBlock, Entry } from '../../core/model'
  import { timesTicked, valueReference } from '../../core/sheet'
  import { arrangeMoves, matchesSearch } from '../../core/moveOrder'
  import { bookLanguage } from '../../texts/language.svelte'
  import { t } from '../../texts/texts'
  import BorrowSlot from './BorrowSlot.svelte'
  import EntryCard from './EntryCard.svelte'
  import { useSheet } from './sheetContext'

  let { entries, dimUntaken = false, headings = true, search = '' }: { entries: Entry[]; dimUntaken?: boolean; headings?: boolean; search?: string } = $props()
  const groups = $derived(
    arrangeMoves(entries, bookLanguage())
      .map((group) => ({ ...group, moves: group.moves.filter((m) => matchesSearch(m.entry, search, bookLanguage())) }))
      .filter((group) => group.moves.length),
  )
  const sheet = useSheet()
  /** A borrowing move's box and how many times it is ticked (one row each), on a character only. */
  function borrowing(entry: Entry): { box: CheckboxBlock; ticked: number } | undefined {
    const box = entry.blocks[0]?.type === 'checkbox' ? (entry.blocks[0] as CheckboxBlock) : undefined
    if (!box?.borrows || !sheet.playbookId) return undefined
    return { box, ticked: timesTicked(sheet.values[valueReference(entry.id, box.id)], box.startsChecked) }
  }
  const showHeadings = $derived(headings && arrangeMoves(entries, bookLanguage()).length > 1)
</script>

{#each groups as group (group.level)}
  {#if showHeadings}<h4 class="level">{t('moves.fromLevel', { level: group.level })}</h4>{/if}
  <div class="list">
    {#each group.moves as move (move.entry.id)}
      <div class="move" style:--depth={search ? 0 : move.depth} class:child={!search && move.depth > 0}>
        <EntryCard entry={move.entry} {dimUntaken} />
      </div>
      {@const borrows = borrowing(move.entry)}
      {#if borrows}
        {#each { length: borrows.ticked } as _, slot (slot)}
          <div class="move child" style:--depth={(search ? 0 : move.depth) + 1}>
            <BorrowSlot block={borrows.box} entryId={move.entry.id} {slot} />
          </div>
        {/each}
      {/if}
    {/each}
  </div>
{/each}

<style>
  .level {
    margin: var(--space-3) 0 var(--space-1);
    font-size: var(--font-size-small);
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--color-muted);
    border-bottom: 1px solid var(--color-line);
  }
  .list {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  .move {
    margin-left: calc(var(--depth) * 1.5rem);
  }
  .child {
    position: relative;
  }
  .child::before {
    content: '↳';
    position: absolute;
    left: -1.2rem;
    top: 0.5rem;
    color: var(--color-muted);
  }
</style>
