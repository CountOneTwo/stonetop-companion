<!--
  The books, browsed (2026-12-12, the user: "an option on the starting page to look at all contents of
  the books sorted by categories and alphabetical order"). Every book entry by section (playbooks, moves,
  playbook moves, inserts, gear, arcana, monsters, places, lore, the GM's) and group, A–Z in the book
  language; a section folds open, a name unfolds the entry in place (a playbook opens its own page).
  Spoilers (decided 2026-12-12): "Show GM content" is a switch here, off by default and remembered on the
  device. Off, the parts the books mark GM-only fold under the usual spoiler line, and a major arcanum or
  an arcanum's move goes by its unfound name and sits behind "Spoiler for players · Show anyway". On,
  everything is open. A search looks through the whole list (off: not through the GM-only parts).
-->
<script lang="ts">
  import { browserName, browserSections, hasGmParts, isPlayerSpoiler, type BrowserTitle } from '../../core/bookBrowser'
  import { textIn, type Entry } from '../../core/model'
  import { matchesSearch } from '../../core/moveOrder'
  import { shownName } from '../../core/arcana'
  import { normalize } from '../../core/finder'
  import { bookEntries, getEntry } from '../../content/library'
  import { bookLanguage } from '../../texts/language.svelte'
  import { t } from '../../texts/texts'
  import EntryCard from '../blocks/EntryCard.svelte'
  import HiddenScope from '../blocks/HiddenScope.svelte'
  import SearchBox from '../blocks/SearchBox.svelte'
  import { loadPref, savePref } from '../devicePrefs'
  import { provideSheet } from '../blocks/sheetContext'
  import { go } from '../router.svelte'
  import TopBar from './TopBar.svelte'

  // Read only, like the finder: nothing to tick, no dice.
  provideSheet({ values: {}, readonly: true, set: () => {}, entry: getEntry, noRolls: true })

  const gmKey = 'books-gm'
  let gm = $state(loadPref<boolean>(gmKey, false))
  function toggleGm() {
    gm = !gm
    savePref(gmKey, gm)
  }

  let search = $state('')
  const lang = $derived(bookLanguage())
  const all = [...bookEntries.values()]
  const sections = $derived(browserSections(all, gm, lang, getEntry))
  const name = (entry: Entry) => browserName(entry, gm, lang)
  /** A search looks at what this view may show: the name only for a player's spoiler, no GM-only parts. */
  function matches(entry: Entry): boolean {
    const query = search.trim()
    if (!query) return true
    if (!gm && isPlayerSpoiler(entry)) return normalize(name(entry)).includes(normalize(query))
    // A player's view: an arcanum by its unfound name, no GM-only parts.
    return matchesSearch(gm ? entry : { ...entry, ...(entry.kind === 'arcanum' ? { name: shownName(entry, false) } : {}), blocks: entry.blocks.filter((b) => !b.hidden) }, query, lang)
  }
  const shown = $derived(
    sections
      .map((s) => ({ ...s, groups: s.groups.map((g) => ({ ...g, entries: g.entries.filter(matches) })).filter((g) => g.entries.length) }))
      .filter((s) => s.groups.length),
  )
  const searching = $derived(search.trim() !== '')
  const titleOf = (title: BrowserTitle) => ('textKey' in title ? t(title.textKey) : textIn(title.name, lang))

  let openSections: string[] = $state([])
  let unfolded: string[] = $state([])
  let revealed: string[] = $state([])
  const flip = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id])
  function toggleEntry(entry: Entry) {
    if (entry.kind === 'playbook') return go({ screen: 'playbook', playbookId: entry.id })
    unfolded = flip(unfolded, entry.id)
  }
</script>

<TopBar title={t('books.title')} back />

