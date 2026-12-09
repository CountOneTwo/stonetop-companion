<!--
  A place's text (step 8.6, decided 2026-12-07, the user; GM_SCREEN.md 4b), section by section:
  - each "1d12 terrain" list is a pick-or-roll table like a monster's (MonsterPicks: chips to pick, 🎲
    to roll), where it stands; the picks are kept on your copy (`picks` / `onpicks`: a board card or a
    library copy); on a book page they last while it is open (a note says how to keep them);
  - a GM-only section (Secrets, Hooks, Dangers, Discoveries) follows hiddenContext like an arcanum's
    hidden side: folded as a spoiler where it stands (outside a character), drawn when shown (with a
    "GM only" mark), left out on a player's copy (Give to player leaves it out unless revealed).
-->
<script lang="ts">
  import type { Block, Entry, TextBlock } from '../../core/model'
  import { textIn } from '../../core/model'
  import { placeTables } from '../../core/places'
  import { bookLanguage } from '../../texts/language.svelte'
  import { t } from '../../texts/texts'
  import MonsterPicks from '../screens/campaign/MonsterPicks.svelte'
  import BlockList from './BlockList.svelte'
  import HiddenSide from './HiddenSide.svelte'
  import { useHidden } from './hiddenContext'

  let { entry, picks, onpicks }: { entry: Entry; picks?: Record<string, string[]>; onpicks?: (picks: Record<string, string[]>) => void } = $props()
  const hiddenMode = useHidden()
  const tables = $derived(placeTables(entry))
  const tableAt = $derived(new Map(tables.map((table) => [table.id, table])))
  /** A table with the tables printed inside its rows (9.5). */
  const withNested = (id: string) => {
    const table = tableAt.get(id)!
    return [table, ...tables.filter((inner) => inner.under && table.options.some((o) => o.id === inner.under))]
  }

  // The picks shown: the copy's, or (a book page) kept while it is open.
  let working: Record<string, string[]> = $state({})
  $effect(() => {
    working = { ...(picks ?? entry.picks ?? {}) }
  })
  const kept = $derived(!!onpicks)
  function changed() {
    onpicks?.($state.snapshot(working))
  }

  /** The text in sections (a heading and what follows it), each piece either plain blocks or a table. */
  type Piece = { blocks: Block[] } | { table: string }
  type Section = { heading?: TextBlock; hidden: boolean; pieces: Piece[] }
  const sections = $derived.by(() => {
    const out: Section[] = []
    let current: Section = { hidden: false, pieces: [] }
    const add = (block: Block) => {
      const last = current.pieces.at(-1)
      if (last && 'blocks' in last) last.blocks.push(block)
      else current.pieces.push({ blocks: [block] })
    }
    for (const block of entry.blocks) {
      if (block.type === 'text' && block.style === 'heading') {
        if (current.heading || current.pieces.length) out.push(current)
        current = { heading: block, hidden: !!block.hidden, pieces: [] }
        continue
      }
      if (tableAt.has(block.id)) {
        current.pieces.push({ table: block.id })
        continue
      }
      if (/^table-\d+-row-/.test(block.id) && tableAt.has(block.id.replace(/-row-\d+(?:-item-\d+)?$/, ''))) continue
      add(block)
    }
    if (current.heading || current.pieces.length) out.push(current)
    return out
  })
  // Hidden blocks are drawn by the section (folded or marked), so the lists below draw them as plain blocks.
  const plain = (blocks: Block[]) => blocks.map(({ hidden: _hidden, ...block }) => block as Block)
  const show = (section: Section) => !section.hidden || hiddenMode() !== 'hidden'
</script>

{#snippet piecesOf(section: Section)}
  {#each section.pieces as piece, index (index)}
    {#if 'table' in piece}
      <div class="table">
        <MonsterPicks {entry} tables={withNested(piece.table)} bind:picks={working} onchange={changed} />
      </div>
    {:else}
      <BlockList blocks={plain(piece.blocks)} entryId={entry.id} />
    {/if}
  {/each}
{/snippet}

{#if tables.length && !kept}<p class="keep">{t(entry.kind === 'lore' ? 'lore.keepPicks' : 'place.keepPicks')}</p>{/if}
{#each sections as section, index (section.heading?.id ?? `start-${index}`)}
  {#if show(section)}
    {#if section.hidden && hiddenMode() === 'spoiler'}
      <HiddenSide entryId={entry.id} label={`${section.heading ? textIn(section.heading.text, bookLanguage()) : ''} · ${t('place.gmOnly')}`}>
        {@render piecesOf(section)}
      </HiddenSide>
    {:else}
      {#if section.heading}
        <div class="heading" class:gm={section.hidden}>
          <BlockList blocks={plain([section.heading])} entryId={entry.id} />
          {#if section.hidden}<span class="gm-mark" title={t('place.gmOnlyHint')}>{t('place.gmOnly')}</span>{/if}
        </div>
      {/if}
      {@render piecesOf(section)}
    {/if}
  {/if}
{/each}

<style>
  .keep {
    font-size: var(--font-size-small);
    color: var(--color-muted);
    margin: var(--space-1) 0;
  }
  .table {
    margin: var(--space-2) 0;
  }
  .heading {
    position: relative;
  }
  .gm-mark {
    position: absolute;
    top: var(--space-2);
    right: 2.2rem;
    font-size: var(--font-size-small);
    color: var(--color-muted);
    border: 1px dashed var(--color-line);
    border-radius: 999px;
    padding: 0 var(--space-2);
  }
</style>
