<!--
  The item on a write-in gear line (GEAR.md 3a, decided 2026-12-06, the user, from a sketch): start
  from the books' gear (search fills every field) or fill it in: name, load where the line prints
  none, range tags (one makes it a weapon), extra damage, piercing, other tags, own tags, uses or ammo
  to tick. Saved with the character; "keep in my library" also saves a copy to use again.
  The line's printed load stays: a ◇◇ line holds a ◇◇ item, a small line a small item.
-->
<script lang="ts">
  import { untrack } from 'svelte'
  import { customItemChanges, customItemOf, damageTags, detailsOf, gearCatalog, germanTag, isSmallLine, knownTags, lineReference, loadIsFree, piercingTags, searchGear, type CustomItem, type GearTemplate } from '../../core/customItems'
  import { newId } from '../../core/ids'
  import { textIn, type ChoiceBlock, type ChoiceOption, type Entry, type TrackBlock } from '../../core/model'
  import { pickedOptions } from '../../core/sheet'
  import { bookEntries } from '../../content/library'
  import { listLibraryEntries, saveLibraryEntry } from '../../storage/libraryStore'
  import { bookLanguage } from '../../texts/language.svelte'
  import { t } from '../../texts/texts'
  import { database } from '../database'
  import Dialog from './Dialog.svelte'
  import { useSheet } from './sheetContext'

  let { block, option, reference, onclose }: { block: ChoiceBlock; option: ChoiceOption; reference: string; onclose: () => void } = $props()
  const sheet = useSheet()
  const line = $derived(lineReference(reference, option.id))
  const freeLoad = $derived(loadIsFree(block, option))
  const small = $derived(isSmallLine(block))
  const lang = $derived(bookLanguage())

  let open = $state(true)
  $effect(() => {
    if (!open) onclose()
  })

  // The item as it is when the editor opens (the fields are edited from there).
  const start = untrack(() => customItemOf(sheet.values, lineReference(reference, option.id)))
  let name = $state(start?.name ?? '')
  let tags = $state<string[]>(start?.tags ?? [])
  let uses = $state(start?.uses ?? '')
  let load = $state(start?.load ?? 1)
  let keep = $state(false)
  let query = $state('')

  const offered = [...knownTags.map((k) => k.en), ...damageTags, ...piercingTags]
  let own = $state((start?.tags ?? []).filter((tag) => !offered.includes(tag)).join(', '))

  // The books' gear, and the user's own library items, to start from.
  const catalog = gearCatalog([...bookEntries.values()])
  let library: GearTemplate[] = $state([])
  listLibraryEntries(database, 'item').then((entries) => (library = gearCatalog(entries))).catch(() => {})
  const results = $derived(searchGear([...library, ...catalog], query, lang === 'de' ? 'de' : 'en').slice(0, 8))
  const fromLabel = (template: GearTemplate) => (library.includes(template) ? t('itemEditor.fromLibrary') : textIn(template.from, lang))

  function fill(template: GearTemplate) {
    name = textIn(template.name, lang)
    tags = [...template.tags]
    own = template.tags.filter((tag) => !offered.includes(tag)).join(', ')
    uses = template.uses ?? ''
    if (freeLoad) load = template.load
    query = ''
  }

  const label = (tag: string) => (lang === 'de' ? germanTag(tag) : tag)
  const has = (tag: string) => tags.includes(tag)
  const toggle = (tag: string) => (tags = has(tag) ? tags.filter((x) => x !== tag) : [...tags, tag])
  /** One of a group (extra damage, piercing): tapping it again takes it off. */
  const pickOne = (group: string[], tag: string) => (tags = [...tags.filter((x) => !group.includes(x)), ...(has(tag) ? [] : [tag])])

  const ownTags = $derived(own.split(',').map((x) => x.trim()).filter(Boolean))
  const item = $derived<CustomItem>({ name, tags: [...tags.filter((tag) => offered.includes(tag)), ...ownTags], ...(uses ? { uses } : {}), ...(freeLoad ? { load } : {}) })
  const weaponTags = $derived(item.tags.filter((tag) => knownTags.some((k) => k.en === tag && k.range)))
  const picked = $derived(pickedOptions(sheet.values[reference], block).includes(option.id))
  const useChoices = ['', '1', '2', '3', '4', '5', '6', 'ammo', 'prosperity']
  const useLabel = (value: string) => (value === '' ? t('itemEditor.none') : value === 'ammo' ? t('itemEditor.ammo') : value === 'prosperity' ? t('itemEditor.prosperity') : '○'.repeat(Number(value)))

  function save() {
    for (const [at, value] of customItemChanges(line, item, freeLoad)) sheet.set(at, value)
    if (keep && item.name.trim()) {
      const details = detailsOf(item)
      const boxes = item.uses ? (item.uses === 'ammo' ? 2 : item.uses === 'prosperity' ? 6 : Number(item.uses)) : 0
      const entry: Entry = {
        id: `item/custom-${newId()}`,
        kind: 'item',
        source: { type: 'custom' },
        name: { en: item.name.trim() },
        tags: [small ? 'small-item' : 'inventory-item'],
        blocks: [
          { id: 'item', type: 'item', load: small ? 0 : freeLoad ? load : (option.load ?? 0), ...(details ? { details } : {}), ...(small ? { small: true } : {}) },
          ...(boxes ? [{ id: 'uses', type: 'track', label: { en: item.uses === 'ammo' ? 'Ammo' : 'Uses' }, style: 'boxes', maximum: boxes, ...(item.uses === 'prosperity' ? { prosperityUses: { base: 4 } } : {}) } satisfies TrackBlock] : []),
        ],
        links: [],
      }
      saveLibraryEntry(database, entry).catch(() => {})
    }
  }
  function clear() {
    for (const [at, value] of customItemChanges(line, undefined, freeLoad)) sheet.set(at, value)
    open = false
  }
