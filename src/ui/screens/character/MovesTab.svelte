<!--
  Moves tab (INTERFACE.md A2): every move the character can make, by category. A row of boxes on top
  shows or hides each category (remembered per character on this device). The character's own
  moves: taken first, untaken greyed out; "Only taken moves" hides the untaken ones (remembered per
  character too; new moves can still be taken there by switching it off, or on the Playbook tab).
  A search box on top filters every category shown (decided 2026-12-06). The own moves, taken and
  untaken each, are laid out like the Playbook tab (MoveList: level groups, A–Z, needs-another
  indented). Moves taken from other playbooks (Seasoned Warrior, Versatile) have a category of their
  own after the playbook's. Rolling from a move comes in step 3.3.
-->
<script lang="ts">
  import type { Character, CheckboxBlock, Entry } from '../../../core/model'
  import { textIn } from '../../../core/model'
  import { timesTicked, valueReference } from '../../../core/sheet'
  import { borrowedMoves } from '../../../core/borrowedMoves'
  import { matchesSearch } from '../../../core/moveOrder'
  import { getEntry } from '../../../content/library'
  import { bookLanguage } from '../../../texts/language.svelte'
  import { t } from '../../../texts/texts'
  import EntryCard from '../../blocks/EntryCard.svelte'
  import MoveList from '../../blocks/MoveList.svelte'
  import SearchBox from '../../blocks/SearchBox.svelte'
  import { useSheet } from '../../blocks/sheetContext'
  import { loadPref, savePref } from '../../devicePrefs'
  import { moveCategories, type MoveCategory } from './moveCategories'

  let { character }: { character: Character } = $props()
  const sheet = useSheet()
  const categories = $derived.by(() => {
    const all = moveCategories(character)
    const borrowed = borrowedMoves(getEntry(character.playbookId), sheet.values, getEntry).map((b) => b.move.id)
    if (!borrowed.length) return all
    const at = all.findIndex((c) => c.id === character.playbookId) + 1
    return [...all.slice(0, at), { id: 'borrowed', title: { textKey: 'moves.borrowed' }, entryIds: borrowed, own: true }, ...all.slice(at)]
  })
  const prefKey = $derived(`moves-hidden/${character.id}`)
  let hidden: string[] = $state([])
  $effect(() => {
    hidden = loadPref<string[]>(prefKey, ['special-move', 'expedition-move', 'homefront-move', 'follower-move'])
  })

  const takenOnlyKey = $derived(`moves-taken-only/${character.id}`)
  let takenOnly = $state(false)
  $effect(() => {
    takenOnly = loadPref<boolean>(takenOnlyKey, false)
  })
  function toggleTakenOnly() {
    takenOnly = !takenOnly
    savePref(takenOnlyKey, takenOnly)
  }

  function toggle(id: string) {
    hidden = hidden.includes(id) ? hidden.filter((h) => h !== id) : [...hidden, id]
    savePref(prefKey, hidden)
  }
  const titleOf = (category: MoveCategory) => ('textKey' in category.title ? t(category.title.textKey) : textIn(category.title, bookLanguage()))
  function isTaken(entry: Entry) {
    const box = entry.blocks[0]?.type === 'checkbox' ? (entry.blocks[0] as CheckboxBlock) : undefined
    return box ? timesTicked(sheet.values[valueReference(entry.id, box.id)], box.startsChecked) > 0 : false
  }
  let search = $state('')
  /** A category's moves that match the search; the character's own: taken, then (unless taken only) untaken. */
  function split(category: MoveCategory): { taken: Entry[]; rest: Entry[] } {
    const entries = category.entryIds.map(getEntry).filter((e) => e !== undefined).filter((e) => matchesSearch(e, search, bookLanguage()))
    if (!category.own) return { taken: [], rest: entries }
    return { taken: entries.filter(isTaken), rest: takenOnly ? [] : entries.filter((e) => !isTaken(e)) }
  }
</script>

<div class="filters" role="group" aria-label={t('moves.show')}>
  {#each categories as category (category.id)}
    <label class:off={hidden.includes(category.id)}>
      <input type="checkbox" checked={!hidden.includes(category.id)} onchange={() => toggle(category.id)} />
      {titleOf(category)}
    </label>
  {/each}
  <label class="taken-only" class:off={!takenOnly}>
    <input type="checkbox" checked={takenOnly} onchange={toggleTakenOnly} />
    {t('moves.takenOnly')}
  </label>
</div>

<SearchBox bind:value={search} label={t('moves.search')} />

{#each categories.filter((c) => !hidden.includes(c.id)) as category (category.id)}
  {@const { taken, rest } = split(category)}
  {#if taken.length || rest.length}
  <section>
    <h3>{titleOf(category)}</h3>
    {#if category.own}
      {#if taken.length}<MoveList entries={taken} headings={false} />{/if}
      {#if rest.length}<div class="rest"><MoveList entries={rest} dimUntaken /></div>{/if}
    {:else}
      <div class="list">
        {#each rest as entry (entry.id)}
          <EntryCard {entry} />
        {/each}
      </div>
    {/if}
  </section>
  {/if}
{/each}

{#if search.trim() && categories.filter((c) => !hidden.includes(c.id)).every((c) => { const { taken, rest } = split(c); return !taken.length && !rest.length })}
  <p class="none">{t('moves.noMatch')}</p>
{/if}

<style>
  .filters {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
  }
  label {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    padding: var(--space-1) var(--space-2);
    border: 1px solid var(--color-line);
    border-radius: 999px;
    background: var(--color-card);
    font-size: var(--font-size-small);
    cursor: pointer;
  }
  .taken-only {
    margin-left: auto;
    border-style: dashed;
  }
  .off {
    color: var(--color-muted);
    background: transparent;
  }
  h3 {
    color: var(--color-accent);
    border-bottom: 1px solid var(--color-line);
    margin: var(--space-4) 0 var(--space-2);
  }
  .none {
    color: var(--color-muted);
  }
  .rest {
    margin-top: var(--space-2);
  }
  .list {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
</style>
