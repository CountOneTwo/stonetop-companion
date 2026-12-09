<!--
  Your library (step 5.4, decided 2026-12-06, the user): the custom entries on this device, shared by
  all campaigns, grouped by kind. "+ New" makes one from a template (item, minor or major arcanum,
  move) and opens it in the editor, or starts monster creation (step 6.5); "Copy and change" on a book entry comes from the finder (🔍).
  Each entry: edit, copy, export as a file (e.g. an arcanum for a player), delete (asks first).
  "Import file" takes in a library file; "Export all" writes the whole library.
  Step 8.6: "+ Location" makes a place of your own; under your entries, "Places (Book II)" lists the
  book's regions and sites by region (folded per region); a tap opens one in the finder (to read, pin,
  copy and change, give to a player).
-->
<script lang="ts">
  import { copyEntry, newFromTemplate, templateKinds, type TemplateKind, type TemplateWords } from '../../core/libraryEntries'
  import { textIn, type Entry } from '../../core/model'
  import { bookLanguage } from '../../texts/language.svelte'
  import { t } from '../../texts/texts'
  import BookText from '../blocks/BookText.svelte'
  import { customLibrary, deleteCustom, saveCustom } from '../customLibrary.svelte'
  import { exportEntries, importLibraryFile } from '../libraryFiles'
  import { go } from '../router.svelte'
  import { startMonster } from '../monsters'
  import { giving } from '../giving.svelte'
  import TopBar from './TopBar.svelte'
  import { loreGroups, newLocation, placeGroups } from '../../core/places'
  import { bookEntries } from '../../content/library'
  import { finder } from '../finderState.svelte'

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
  async function picked(file: File | undefined) {
    if (!file) return
    try {
      const result = await importLibraryFile(file)
      message = 'error' in result ? result.error : t('library.imported', { count: String(result.imported) })
    } catch (error) {
      message = `${t('library.error.damaged')} ${String(error)}`
    }
    if (fileInput) fileInput.value = ''
  }
</script>

<TopBar title={t('library.title')} back />
<main class="page">
  <p class="hint">{t('library.hint')}</p>
  {#if message}<p class="message" role="status">{message}</p>{/if}

  <div class="actions">
    {#each templateKinds as template (template)}
      <button type="button" class="primary" onclick={() => create(template)}>+ {t(`library.new.${template}`)}</button>
    {/each}
    <button type="button" class="primary" onclick={() => startMonster()}>+ {t('library.new.monster')}</button>
    <button type="button" class="primary" onclick={createLocation}>+ {t('library.new.location')}</button>
  </div>
  <div class="actions">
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
              <button type="button" class="quiet" onclick={() => open(entry)}>{t('library.edit')}</button>
              <button type="button" class="quiet" onclick={() => copy(entry)}>{t('library.copy')}</button>
              <button type="button" class="quiet" onclick={() => exportEntries([entry], entry.name.en)}>{t('library.export')}</button>
              <button type="button" class="quiet" onclick={() => giving.give(entry)}>⇩ {t('give.button')}</button>
              <button type="button" class="quiet" onclick={() => remove(entry)}>{t('library.delete')}</button>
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
                <button type="button" class="quiet" onclick={() => copy(entry)}>{t('library.copyAndChange')}</button>
                <button type="button" class="quiet" onclick={() => giving.give(entry)}>⇩ {t('give.button')}</button>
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
                <button type="button" class="quiet" onclick={() => copy(entry)}>{t('library.copyAndChange')}</button>
                <button type="button" class="quiet" onclick={() => giving.give(entry)}>⇩ {t('give.button')}</button>
              </span>
            </li>
          {/each}
        </ul>
      </details>
    {/each}
  </section>
</main>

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
  h2 {
    color: var(--color-accent);
    border-bottom: 1px solid var(--color-line);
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
    gap: var(--space-3);
    font-size: var(--font-size-small);
  }
  .primary,
  .secondary {
    font: inherit;
    padding: var(--space-2) var(--space-4);
    border-radius: var(--radius-small);
    border: 1px solid var(--color-accent);
    cursor: pointer;
  }
  .primary {
    background: var(--color-accent);
    color: var(--color-on-accent);
  }
  .secondary {
    background: var(--color-card);
    color: var(--color-accent);
  }
  .quiet {
    border: none;
    background: none;
    color: var(--color-muted);
    text-decoration: underline;
    cursor: pointer;
    padding: 0;
    font: inherit;
  }
</style>
