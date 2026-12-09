<!--
  Your library (step 5.4, decided 2026-12-06, the user): the custom entries on this device, shared by
  all campaigns, grouped by kind. "+ New" makes one from a template (item, minor or major arcanum,
  move) and opens it in the editor, or starts monster creation (step 6.5); "Copy and change" on a book entry comes from the finder (🔍).
  Each entry: edit, copy, export as a file (e.g. an arcanum for a player), delete (asks first).
  "Import file" takes in a library file; "Export all" writes the whole library.
  Step 8.6: "+ Location" makes a place of your own; under your entries, "Places (Book II)" lists the
  book's regions and sites by region (folded per region); a tap opens one in the finder (to read, pin,
  copy and change, give to a player).
  Step 10.5 (decided 2026-12-09, "one action style"): the six "+ …" buttons are one **+ New ▾**; each of
  your entries has an Edit button and a ⋯ (copy, export, give to a player, delete); a book place or lore
  entry has a ⋯ (copy and change, give to a player).
-->
<script lang="ts">
  import { copyEntry, newFromTemplate, templateKinds, type TemplateKind, type TemplateWords } from '../../core/libraryEntries'
  import { textIn, type Entry } from '../../core/model'
  import { bookLanguage } from '../../texts/language.svelte'
  import { t } from '../../texts/texts'
  import BookText from '../blocks/BookText.svelte'
  import { customLibrary, deleteCustom, saveCustom } from '../customLibrary.svelte'
  import { changedEntries, entryNames, exportEntries, readLibraryText, takeInEntries } from '../libraryFiles'
  import Dialog from '../blocks/Dialog.svelte'
  import TickLine from '../blocks/TickLine.svelte'
  import { go } from '../router.svelte'
  import { startMonster } from '../monsters'
  import { giving } from '../giving.svelte'
  import TopBar from './TopBar.svelte'
  import { loreGroups, newLocation, placeGroups } from '../../core/places'
  import { bookEntries } from '../../content/library'
  import { finder } from '../finderState.svelte'
  import MoreMenu, { type MoreAction } from '../blocks/MoreMenu.svelte'

  const kinds = ['item', 'arcanum', 'move', 'monster', 'place', 'lore', 'insert', 'playbook', 'principle', 'note'] as const
  const bookLore = $derived(loreGroups([...bookEntries.values()].filter((e) => e.kind === 'lore')))
  const bookPlaces = $derived(placeGroups([...bookEntries.values()].filter((e) => e.kind === 'place'), (e) => textIn(e.name, bookLanguage())))
  function read(entry: Entry) {
    finder.show = entry.id
    finder.open = true
  }
  async function createLocation() {
    const entry = newLocation(t('library.newName.location'), { text: t('library.word.location') })
    await saveCustom(entry)
    go({ screen: 'entry', entryId: entry.id })
  }
  const sorted = $derived([...customLibrary.entries].sort((a, b) => textIn(a.name, bookLanguage()).localeCompare(textIn(b.name, bookLanguage()))))
  const groups = $derived(kinds.map((kind) => ({ kind, entries: sorted.filter((e) => e.kind === kind) })).filter((g) => g.entries.length))

  /** + New ▾ (step 10.5): the templates, a monster, a location. */
  const newActions: MoreAction[] = $derived([
    ...templateKinds.map((template) => ({ icon: '+', label: t(`library.new.${template}`), onclick: () => create(template) })),
    { icon: '+', label: t('library.new.monster'), onclick: () => startMonster() },
    { icon: '+', label: t('library.new.location'), onclick: createLocation },
  ])
  const ownActions = (entry: Entry): MoreAction[] => [
    { icon: '⧉', label: t('library.copy'), onclick: () => copy(entry) },
    { icon: '⤓', label: t('library.export'), onclick: () => exportEntries([entry], entry.name.en) },
    { icon: '⇩', label: t('give.button'), onclick: () => giving.give(entry) },
    { icon: '🗑', label: t('library.delete'), onclick: () => remove(entry), danger: true },
  ]
  const bookActions = (entry: Entry): MoreAction[] => [
    { icon: '⧉', label: t('library.copyAndChange'), onclick: () => copy(entry) },
    { icon: '⇩', label: t('give.button'), onclick: () => giving.give(entry) },
  ]

  let message = $state('')
  let fileInput: HTMLInputElement | undefined = $state()

  /** The template's placeholder words, in the app's language. */
  const words = (): TemplateWords => ({
    description: t('library.word.description'),
    trigger: t('library.word.trigger'),
    strongHit: t('library.word.strongHit'),
    weakHit: t('library.word.weakHit'),
    miss: t('library.word.miss'),
    looksLike: t('library.word.looksLike'),
    magical: t('library.word.magical'),
    toUnlock: t('library.word.toUnlock'),
    step: t('library.word.step'),
    power: t('library.word.power'),
    lastMark: t('library.word.lastMark'),
    mysteries: t('library.word.mysteries'),
    consequence: t('library.word.consequence'),
  })
  async function create(template: TemplateKind) {
    const entry = newFromTemplate(template, t(`library.newName.${template}`), words())
    await saveCustom(entry)
    go({ screen: 'entry', entryId: entry.id })
  }
  async function copy(entry: Entry) {
    const made = copyEntry(entry)
    await saveCustom({ ...made, name: { en: `${made.name.en} (${t('library.copySuffix')})`, ...(made.name.de ? { de: `${made.name.de} (${t('library.copySuffix')})` } : {}) } })
    go({ screen: 'entry', entryId: made.id })
  }
  /** A monster made with monster creation opens its steps again; anything else the block editor. */
  const open = (entry: Entry) => go(entry.making ? { screen: 'monster', entryId: entry.id } : { screen: 'entry', entryId: entry.id })
  async function remove(entry: Entry) {
    if (confirm(t('library.deleteConfirm', { name: textIn(entry.name, bookLanguage()) }))) await deleteCustom(entry.id)
  }
  // A library file: entries that differ from yours are replaced only if ticked in the window
  // (decided 2026-12-09: the app's own window, never the browser's yes/no box).
  let incoming: Entry[] = $state.raw([])
  let differing: Entry[] = $state.raw([])
  let replaceOpen = $state(false)
  let replaceEntries = $state(false)
  async function picked(file: File | undefined) {
    if (!file) return
    const read = readLibraryText(await file.text())
    if (fileInput) fileInput.value = ''
    if ('error' in read) {
      message = read.error
      return
    }
    incoming = read.entries
    differing = changedEntries(read.entries)
    replaceEntries = false
    if (differing.length) replaceOpen = true
    else await takeIn()
  }
  async function takeIn() {
    try {
      message = t('library.imported', { count: String(await takeInEntries(incoming, replaceEntries)) })
    } catch (error) {
      message = `${t('library.error.damaged')} ${String(error)}`
    }
  }
