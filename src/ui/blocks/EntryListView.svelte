<!--
  A list of other entries, e.g. a playbook's moves or the Inventory's items, each drawn as a card.
  On a character's sheet, untaken moves are greyed out but stay visible (decided 2026-12-06).
  Moves are laid out by level group, A–Z, with a move that needs another under it, and a long list
  has a search box (MoveList, decided 2026-12-06). Inventory items are compact rows in columns (ItemList); other entries are cards, in the book's order.
-->
<script lang="ts">
  import type { Entry, EntryListBlock } from '../../core/model'
  import { matchesSearch } from '../../core/moveOrder'
  import { bookLanguage } from '../../texts/language.svelte'
  import { t } from '../../texts/texts'
  import EntryCard from './EntryCard.svelte'
  import ItemList from './ItemList.svelte'
  import InventoryItems from './InventoryItems.svelte'
  import { getEntry, inventoryInsertId } from '../../content/library'
  import MoveList from './MoveList.svelte'
  import SearchBox from './SearchBox.svelte'
  import MoveCount from './MoveCount.svelte'
  import { useSheet } from './sheetContext'

  let { block }: { block: EntryListBlock } = $props()
  const sheet = useSheet()
  const entries = $derived(block.entryIds.map((id) => sheet.entry(id)).filter((e): e is Entry => e !== undefined))
  const items = $derived(entries.length > 0 && entries.every((e) => e.kind === 'item'))
  const moves = $derived(entries.length > 0 && entries.every((e) => e.kind === 'move'))
  /** The open character's own playbook moves: the move count shows on top (step 8.1). */
  const playbookMoves = $derived(moves && !!sheet.playbookId && block.entryIds.some((id) => sheet.entry(sheet.playbookId!)?.links.includes(id)) && block.id === 'moves')
  /** The Inventory insert's item lists on a character: carried first, the book's list folded (step 10.2). */
  const carriedFirst = $derived(items && !!sheet.playbookId && !!getEntry(inventoryInsertId)?.blocks.some((b) => b.type === 'entry-list' && b.id === block.id && b.entryIds[0] === block.entryIds[0]))
  let search = $state('')
  const nothingFound = $derived(search.trim() !== '' && !entries.some((e) => matchesSearch(e, search, bookLanguage())))
</script>

{#if moves}
  {#if playbookMoves}<MoveCount />{/if}
  {#if entries.length >= 8}<SearchBox bind:value={search} label={t('moves.search')} />{/if}
  <MoveList {entries} {search} dimUntaken={!sheet.readonly} />
  {#if nothingFound}<p class="none">{t('moves.noMatch')}</p>{/if}
{:else if carriedFirst}
  <InventoryItems {block} {entries} />
{:else if items}
  <ItemList {entries} groups={block.groups} />
{:else}
  <div class="entry-list">
    {#each entries as entry (entry.id)}
      <EntryCard {entry} dimUntaken={!sheet.readonly} />
    {/each}
  </div>
{/if}

<style>
  .entry-list {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    margin: var(--space-2) 0;
  }
  .none {
    color: var(--color-muted);
  }
</style>
