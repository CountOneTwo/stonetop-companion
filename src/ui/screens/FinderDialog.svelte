<!--
  The finder (SEARCH.md, step 3.2b): 🔍 in the top bar, or Ctrl+K on a PC. One search over every book
  entry: results as you type (names count most, small typos forgiven, names in both languages), filter
  chips to narrow by kind (none ticked: everything), each result with its kind, book page and a snippet
  of the text that matched. A tap opens the entry in full, read only; "‹ Results" goes back. Before
  anything is typed: the entries opened recently (on this device). With the Places chip on and nothing
  typed (step 8.6): every place by region (core/places.ts placeGroups), Stonetop and the Roads first.
-->
<script lang="ts">
  import type { Entry } from '../../core/model'
  import { addRecent, FinderIndex, finderKindOf, finderKinds, type FinderKind } from '../../core/finder'
  import { allEntries, getEntry } from '../../content/library'
  import { copyEntry } from '../../core/libraryEntries'
  import { customLibrary, saveCustom } from '../customLibrary.svelte'
  import { go } from '../router.svelte'
  import { gmMode } from '../gmMode.svelte'
  import { giving } from '../giving.svelte'
  import { finder } from '../finderState.svelte'
  import { notes } from '../notes.svelte'
  import { noteTitle } from '../../core/notes'
  import { fight } from '../fight.svelte'
  import { boards } from '../boards.svelte'
  import { boardGroups } from '../../core/boards'
  import { isGmEntry } from '../../core/gmReference'
  import { bookLanguage } from '../../texts/language.svelte'
  import { t } from '../../texts/texts'
  import BookText from '../blocks/BookText.svelte'
  import EntryCard from '../blocks/EntryCard.svelte'
  import { shownName } from '../../core/arcana'
  import { provideSheet } from '../blocks/sheetContext'
  import { loadPref, savePref } from '../devicePrefs'
  import { loreGroups, placeGroups } from '../../core/places'
  import { textIn } from '../../core/model'

  let { open = $bindable(false) }: { open?: boolean } = $props()
  // The entries are shown read only here: the finder is for looking things up, not for the sheet.
  provideSheet({ values: {}, readonly: true, set: () => {}, entry: getEntry, noRolls: true })

  let dialog: HTMLDialogElement | undefined = $state()
  let input: HTMLInputElement | undefined = $state()
  let query = $state('')
  let kinds: FinderKind[] = $state([])
  let shown: Entry | undefined = $state()
  let recent: string[] = $state(loadPref<string[]>('finder-recent', []))

  const indexes = new Map<string, FinderIndex>()
  // Book entries and your library's; built again when the library changes. The GM's material only in
  // GM mode (a campaign you run is open, step 6.2).
  function indexFor(language: ReturnType<typeof bookLanguage>, version: number, gm: boolean) {
    const key = `${language}:${version}:${gm}`
    let index = indexes.get(key)
    if (!index) indexes.set(key, (index = new FinderIndex(allEntries().filter((e) => gm || !isGmEntry(e)), language)))
    return index
  }
  const results = $derived(open && query.trim() ? indexFor(bookLanguage(), customLibrary.version, gmMode.on).search(query, kinds.length ? kinds : undefined) : [])
  const placeList = $derived(open && kinds.length === 1 && kinds[0] === 'places' ? placeGroups(allEntries().filter((e) => e.kind === 'place'), (e) => textIn(e.name, bookLanguage())) : [])
  const loreList = $derived(open && kinds.length === 1 && kinds[0] === 'lore' ? loreGroups(allEntries().filter((e) => e.kind === 'lore')) : [])
  const recentEntries = $derived(recent.map(getEntry).filter((e): e is Entry => !!e && (gmMode.on || !isGmEntry(e)) && (!kinds.length || kinds.includes(finderKindOf(e)))))

  $effect(() => {
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      shown = undefined
      const first = finder.show ? getEntry(finder.show) : undefined
      finder.show = undefined
      if (first) show(first)
      queueMicrotask(() => input?.select())
    }
    if (!open && dialog.open) dialog.close()
    // Picking for a note ends when the finder closes.
    if (!open) {
      finder.linkTo = undefined
      finder.attachTo = undefined
    }
  })

  function toggleKind(kind: FinderKind) {
    kinds = kinds.includes(kind) ? kinds.filter((k) => k !== kind) : [...kinds, kind]
  }
  function show(entry: Entry) {
    shown = entry
    fightCount = 1
    added = ''
    pinned = ''
    pinBoard = boards.current?.id ?? ''
    recent = addRecent(recent, entry.id)
    savePref('finder-recent', recent)
  }
  const pageOf = (entry: Entry) =>
    entry.source.type === 'book' ? (entry.source.page ? t('finder.bookPage', { book: entry.source.book, page: entry.source.page }) : t('finder.book', { book: entry.source.book })) : t('library.title')
  /** "Add to fight" (step 6.4): a monster into the open campaign's fight, several at once. */
  let fightCount = $state(1)
  let added = $state('')
  async function addToFight(entry: Entry) {
    const count = Math.max(1, Math.min(20, Math.round(fightCount) || 1))
    await fight.add(entry, count)
    added = entry.id
  }
  /** "📌 Pin to board" (step 6.3): the opened entry onto one of the campaign's boards (the one shown, or another). */
  let pinBoard = $state('')
  let pinned = $state('')
  async function pinTo(entry: Entry) {
    const board = await boards.pin(entry.id, pinBoard || undefined, t('boards.firstName'))
    if (board) {
      pinned = entry.id
      pinBoard = board.id
    }
  }
  /** "Copy and change" (step 5.4): a copy in your library, opened in the editor; your own entries open there directly. */
  async function change(entry: Entry) {
    let id = entry.id
    if (entry.source.type !== 'custom') {
      const copy = copyEntry(entry)
      await saveCustom(copy)
      id = copy.id
    }
    open = false
    go({ screen: 'entry', entryId: id })
  }