</script>

<Dialog title={t('itemEditor.title')} bind:open wide confirmLabel={t('itemEditor.save')} onconfirm={save}>
  <div class="editor">
    <label class="field">
      <span class="lab">{t('itemEditor.search')}</span>
      <input type="search" bind:value={query} placeholder={t('itemEditor.searchPlaceholder')} />
    </label>
    {#if results.length}
      <ul class="results">
        {#each results as template (template.key)}
          <li>
            <button type="button" onclick={() => fill(template)}>
              <strong>{textIn(template.name, lang)}</strong>
              <span class="muted">{template.small ? '□' : '◇'.repeat(template.load)} · {fromLabel(template)}</span>
            </button>
          </li>
        {/each}
      </ul>
    {/if}
    <p class="muted or">{t('itemEditor.orOwn')}</p>

    <label class="field">
      <span class="lab">{t('itemEditor.name')}</span>
      <input type="text" bind:value={name} />
    </label>

    <div class="field">
      <span class="lab">{t('itemEditor.load')}</span>
      {#if small}
        <span class="muted">{t('itemEditor.small')}</span>
      {:else if freeLoad}
        <div class="chips">
          {#each [0, 1, 2, 3] as n (n)}
            <button type="button" class="chip" class:on={load === n} aria-pressed={load === n} onclick={() => (load = n)}>{n ? '◇'.repeat(n) : '0'}</button>
          {/each}
        </div>
      {:else}
        <span class="muted">{t('itemEditor.loadFixed', { load: '◇'.repeat(option.load ?? 0) })}</span>
      {/if}
    </div>

    <div class="field">
      <span class="lab">{t('itemEditor.range')}</span>
      <div class="chips">
        {#each knownTags.filter((k) => k.range) as tag (tag.en)}
          <button type="button" class="chip" class:on={has(tag.en)} aria-pressed={has(tag.en)} onclick={() => toggle(tag.en)}>{label(tag.en)}</button>
        {/each}
      </div>
    </div>
    <div class="field">
      <span class="lab">{t('itemEditor.damage')}</span>
      <div class="chips">
        {#each damageTags as tag (tag)}
          <button type="button" class="chip" class:on={has(tag)} aria-pressed={has(tag)} onclick={() => pickOne(damageTags, tag)}>{label(tag)}</button>
        {/each}
      </div>
    </div>
    <div class="field">
      <span class="lab">{t('itemEditor.piercing')}</span>
      <div class="chips">
        {#each piercingTags as tag (tag)}
          <button type="button" class="chip" class:on={has(tag)} aria-pressed={has(tag)} onclick={() => pickOne(piercingTags, tag)}>{label(tag)}</button>
        {/each}
      </div>
    </div>
    <div class="field">
      <span class="lab">{t('itemEditor.other')}</span>
      <div class="chips">
        {#each knownTags.filter((k) => !k.range) as tag (tag.en)}
          <button type="button" class="chip" class:on={has(tag.en)} aria-pressed={has(tag.en)} onclick={() => toggle(tag.en)}>{label(tag.en)}</button>
        {/each}
      </div>
    </div>
    <label class="field">
      <span class="lab">{t('itemEditor.own')}</span>
      <input type="text" bind:value={own} />
    </label>
    <div class="field">
      <span class="lab">{t('itemEditor.uses')}</span>
      <div class="chips">
        {#each useChoices as value (value)}
          <button type="button" class="chip" class:on={uses === value} aria-pressed={uses === value} onclick={() => (uses = value)}>{useLabel(value)}</button>
        {/each}
      </div>
    </div>

    <p class="summary">
      {#if weaponTags.length}{t('itemEditor.weapon', { tags: item.tags.map(label).join(', ') })}{:else}{t('itemEditor.notWeapon')}{/if}
      {#if !picked}<br /><span class="muted">{t('itemEditor.tickHint')}</span>{/if}
    </p>
    <label class="keep"><input type="checkbox" bind:checked={keep} /> {t('itemEditor.keep')}</label>
    {#if start}<button type="button" class="remove" onclick={clear}>{t('itemEditor.remove')}</button>{/if}
  </div>
</Dialog>

<style>
  .editor {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    min-width: 0;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .lab {
    font-size: var(--font-size-small);
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--color-muted);
  }
  input[type='text'],
  input[type='search'] {
    font: inherit;
    padding: var(--space-1) var(--space-2);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: var(--color-ink);
    width: 100%;
    min-width: 0;
  }
  .results {
    list-style: none;
    margin: 0;
    padding: 0;
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    max-height: 14rem;
    overflow-y: auto;
  }
  .results button {
    font: inherit;
    width: 100%;
    display: flex;
    justify-content: space-between;
    gap: var(--space-2);
    text-align: left;
    padding: var(--space-1) var(--space-2);
    border: none;
    border-bottom: 1px solid var(--color-line);
    background: var(--color-card);
    color: var(--color-ink);
    cursor: pointer;
  }
  .muted {
    color: var(--color-muted);
    font-size: var(--font-size-small);
  }
  .or {
    margin: 0;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
  }
  .chip {
    font: inherit;
    font-size: var(--font-size-small);
    min-height: 2rem;
    padding: 2px var(--space-2);
    border: 1px solid var(--color-line);
    border-radius: 1rem;
    background: var(--color-card);
    color: var(--color-ink);
    cursor: pointer;
  }
  .chip.on {
    background: var(--color-accent);
    border-color: var(--color-accent);
    color: var(--color-on-accent);
  }
  .summary {
    margin: 0;
    padding: var(--space-2);
    border-left: 3px solid var(--color-accent);
    background: var(--color-card);
    font-size: var(--font-size-small);
  }
  /* Box and words on one line (the dialog stacks a label's parts otherwise). */
  .editor .keep {
    flex-direction: row;
    align-items: center;
    gap: var(--space-2);
    font-size: var(--font-size-small);
    font-weight: normal;
  }
  .remove {
    align-self: flex-start;
    font: inherit;
    font-size: var(--font-size-small);
    border: none;
    background: none;
    color: var(--color-bad);
    text-decoration: underline;
    cursor: pointer;
    padding: 0;
  }
</style>