</script>

<TopBar title={t('library.title')} back />
<main class="page">
  <p class="hint">{t('library.hint')}</p>
  {#if message}<p class="message" role="status">{message}</p>{/if}

  <div class="actions">
    <MoreMenu text={`+ ${t('library.newMenu')}`} actions={newActions} />
    <button type="button" class="secondary" onclick={() => fileInput?.click()}>{t('library.import')}</button>
    {#if sorted.length}<button type="button" class="secondary" onclick={() => exportEntries(sorted)}>{t('library.exportAll')}</button>{/if}
    <input bind:this={fileInput} type="file" accept=".json,application/json" hidden onchange={(event) => picked(event.currentTarget.files?.[0])} />
  </div>

  {#each groups as group (group.kind)}
    <section>
      <h2>{t(`finder.entry.${group.kind}`)}</h2>
      <ul class="entries">
        {#each group.entries as entry (entry.id)}
          <li>
            <button type="button" class="name" onclick={() => open(entry)}><BookText text={entry.name} /></button>
            <span class="tools">
              <button type="button" class="secondary small" onclick={() => open(entry)}>{t('library.edit')}</button>
              <MoreMenu label={t('library.actions', { name: textIn(entry.name, bookLanguage()) })} actions={ownActions(entry)} />
            </span>
          </li>
        {/each}
      </ul>
    </section>
  {:else}
    <p class="empty">{t('library.empty')}</p>
  {/each}

  <section class="places">
    <h2>{t('place.libraryTitle')}</h2>
    <p class="hint">{t('place.libraryHint')}</p>
    {#each bookPlaces as group (group.region?.id ?? 'loose')}
      <details class="region" open={!group.region}>
        <summary>{group.region ? textIn(group.region.name, bookLanguage()) : t('place.aroundStonetop')} <span class="count">({group.places.length})</span></summary>
        <ul class="entries">
          {#each group.places as entry (entry.id)}
            <li>
              <button type="button" class="name" onclick={() => read(entry)}><BookText text={entry.name} />{#if entry.id === group.region?.id}<span class="count"> · {t('place.region')}</span>{/if}</button>
              <span class="tools">
                <MoreMenu label={t('library.actions', { name: textIn(entry.name, bookLanguage()) })} actions={bookActions(entry)} />
              </span>
            </li>
          {/each}
        </ul>
      </details>
    {/each}
  </section>

  <section class="places">
    <h2>{t('lore.libraryTitle')}</h2>
    <p class="hint">{t('lore.libraryHint')}</p>
    {#each bookLore as group (group.group)}
      <details class="region">
        <summary>{t(`lore.group.${group.group}`)} <span class="count">({group.entries.length})</span></summary>
        <ul class="entries">
          {#each group.entries as entry (entry.id)}
            <li>
              <button type="button" class="name" onclick={() => read(entry)}><BookText text={entry.name} /></button>
              <span class="tools">
                <MoreMenu label={t('library.actions', { name: textIn(entry.name, bookLanguage()) })} actions={bookActions(entry)} />
              </span>
            </li>
          {/each}
        </ul>
      </details>
    {/each}
  </section>
</main>

<Dialog title={t('library.import')} bind:open={replaceOpen} confirmLabel={t('import.confirm')} onconfirm={takeIn}>
  <p>{t('library.importIntro', { count: String(incoming.length) })}</p>
  <TickLine bind:checked={replaceEntries} label={t('library.replaceTick', { names: entryNames(differing) })} hint={t('library.replaceHint')} />
</Dialog>

<style>
  .page {
    max-width: 48rem;
    margin: 0 auto;
    padding: var(--space-3) var(--space-4) var(--space-6);
  }
  .hint,
  .empty {
    color: var(--color-muted);
  }
  .message {
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--color-line);
    border-radius: var(--radius);
    background: var(--color-card);
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    margin-bottom: var(--space-2);
  }
  .region summary {
    cursor: pointer;
    font-weight: 700;
    padding: var(--space-1) 0;
  }
  .count {
    font-weight: normal;
    color: var(--color-muted);
  }
  /* Headings in ink with a brown rule; brown is for things to tap (step 10.6). */
  h2 {
    color: var(--color-ink);
    border-bottom: 1px solid var(--color-accent);
    margin: var(--space-4) 0 var(--space-2);
  }
  .entries {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .entries li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-1) var(--space-3);
    padding: var(--space-1) 0;
    border-bottom: 1px solid var(--color-line);
  }
  .name {
    border: none;
    background: none;
    color: var(--color-ink);
    font: inherit;
    font-weight: 600;
    text-align: left;
    cursor: pointer;
    padding: 0;
  }
  .tools {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }
  .secondary.small {
    font-size: var(--font-size-small);
    padding: var(--space-1) var(--space-3);
  }
  .secondary {
    font: inherit;
    padding: var(--space-2) var(--space-4);
    border-radius: var(--radius-small);
    border: 1px solid var(--color-accent);
    cursor: pointer;
  }
  .secondary {
    background: var(--color-card);
    color: var(--color-accent);
  }
</style>