<main class="content">
  <div class="line">
    <SearchBox bind:value={search} label={t('books.search')} />
    <label class="pill" class:on={gm} title={t('books.gmHint')}>
      <input type="checkbox" checked={gm} onchange={toggleGm} />
      {t('books.gm')}
    </label>
  </div>
  <p class="hint">{gm ? t('books.gmOnHint') : t('books.gmOffHint')}</p>

  {#each shown as section (section.id)}
    {@const count = section.groups.reduce((sum, g) => sum + g.entries.length, 0)}
    <details class="section" open={searching || openSections.includes(section.id)} ontoggle={(event) => {
      const isOpen = (event.currentTarget as HTMLDetailsElement).open
      if (!searching && isOpen !== openSections.includes(section.id)) openSections = flip(openSections, section.id)
    }}>
      <summary><span class="title">{t(section.titleKey)}</span> <span class="count">({count})</span></summary>
      {#if searching || openSections.includes(section.id)}
        {#each section.groups as group, i (i)}
          {#if group.title}<h3>{titleOf(group.title)} <span class="count">({group.entries.length})</span></h3>{/if}
          <ul class="entries">
            {#each group.entries as entry (entry.id)}
              {@const spoiler = !gm && isPlayerSpoiler(entry)}
              {@const open = unfolded.includes(entry.id)}
              <li>
                <button type="button" class="name" aria-expanded={entry.kind === 'playbook' ? undefined : open} onclick={() => toggleEntry(entry)}>
                  <span class="chev" aria-hidden="true">{entry.kind === 'playbook' ? '›' : open ? '▾' : '▸'}</span>
                  <span>{name(entry)}</span>
                  {#if spoiler}<span class="mark spoiler">{t('books.spoiler')}</span>{:else if hasGmParts(entry)}<span class="mark" title={t('books.gmPartsHint')}>{t('books.gmParts')}</span>{/if}
                </button>
                {#if open}
                  <div class="unfolded">
                    {#if spoiler && !revealed.includes(entry.id)}
                      <div class="spoiler-box">
                        <p>{t('books.spoilerText')}</p>
                        <button type="button" class="secondary" onclick={() => (revealed = [...revealed, entry.id])}>{t('books.showAnyway')}</button>
                      </div>
                    {:else}
                      <HiddenScope mode={gm || spoiler ? 'shown' : 'spoiler'}>
                        {#key entry.id}<EntryCard {entry} />{/key}
                      </HiddenScope>
                    {/if}
                  </div>
                {/if}
              </li>
            {/each}
          </ul>
        {/each}
      {/if}
    </details>
  {:else}
    <p class="hint">{t('finder.none')}</p>
  {/each}
</main>

<style>
  .content {
    max-width: 60rem;
    margin: 0 auto;
    padding: var(--space-3);
  }
  .line {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
  }
  .line :global(.search) {
    flex: 1 1 14rem;
  }
  .pill {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    font-size: var(--font-size-small);
    padding: var(--space-1) var(--space-3);
    border: 1px solid var(--color-line);
    border-radius: 999px;
    cursor: pointer;
    min-height: 2.25rem;
    user-select: none;
  }
  .pill.on {
    border-color: var(--color-accent);
    color: var(--color-accent);
    font-weight: 600;
  }
  .pill input {
    accent-color: var(--color-accent);
  }
  .hint {
    color: var(--color-muted);
    font-size: var(--font-size-small);
    margin: var(--space-2) 0 var(--space-3);
  }
  .section {
    border-top: 1px solid var(--color-line);
    padding: var(--space-1) 0;
  }
  summary {
    cursor: pointer;
    padding: var(--space-2) 0;
    font-size: var(--font-size-large);
    font-weight: 700;
    color: var(--color-ink);
  }
  .count {
    font-weight: normal;
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  h3 {
    margin: var(--space-3) 0 var(--space-1);
    font-size: var(--font-size-base, 1rem);
    color: var(--color-ink);
    border-bottom: 1px solid var(--color-accent);
  }
  .entries {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .name {
    font: inherit;
    display: flex;
    align-items: baseline;
    gap: var(--space-2);
    width: 100%;
    text-align: left;
    padding: var(--space-1) var(--space-1);
    min-height: 2.25rem;
    border: none;
    border-radius: var(--radius-small);
    background: none;
    color: var(--color-accent);
    cursor: pointer;
  }
  .name:hover {
    background: color-mix(in srgb, var(--color-accent) 8%, transparent);
  }
  .chev {
    width: 1rem;
    flex-shrink: 0;
    color: var(--color-muted);
  }
  .mark {
    font-size: var(--font-size-small);
    color: var(--color-muted);
    border: 1px solid var(--color-line);
    border-radius: 999px;
    padding: 0 var(--space-2);
    white-space: nowrap;
  }
  .mark.spoiler {
    border-color: var(--color-bad);
    color: var(--color-bad);
  }
  .unfolded {
    margin: var(--space-1) 0 var(--space-3) var(--space-4);
  }
  .spoiler-box {
    border: 1px dashed var(--color-bad);
    border-radius: var(--radius);
    padding: var(--space-2) var(--space-3);
  }
  .spoiler-box p {
    margin: 0 0 var(--space-2);
  }
  @media (max-width: 600px) {
    .unfolded {
      margin-left: 0;
    }
  }
</style>
