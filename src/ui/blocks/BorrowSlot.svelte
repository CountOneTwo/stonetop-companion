<!--
  One box of a move that lets you take another playbook's move (Seasoned Warrior, Versatile; decided
  2026-12-06), drawn indented under that move: a line saying where it comes from (with Change and
  Remove) and the picked move's full card, or a button to choose one. The list offers, by playbook, only
  the moves the character otherwise qualifies for (core/borrowedMoves.ts), with a search box and the
  text of the move marked. Picking ticks that move, so it counts as taken and shows on the Moves tab.
-->
<script lang="ts">
  import { borrowableMoves, borrowReference, pickBorrowed } from '../../core/borrowedMoves'
  import { textIn, type CheckboxBlock, type Entry, type TextBlock } from '../../core/model'
  import { matchesSearch } from '../../core/moveOrder'
  import { listedEntryIds } from '../../core/sheet'
  import { playbooks } from '../../content/library'
  import { bookLanguage } from '../../texts/language.svelte'
  import { t } from '../../texts/texts'
  import Dialog from './Dialog.svelte'
  import EntryCard from './EntryCard.svelte'
  import SearchBox from './SearchBox.svelte'
  import { useSheet } from './sheetContext'
  import TextView from './TextView.svelte'

  let { block, entryId, slot }: { block: CheckboxBlock; entryId: string; slot: number } = $props()
  const sheet = useSheet()
  const picked = $derived.by(() => {
    const id = sheet.values[borrowReference(entryId, block, slot)]
    return typeof id === 'string' ? sheet.entry(id) : undefined
  })
  const playbookOf = (move: Entry) => playbooks.find((p) => listedEntryIds(p).includes(move.id))
  const name = (entry: Entry | undefined) => (entry ? textIn(entry.name, bookLanguage()) : '')

  let open = $state(false)
  let choice: string | undefined = $state()
  let search = $state('')
  const groups = $derived.by(() => {
    const own = sheet.playbookId ? sheet.entry(sheet.playbookId) : undefined
    if (!open || !own) return []
    return borrowableMoves(block, own, playbooks, sheet.values, sheet.entry)
      .map((group) => ({ ...group, moves: group.moves.filter((move) => matchesSearch(move, search, bookLanguage())) }))
      .filter((group) => group.moves.length)
  })
  const chosen = $derived(choice ? sheet.entry(choice) : undefined)
  const chosenText = $derived((chosen?.blocks ?? []).filter((b): b is TextBlock => b.type === 'text' && b.style !== 'heading'))

  function begin() {
    choice = undefined
    search = ''
    open = true
  }
  function take(moveId: string | undefined) {
    const via = sheet.entry(entryId)
    if (!via) return
    for (const [reference, value] of pickBorrowed(via, block, slot, moveId, sheet.values, sheet.entry)) sheet.set(reference, value)
  }
</script>

<div class="slot">
  <span class="which">{t('borrow.slot', { n: slot + 1, via: name(sheet.entry(entryId)) })}</span>
  {#if picked}
    <span class="from">{t('borrow.from', { playbook: name(playbookOf(picked)) })}</span>
    {#if !sheet.readonly}
      <button type="button" class="quiet" onclick={begin}>{t('borrow.change')}</button>
      <button type="button" class="quiet" onclick={() => take(undefined)}>{t('borrow.remove')}</button>
    {/if}
  {:else if !sheet.readonly}
    <button type="button" class="choose" onclick={begin}>{t('borrow.choose')}</button>
  {/if}
</div>
{#if picked}<EntryCard entry={picked} />{/if}

<Dialog title={t('borrow.title')} bind:open confirmLabel={t('borrow.take')} confirmDisabled={!choice} onconfirm={() => take(choice)}>
  <SearchBox bind:value={search} label={t('moves.search')} />
  <div class="list">
    {#each groups as group (group.playbook.id)}
      <h3>{name(group.playbook)}</h3>
      {#each group.moves as move (move.id)}
        <button type="button" class="move" class:chosen={choice === move.id} aria-pressed={choice === move.id} onclick={() => (choice = move.id)}>{name(move)}</button>
      {/each}
    {:else}
      <p class="none">{t('borrow.none')}</p>
    {/each}
  </div>
  {#if chosen}
    <div class="text">
      {#each chosenText as text (text.id)}<TextView block={text} />{/each}
    </div>
  {/if}
</Dialog>

<style>
  .slot {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 var(--space-2);
    margin: 0 0 var(--space-1);
  }
  .which,
  .from {
    color: var(--color-muted);
    font-size: var(--font-size-small);
  }
  button {
    font: inherit;
    cursor: pointer;
  }
  .quiet {
    border: none;
    background: none;
    color: var(--color-accent);
    padding: 0;
    font-size: var(--font-size-small);
    text-decoration: underline;
  }
  .choose {
    border: 1px solid var(--color-accent);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: var(--color-accent);
    padding: 1px var(--space-2);
  }
  .list {
    max-height: 40vh;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  h3 {
    margin: var(--space-2) 0 0;
    font-size: 1rem;
    border-bottom: 1px solid var(--color-line);
  }
  .move {
    text-align: left;
    border: 1px solid transparent;
    border-radius: var(--radius-small);
    background: none;
    color: var(--color-ink);
    padding: 2px var(--space-2);
  }
  .move.chosen {
    border-color: var(--color-accent);
    background: var(--color-accent);
    color: var(--color-on-accent);
  }
  .none {
    color: var(--color-muted);
  }
  .text {
    border-top: 1px solid var(--color-line);
    padding-top: var(--space-2);
    max-height: 30vh;
    overflow-y: auto;
    font-size: var(--font-size-small);
  }
</style>