</script>

<dialog bind:this={dialog} class="finder" aria-label={t('finder.title')} onclose={() => (open = false)} onclick={(event) => event.target === dialog && (open = false)}>
  <div class="head">
    <input
      bind:this={input}
      type="search"
      bind:value={query}
      placeholder={t('finder.placeholder')}
      aria-label={t('finder.placeholder')}
      oninput={() => (shown = undefined)}
    />
    <button type="button" class="close" aria-label={t('dice.close')} title={t('dice.close')} onclick={() => (open = false)}>×</button>
  </div>
  <div class="chips" role="group" aria-label={t('finder.kinds')}>
    {#each finderKinds.filter((k) => k !== 'gm' || gmMode.on) as kind (kind)}
      <button type="button" class="chip" class:on={kinds.includes(kind)} aria-pressed={kinds.includes(kind)} onclick={() => toggleKind(kind)}>{t(`finder.kind.${kind}`)}</button>
    {/each}
  </div>

  <div class="body">
    {#if shown}
      <button type="button" class="back" onclick={() => (shown = undefined)}>‹ {query.trim() ? t('finder.backToResults') : t('finder.backToRecent')}</button>
      <p class="meta">
        {t(`finder.entry.${shown.kind}`)}{pageOf(shown) ? ` · ${pageOf(shown)}` : ''}
        {#if shown.kind !== 'playbook'}{@const entry = shown}<button type="button" class="change" onclick={() => change(entry)}>{entry.source.type === 'custom' ? t('library.edit') : t('library.copyAndChange')}</button>{/if}
        {#if gmMode.on && shown.kind !== 'playbook'}{@const entry = shown}<button type="button" class="change" onclick={() => giving.give(entry)}>⇩ {t('give.button')}</button>{/if}
      </p>
      {#if finder.linkTo && notes.get(finder.linkTo)}
        {@const entry = shown}
        {@const note = notes.get(finder.linkTo)!}
        <p class="to-fight"><button type="button" class="change" onclick={() => { notes.link(note.id, entry.id); open = false }}>🗒 {t('notes.linkTo', { title: noteTitle(note) })}</button></p>
      {/if}
      {#if finder.attachTo && shown.kind !== 'playbook'}
        {@const entry = shown}
        {@const target = finder.attachTo}
        <p class="to-fight"><button type="button" class="change" onclick={() => { boards.attach(target.boardId, target.cardId, entry.id); open = false }}>📎 {t('boards.attachTo', { name: target.title })}</button></p>
      {/if}
      {#if shown.kind === 'monster' && gmMode.on && fight.campaign}
        {@const entry = shown}
        <form class="to-fight" onsubmit={(event) => { event.preventDefault(); addToFight(entry) }}>
          <label>{t('fight.count')} <input type="number" min="1" max="20" bind:value={fightCount} /></label>
          <button type="submit" class="change">{t('fight.addToFight')}</button>
          {#if added === entry.id}<span class="muted" role="status">{t('fight.added')}</span>{/if}
        </form>
      {/if}
      {#if gmMode.on && fight.campaign && shown.kind !== 'playbook'}
        {@const entry = shown}
        <form class="to-fight" onsubmit={(event) => { event.preventDefault(); pinTo(entry) }}>
          {#if boards.all.length > 1}
            <select bind:value={pinBoard} aria-label={t('boards.pick')}>
              {#each boardGroups(boards.all) as { group, boards: list } (group)}
                {#each list as b (b.id)}<option value={b.id}>{group ? `${group} · ` : ''}{b.name}</option>{/each}
              {/each}
            </select>
          {/if}
          <button type="submit" class="change">📌 {boards.all.length ? (boards.all.length === 1 ? t('boards.pinTo', { name: boards.all[0].name }) : t('boards.pin')) : t('boards.pinNew')}</button>
          {#if pinned === entry.id}<span class="muted" role="status">{t('boards.pinned')}</span>{/if}
        </form>
      {/if}
      {#key shown.id}<EntryCard entry={shown} />{/key}
    {:else if query.trim()}
      {#if results.length}
        <ul class="results">
          {#each results as result (result.entry.id)}
            <li>
              <button type="button" onclick={() => show(result.entry)}>
                <span class="name"><BookText text={shownName(result.entry, false)} /></span>
                <span class="meta">{t(`finder.entry.${result.entry.kind}`)}{pageOf(result.entry) ? ` · ${pageOf(result.entry)}` : ''}</span>
                {#if result.snippet}<span class="snippet">{result.snippet}</span>{/if}
              </button>
            </li>
          {/each}
        </ul>
      {:else}
        <p class="muted">{t('finder.none')}</p>
      {/if}
    {:else if placeList.length}
      {#each placeList as group (group.region?.id ?? 'loose')}
        <p class="label">{group.region ? textIn(group.region.name, bookLanguage()) : t('place.aroundStonetop')}</p>
        <ul class="results">
          {#each group.places as entry (entry.id)}
            <li>
              <button type="button" onclick={() => show(entry)}>
                <span class="name" class:region={entry.id === group.region?.id}><BookText text={entry.name} /></span>
                <span class="meta">{entry.id === group.region?.id ? t('place.region') : t('finder.entry.place')}{pageOf(entry) ? ` · ${pageOf(entry)}` : ''}</span>
              </button>
            </li>
          {/each}
        </ul>
      {/each}
    {:else if loreList.length}
      {#each loreList as group (group.group)}
        <p class="label">{t(`lore.group.${group.group}`)}</p>
        <ul class="results">
          {#each group.entries as entry (entry.id)}
            <li>
              <button type="button" onclick={() => show(entry)}>
                <span class="name"><BookText text={entry.name} /></span>
                <span class="meta">{t('finder.entry.lore')}{pageOf(entry) ? ` · ${pageOf(entry)}` : ''}</span>
              </button>
            </li>
          {/each}
        </ul>
      {/each}
    {:else if recentEntries.length}
      <p class="label">{t('finder.recent')}</p>
      <ul class="results">
        {#each recentEntries as entry (entry.id)}
          <li>
            <button type="button" onclick={() => show(entry)}>
              <span class="name"><BookText text={shownName(entry, false)} /></span>
              <span class="meta">{t(`finder.entry.${entry.kind}`)}{pageOf(entry) ? ` · ${pageOf(entry)}` : ''}</span>
            </button>
          </li>
        {/each}
      </ul>
    {:else}
      <p class="muted">{t('finder.hint')}</p>
    {/if}
  </div>
</dialog>

<style>
  .finder {
    border: none;
    border-radius: var(--radius);
    padding: 0;
    width: min(40rem, calc(100vw - 1rem));
    max-height: calc(100vh - 2rem);
    margin-top: var(--space-4);
    background: var(--color-paper);
    color: var(--color-ink);
    display: none;
    flex-direction: column;
  }
  .finder[open] {
    display: flex;
  }
  .finder::backdrop {
    background: var(--color-backdrop);
  }
  .head {
    display: flex;
    gap: var(--space-2);
    padding: var(--space-3) var(--space-3) var(--space-2);
    background: var(--color-card);
  }
  .head input {
    flex: 1;
    font: inherit;
    font-size: 1.1rem;
    padding: var(--space-2);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-paper);
  }
  .close {
    border: none;
    background: none;
    font-size: 1.6rem;
    color: var(--color-muted);
    cursor: pointer;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
    padding: 0 var(--space-3) var(--space-2);
    background: var(--color-card);
    border-bottom: 1px solid var(--color-line);
  }
  .chip {
    font: inherit;
    font-size: var(--font-size-small);
    padding: 2px var(--space-2);
    border: 1px solid var(--color-line);
    border-radius: 999px;
    background: var(--color-paper);
    color: var(--color-muted);
    cursor: pointer;
  }
  .chip.on {
    background: var(--color-accent);
    border-color: var(--color-accent);
    color: var(--color-on-accent);
  }
  .body {
    overflow-y: auto;
    padding: var(--space-2) var(--space-3) var(--space-3);
  }
  .results {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }
  .results button {
    width: 100%;
    text-align: left;
    font: inherit;
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 var(--space-2);
    padding: var(--space-2);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: inherit;
    cursor: pointer;
  }
  .results button:hover,
  .results button:focus-visible {
    border-color: var(--color-accent);
  }
  .name {
    font-weight: 700;
  }
  .meta {
    color: var(--color-muted);
    font-size: var(--font-size-small);
    margin: 0;
  }
  .snippet {
    flex-basis: 100%;
    color: var(--color-muted);
    font-size: var(--font-size-small);
  }
  .label {
    font-weight: 600;
    margin: var(--space-1) 0;
  }
  .muted {
    color: var(--color-muted);
  }
  .back {
    border: none;
    background: none;
    color: var(--color-accent);
    font: inherit;
    padding: 0;
    margin-bottom: var(--space-1);
    cursor: pointer;
  }
  .to-fight {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
    margin: 0 0 var(--space-2);
    font-size: var(--font-size-small);
  }
  .to-fight input {
    font: inherit;
    width: 3.5rem;
  }
  .to-fight .change {
    float: none;
  }
  .change {
    float: right;
    border: 1px solid var(--color-accent);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: var(--color-accent);
    font: inherit;
    font-size: var(--font-size-small);
    padding: 2px var(--space-2);
    cursor: pointer;
  }
</style>
