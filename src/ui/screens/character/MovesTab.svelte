<!--
  Moves tab (INTERFACE.md A2): every move the character can make, by category. A row of boxes on top
  shows or hides each category (remembered per character on this device). The character's own
  moves: taken first, untaken greyed out; "Only taken moves" hides the untaken ones (remembered per
  character too; new moves can still be taken there by switching it off, or on the Playbook tab).
  A search box on top filters every category; while searching, hidden categories are searched too,
  marked "hidden" with a button to show them (step 3.2, OPEN_QUESTIONS 52). The own moves, taken and
  untaken each, are laid out like the Playbook tab (MoveList: level groups, A–Z, needs-another
  indented; a move taken from another playbook under the move it was taken with). Rolling from a move
  comes in step 3.3. First of all, "From background": the background picked, with what it gives (some
  backgrounds are a move of their own, like the Heavy's Sheriff; rollable like a move; decided 2026-12-06).
  Each arcanum the character holds has a category after the inserts: its rolling rules and named moves,
  the hidden side's only once revealed (ArcanumMoves, decided 2026-12-06).
  Step 8.5e (decided 2026-12-07, the user): drag the category chips to set the order of the lists
  (a long press first on a touch screen), and "Names only" folds every move to its name and 🎲 (EntryCard,
  foldContext.ts); both remembered per character, with the moves you unfolded. Step 8.5f: the background is
  an EntryCard too (its name in the card, under a plain "From background" heading), so it folds like a
  move (id 'background' in the unfolded list) and takes notes on the playbook's background part.
-->
<script lang="ts">
  import type { Character, CheckboxBlock, ChoiceBlock, Entry } from '../../../core/model'
  import { textIn } from '../../../core/model'
  import { timesTicked, valueReference } from '../../../core/sheet'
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
  import MoveCount from '../../blocks/MoveCount.svelte'
  import { backgroundOf } from '../../../core/creation'
  import { normalize, textsOf } from '../../../core/finder'
  import BlockList from '../../blocks/BlockList.svelte'
  import ArcanumMoves from './ArcanumMoves.svelte'
  import { arcanumMoves } from '../../../core/arcana'
  import type { Fold } from '../../blocks/foldContext'
  import FoldScope from '../../blocks/FoldScope.svelte'
  import { linkKey } from '../../../core/notes'

  let { character }: { character: Character } = $props()
  const sheet = useSheet()
  const categories = $derived(moveCategories(character))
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

  /** The order of the lists (and chips): the one saved, with any new category at its usual place. */
  const orderKey = $derived(`moves-order/${character.id}`)
  let saved: string[] = $state([])
  $effect(() => {
    saved = loadPref<string[]>(orderKey, [])
  })
  const order = $derived.by(() => {
    const usual = [...(background ? ['background'] : []), ...categories.map((c) => c.id)]
    const out = saved.filter((id) => usual.includes(id))
    usual.forEach((id, index) => {
      if (out.includes(id)) return
      const before = usual.slice(0, index).reverse().find((b) => out.includes(b))
      out.splice(before ? out.indexOf(before) + 1 : 0, 0, id)
    })
    return out
  })
  const categoryOf = (id: string) => categories.find((c) => c.id === id)

  // Names only, per category (step 10.1): the categories whose moves fold to their names. Saved before
  // step 10.1 as one box for all (true / false); a new character starts with the basic, special and
  // expedition moves folded (saved when it's made, StartScreen), so an existing one keeps its choice.
  const namesOnlyKey = $derived(`moves-names-only/${character.id}`)
  const unfoldedKey = $derived(`moves-unfolded/${character.id}`)
  let namesOnlySaved = $state<string[] | boolean>(false)
  let unfolded: string[] = $state([])
  // Every move folds on its own (2026-12-12, the user: "all moves, no matter the source, should be
  // collapsible"): where Names only is off, the moves folded by hand are kept here.
  const collapsedKey = $derived(`moves-collapsed/${character.id}`)
  let collapsed: string[] = $state([])
  $effect(() => {
    namesOnlySaved = loadPref<string[] | boolean>(namesOnlyKey, false)
    unfolded = loadPref<string[]>(unfoldedKey, [])
    collapsed = loadPref<string[]>(collapsedKey, [])
  })
  const folded = $derived(namesOnlySaved === true ? order : namesOnlySaved === false ? [] : namesOnlySaved)
  const allFolded = $derived(order.every((id) => folded.includes(id)))
  const someFolded = $derived(order.some((id) => folded.includes(id)))
  function saveFolded(next: string[]) {
    namesOnlySaved = next
    savePref(namesOnlyKey, next)
  }
  function toggleNamesOnly() {
    saveFolded(allFolded ? [] : [...order])
  }
  function toggleCategoryFold(id: string) {
    saveFolded(folded.includes(id) ? folded.filter((f) => f !== id) : [...folded, id])
  }
  function foldOf(id: string): Fold {
    return {
      on: () => true,
      open: (entryId) => (folded.includes(id) ? unfolded.includes(entryId) : !collapsed.includes(entryId)),
      toggle: (entryId) => {
        if (folded.includes(id)) {
          unfolded = unfolded.includes(entryId) ? unfolded.filter((u) => u !== entryId) : [...unfolded, entryId]
          savePref(unfoldedKey, unfolded)
        } else {
          collapsed = collapsed.includes(entryId) ? collapsed.filter((c) => c !== entryId) : [...collapsed, entryId]
          savePref(collapsedKey, collapsed)
        }
      },
    }
  }
  /** The category boxes (show/hide, drag order) open under the filter line. */
  let categoriesOpen = $state(false)
  const shownCount = $derived(order.filter((id) => !hidden.includes(id)).length)


  // Dragging a chip: past a few pixels with a mouse, after a long press on a touch screen.
  let dragging: string | undefined = $state()
  let justDragged = false
  function chipDown(event: PointerEvent, id: string) {
    if (event.button !== 0) return
    const start = { x: event.clientX, y: event.clientY }
    const touch = event.pointerType !== 'mouse'
    let armed = !touch
    let active = false
    let current = order
    const timer = touch ? setTimeout(() => { armed = true; active = true; dragging = id; navigator.vibrate?.(15) }, 350) : undefined
    const move = (e: PointerEvent) => {
      const distance = Math.hypot(e.clientX - start.x, e.clientY - start.y)
      if (!active) {
        if (!armed) return distance > 8 ? stop() : undefined
        if (distance < 6) return
        active = true
        dragging = id
      }
      const over = (document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-chip]') as HTMLElement | null)?.dataset.chip
      if (!over || over === id) return
      const next = current.filter((c) => c !== id)
      next.splice(current.indexOf(over), 0, id)
      current = next
      saved = next
    }
    const touchMove = (e: TouchEvent) => active && e.preventDefault()
    const done = () => {
      if (active) {
        savePref(orderKey, current)
        justDragged = true
        setTimeout(() => (justDragged = false), 50)
      }
      stop()
    }
    function stop() {
      clearTimeout(timer)
      dragging = undefined
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', done)
      window.removeEventListener('pointercancel', stop)
      window.removeEventListener('touchmove', touchMove)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', done)
    window.addEventListener('pointercancel', stop)
    window.addEventListener('touchmove', touchMove, { passive: false })
  }
  /** The click that ends a drag doesn't also switch the category on or off. */
  function chipClick(event: MouseEvent) {
    if (justDragged) event.preventDefault()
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
  /** The background picked, with its text (drawn as on the Playbook tab). */
  const background = $derived.by(() => {
    const playbook = getEntry(character.playbookId)
    const choice = playbook?.blocks.find((b): b is ChoiceBlock => b.type === 'choice' && b.id === 'background')
    const id = playbook ? backgroundOf(playbook, sheet.values) : undefined
    const option = choice?.options.find((o) => o.id === id)
    if (!playbook || !option?.details?.length) return undefined
    // Drawn as a card of its own (step 8.5f): the option's name and its text, the playbook's values.
    const card: Entry = { ...playbook, id: 'background', kind: playbook.kind, name: option.label, blocks: option.details }
    return { playbook, option, details: option.details, card }
  })
  const backgroundShown = $derived.by(() => {
    if (!background) return false
    const query = normalize(search.trim())
    if (query) return normalize([textIn(background.option.label, bookLanguage()), ...textsOf(background.details, bookLanguage())].join(' ')).includes(query)
    return !hidden.includes('background')
  })
  /** The categories listed: the ones shown, and while searching every one (hidden ones marked). */
  const listed = $derived(categories.filter((c) => !hidden.includes(c.id) || search.trim() !== ''))
  /** A category's moves that match the search; the character's own: taken, then (unless taken only) untaken. */
  function split(category: MoveCategory): { taken: Entry[]; rest: Entry[]; rules: Entry[] } {
    const entries = category.entryIds.map(getEntry).filter((e) => e !== undefined).filter((e) => matchesSearch(e, search, bookLanguage()))
    if (!category.own) return { taken: [], rest: entries, rules: [] }
    const held = category.arcanum
    const rules = held ? arcanumMoves(held.entry, !!held.item.revealed, getEntry).rules.filter((r) => matchesSearch(r, search, bookLanguage())) : []
    return {
      taken: entries.filter(isTaken),
      rest: takenOnly ? [] : entries.filter((e) => !isTaken(e)),
      rules,
    }
  }
</script>

<!-- One filter line (step 10.1): search, the categories behind a chip, Names only, Taken only, the move count. -->
<div class="line">
  <SearchBox bind:value={search} label={t('moves.search')} />
  <div class="toggles">
    <button type="button" class="pill" class:on={categoriesOpen} aria-expanded={categoriesOpen} onclick={() => (categoriesOpen = !categoriesOpen)}>
      {t('moves.showCount', { shown: shownCount, all: order.length })} <span class="caret" aria-hidden="true">{categoriesOpen ? '▴' : '▾'}</span>
    </button>
    <label class="pill" class:on={allFolded} class:some={someFolded && !allFolded} title={someFolded && !allFolded ? t('moves.namesOnlySome') : undefined}>
      <input type="checkbox" checked={allFolded} indeterminate={someFolded && !allFolded} onchange={toggleNamesOnly} />
      {t('moves.namesOnly')}
    </label>
    <label class="pill" class:on={takenOnly} title={t('moves.takenOnly')}>
      <input type="checkbox" checked={takenOnly} onchange={toggleTakenOnly} />
      {t('moves.takenOnlyChip')}
    </label>
    <MoveCount compact />
  </div>
</div>

{#if categoriesOpen}
  <div class="filters" role="group" aria-label={t('moves.show')}>
    {#each order as id (id)}
      {@const category = categoryOf(id)}
      <label class="chip" class:off={hidden.includes(id)} class:dragging={dragging === id} data-chip={id} title={t('moves.dragHint')} onpointerdown={(e) => chipDown(e, id)} onclickcapture={chipClick}>
        <input type="checkbox" checked={!hidden.includes(id)} onchange={() => toggle(id)} />
        {category ? titleOf(category) : t('moves.fromBackground')}
      </label>
    {/each}
    <p class="drag-hint">{t('moves.dragHint')}</p>
  </div>
{/if}

{#snippet foldToggle(id: string)}
  <button type="button" class="fold-cat compact" class:on={folded.includes(id)} aria-pressed={folded.includes(id)} title={t(folded.includes(id) ? 'moves.unfoldCategory' : 'moves.foldCategory')} onclick={() => toggleCategoryFold(id)}>{t('moves.namesOnly')}</button>
{/snippet}

{#each order as id (id)}
{#if id === 'background'}
{#if background && backgroundShown}
  <section>
    <h3>
      <span class="title">{t('moves.fromBackground')}</span>
      {#if hidden.includes('background')}
        <span class="hidden-note">{t('moves.hiddenCategory')}</span>
        <button type="button" class="show" onclick={() => toggle('background')}>{t('moves.showCategory')}</button>
      {/if}
      {@render foldToggle('background')}
    </h3>
    <FoldScope fold={foldOf('background')}>
      <EntryCard entry={background.card} part={{ entryId: background.playbook.id, owner: background.option.label.en, noteKey: linkKey({ kind: 'block', entryId: background.playbook.id, blockId: 'background' }) }} />
    </FoldScope>
  </section>
{/if}
{:else if categoryOf(id) && listed.includes(categoryOf(id)!)}
  {@const category = categoryOf(id)!}
  {@const { taken, rest, rules } = split(category)}
  {#if taken.length || rest.length || rules.length || (category.arcanum && !search.trim())}
  <section>
    <h3>
      <span class="title">{titleOf(category)}</span>
      {#if hidden.includes(category.id)}
        <span class="hidden-note">{t('moves.hiddenCategory')}</span>
        <button type="button" class="show" onclick={() => toggle(category.id)}>{t('moves.showCategory')}</button>
      {/if}
      {@render foldToggle(category.id)}
    </h3>
    <FoldScope fold={foldOf(category.id)}>
    {#if category.arcanum}
      <ArcanumMoves item={category.arcanum.item} {rules} {taken} {rest} searching={search.trim() !== ''} />
    {:else if category.own}
      {#if taken.length}<MoveList entries={taken} headings={false} />{/if}
      {#if rest.length}<div class="rest"><MoveList entries={rest} dimUntaken /></div>{/if}
    {:else}
      <div class="list">
        {#each rest as entry (entry.id)}
          <EntryCard {entry} />
        {/each}
      </div>
    {/if}
    </FoldScope>
  </section>
  {/if}
{/if}
{/each}

{#if search.trim() && !backgroundShown && listed.every((c) => { const { taken, rest, rules } = split(c); return !taken.length && !rest.length && !rules.length })}
  <p class="none">{t('moves.noMatch')}</p>
{/if}

<style>
  .line {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-1) var(--space-2);
    margin-bottom: var(--space-2);
  }
  .line :global(.search) {
    flex: 1 1 12rem;
    margin: 0;
  }
  .toggles {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-1);
  }
  /* The filter line's chips: the look of the app's chips (TagPicker), brown when on. */
  .pill {
    font: inherit;
    font-size: var(--font-size-small);
    min-height: 2rem;
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    padding: 2px var(--space-2);
    border: 1px solid var(--color-line);
    border-radius: 1rem;
    background: var(--color-card);
    color: var(--color-ink);
    cursor: pointer;
    white-space: nowrap;
  }
  .pill input {
    margin: 0;
    accent-color: var(--color-accent);
  }
  .pill.on {
    border-color: var(--color-accent);
    box-shadow: inset 0 0 0 1px var(--color-accent);
  }
  .pill.some {
    border-color: var(--color-accent);
    border-style: dashed;
  }
  .caret {
    color: var(--color-muted);
  }
  .filters {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
    padding: var(--space-2);
    margin-bottom: var(--space-2);
    background: var(--color-tile);
    border-radius: var(--radius);
  }
  .drag-hint {
    flex-basis: 100%;
    margin: 0;
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  .chip {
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
  /* Chips can be dragged into another order (a long press first on a touch screen). */
  .chip {
    cursor: grab;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
  }
  .chip.dragging {
    cursor: grabbing;
    border-color: var(--color-accent);
    box-shadow: 0 2px 8px rgb(0 0 0 / 0.3);
  }
  .off {
    color: var(--color-muted);
    background: transparent;
  }
  /* Headings in ink with a brown rule; brown is for things to tap (step 10.6). */
  h3 {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 var(--space-1);
    color: var(--color-ink);
    border-bottom: 1px solid var(--color-accent);
    margin: var(--space-4) 0 var(--space-2);
  }
  /* Names only for this category (step 10.1): a small chip at the heading's end. */
  .fold-cat {
    margin-left: auto;
    align-self: center;
    font: inherit;
    font-size: var(--font-size-small);
    font-weight: normal;
    padding: 0 var(--space-2);
    min-height: 1.5rem;
    border: 1px dashed var(--color-line);
    border-radius: 1rem;
    background: transparent;
    color: var(--color-muted);
    cursor: pointer;
  }
  .fold-cat.on {
    border-style: solid;
    border-color: var(--color-accent);
    color: var(--color-ink);
    background: var(--color-card);
  }
  .hidden-note {
    font-size: var(--font-size-small);
    font-weight: normal;
    color: var(--color-muted);
    margin-left: var(--space-2);
  }
  .show {
    font: inherit;
    font-size: var(--font-size-small);
    border: none;
    background: none;
    color: var(--color-accent);
    text-decoration: underline;
    cursor: pointer;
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
