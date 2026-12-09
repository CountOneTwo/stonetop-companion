<!--
  The block editor of a custom entry (step 5.4, decided 2026-12-06, the user): its name and tags, then
  its blocks in order, each with ↑ ↓ ✕ and "hidden" (the GM's secret, revealed later); text, headings,
  boxes, tracks, an item's load and tags, a roll's stats and results. Blocks of other types (copied from
  a book entry) are kept as they are. Below: "+ add" for a new block, and the entry as it will show.
  A text is written once for both languages; "Translate" shows English and German side by side.
  Only custom entries are edited here; a book entry is copied first ("Copy and change" in the finder).
-->
<script lang="ts">
  import { untrack } from 'svelte'
  import { allStats, categoriesOf, categoryOf, freeBlockId, hasTranslation, moveBlock, newBlocks, usesTrack, withCategory, type Category, type NewBlock } from '../../../core/libraryEntries'
  import type { Block, Entry, LocalizedText, StatKey, TextStyle } from '../../../core/model'
  import { getEntry } from '../../../content/library'
  import { t } from '../../../texts/texts'
  import EntryCard from '../../blocks/EntryCard.svelte'
  import { provideSheet } from '../../blocks/sheetContext'
  import { deleteCustom, saveCustom } from '../../customLibrary.svelte'
  import { exportEntries } from '../../libraryFiles'
  import { go } from '../../router.svelte'
  import TopBar from '../TopBar.svelte'
  import TextField from './TextField.svelte'
  import ItemBlockEditor from './ItemBlockEditor.svelte'

  let { entryId }: { entryId: string } = $props()
  const original = untrack(() => getEntry(entryId))
  const editable = original?.source.type === 'custom'
  let draft: Entry | undefined = $state(editable && original ? structuredClone($state.snapshot(original) as Entry) : undefined)
  let translating = $state(original ? hasTranslation(original) : false)

  provideSheet({ values: {}, readonly: true, set: () => {}, entry: getEntry })

  const textStyles: TextStyle[] = ['paragraph', 'heading', 'bullet', 'question', 'step', 'hint']
  const adds: NewBlock[] = ['paragraph', 'heading', 'bullet', 'checkbox', 'track', 'item', 'roll']

  function rename(name: LocalizedText) {
    if (!draft) return
    // A move's name is also its box's label, a minor arcanum's its hidden heading (the true name):
    // kept in step while they are the same.
    const old = draft.name.en
    const box = draft.blocks[0]
    if (draft.kind === 'move' && box?.type === 'checkbox' && box.label.en === old) box.label = name
    for (const block of draft.blocks) if (block.type === 'text' && block.style === 'heading' && block.hidden && block.text.en === old) block.text = name
    draft.name = name
  }
  // Gear or small item, minor or major arcanum: picked, not typed as tags (decided 2026-12-06, the user).
  const categories = $derived(draft ? categoriesOf(draft.kind) : [])
  function setCategory(category: Category) {
    if (draft) Object.assign(draft, withCategory($state.snapshot(draft) as Entry, category))
  }
  /** Uses picked for an item: its ○ to tick go right under it (changed, or taken away with none). */
  function setUses(index: number, uses: string) {
    if (!draft) return
    const next = draft.blocks[index + 1]
    const own = next?.type === 'track' && /^uses/.test(next.id) ? next : undefined
    const track = usesTrack(own?.id ?? freeBlockId(draft, 'uses'), uses)
    if (own && track) draft.blocks[index + 1] = { ...track, ...(own.hidden ? { hidden: true } : {}) }
    else if (own) draft.blocks.splice(index + 1, 1)
    else if (track) draft.blocks.splice(index + 1, 0, track)
  }
  function setHidden(block: Block, hidden: boolean) {
    if (hidden) block.hidden = true
    else delete block.hidden
  }
  function toggleStat(stats: StatKey[], stat: StatKey, on: boolean): StatKey[] {
    return allStats.filter((s) => (s === stat ? on : stats.includes(s)))
  }
  function add(what: NewBlock) {
    if (draft) draft.blocks.push(...newBlocks(draft, what, { text: t('library.word.text'), box: t('library.word.box'), track: t('library.word.track') }))
  }
  function remove(index: number) {
    if (draft && confirm(t('library.removeBlockConfirm'))) draft.blocks.splice(index, 1)
  }
  async function save() {
    if (!draft?.name.en.trim()) return
    await saveCustom(draft)
    go({ screen: 'library' })
  }
  async function deleteEntry() {
    if (!draft || !confirm(t('library.deleteConfirm', { name: draft.name.en }))) return
    await deleteCustom(draft.id)
    go({ screen: 'library' })
  }
  const numberOf = (value: string, minimum: number) => Math.max(minimum, Math.floor(Number(value)) || minimum)
</script>

<TopBar title={t('library.editTitle')} back />
<main class="page">
  {#if !draft}
    <p>{t(original ? 'library.bookEntry' : 'common.notFound')}</p>
  {:else}
    <section class="head">
      <TextField label={t('library.field.name')} text={draft.name} {translating} onchange={rename} />
      {#if categories.length}
        <div class="field">
          <span class="lab">{t('library.field.category')}</span>
          <div class="chips">
            {#each categories as category (category)}
              <button type="button" class="chip" class:on={categoryOf(draft) === category} aria-pressed={categoryOf(draft) === category} onclick={() => setCategory(category)}>{t(`library.category.${category}`)}</button>
            {/each}
          </div>
        </div>
      {/if}
      <label class="check"><input type="checkbox" bind:checked={translating} /> {t('library.translate')}</label>
    </section>

    <ol class="blocks">
      {#each draft.blocks as block, index (block.id)}
        <li class="block" class:hidden={block.hidden}>
          <div class="row-head">
            <span class="type">{t(`library.block.${block.type}`)}</span>
            <label class="check small"><input type="checkbox" checked={!!block.hidden} onchange={(event) => setHidden(block, event.currentTarget.checked)} /> {t('library.hidden')}</label>
            <span class="moves">
              <button type="button" class="icon" aria-label={t('library.up')} title={t('library.up')} disabled={index === 0} onclick={() => draft && (draft.blocks = moveBlock(draft.blocks, index, -1))}>↑</button>
              <button type="button" class="icon" aria-label={t('library.down')} title={t('library.down')} disabled={index === draft.blocks.length - 1} onclick={() => draft && (draft.blocks = moveBlock(draft.blocks, index, 1))}>↓</button>
              <button type="button" class="icon" aria-label={t('library.removeBlock')} title={t('library.removeBlock')} onclick={() => remove(index)}>✕</button>
            </span>
          </div>

          {#if block.type === 'text'}
            <div class="fields">
              <label class="field narrow">
                <span class="lab">{t('library.field.style')}</span>
                <select bind:value={block.style}>
                  {#each textStyles as style (style)}<option value={style}>{t(`library.style.${style}`)}</option>{/each}
                </select>
              </label>
              <TextField label={t('library.field.text')} text={block.text} {translating} multiline={block.style !== 'heading'} onchange={(text) => (block.text = text)} />
            </div>
          {:else if block.type === 'trigger'}
            <TextField label={t('library.field.text')} text={block.text} {translating} multiline onchange={(text) => (block.text = text)} />
          {:else if block.type === 'checkbox' || block.type === 'fill-in'}
            <TextField label={t('library.field.label')} text={block.label} {translating} onchange={(text) => (block.label = text)} />
          {:else if block.type === 'track'}
            <div class="fields">
              <TextField label={t('library.field.label')} text={block.label} {translating} onchange={(text) => (block.label = text)} />
              <label class="field narrow">
                <span class="lab">{t('library.field.boxes')}</span>
                <input type="number" min="1" max="20" value={block.maximum ?? 1} onchange={(event) => (block.maximum = numberOf(event.currentTarget.value, 1))} />
              </label>
              <label class="check"><input type="checkbox" checked={block.shape === 'circle'} onchange={(event) => (event.currentTarget.checked ? (block.shape = 'circle') : delete block.shape)} /> {t('library.field.circles')}</label>
            </div>
          {:else if block.type === 'item'}
            {#key translating}<ItemBlockEditor {block} {translating} onuses={(uses) => setUses(index, uses)} />{/key}
          {:else if block.type === 'roll'}
            <div class="stats">
              <span class="lab">{t('library.field.stats')}</span>
              {#each allStats as stat (stat)}
                <label class="check"><input type="checkbox" checked={block.stats.includes(stat)} onchange={(event) => (block.stats = toggleStat(block.stats, stat, event.currentTarget.checked))} /> {stat}</label>
              {/each}
            </div>
          {:else if block.type === 'results'}
            <TextField label={t('library.field.strongHit')} text={block.strongHit} {translating} multiline onchange={(text) => (block.strongHit = text)} />
            <TextField label={t('library.field.weakHit')} text={block.weakHit} {translating} multiline onchange={(text) => (block.weakHit = text)} />
            <TextField label={t('library.field.miss')} text={block.miss} {translating} multiline onchange={(text) => (block.miss = text)} />
          {:else}
            <p class="hint">{t('library.keptAsCopied')}</p>
          {/if}
        </li>
      {/each}
    </ol>

    <div class="adds">
      <span class="lab">{t('library.add')}</span>
      {#each adds as what (what)}
        <button type="button" class="secondary" onclick={() => add(what)}>+ {t(`library.new.block.${what}`)}</button>
      {/each}
    </div>

    <div class="actions">
      <button type="button" class="primary" disabled={!draft.name.en.trim()} onclick={save}>{t('common.save')}</button>
      <button type="button" class="secondary" onclick={() => (history.length > 1 ? history.back() : go({ screen: 'library' }))}>{t('common.cancel')}</button>
      <button type="button" class="secondary" onclick={() => draft && exportEntries([$state.snapshot(draft) as Entry], draft.name.en)}>{t('library.export')}</button>
      <button type="button" class="secondary danger" onclick={deleteEntry}>{t('library.delete')}</button>
    </div>

    <h2>{t('library.preview')}</h2>
    <div class="preview"><EntryCard entry={draft} /></div>
  {/if}
</main>

<style>
  .page {
    max-width: 48rem;
    margin: 0 auto;
    padding: var(--space-3) var(--space-4) var(--space-6);
  }
  .head,
  .fields {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2) var(--space-3);
    align-items: flex-end;
  }
  .fields {
    align-items: flex-start;
  }
  .fields .check {
    align-self: flex-end;
    padding-bottom: var(--space-1);
  }
  .head {
    flex-direction: column;
    align-items: stretch;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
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
    padding: 2px var(--space-3);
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
  .narrow {
    flex: 0 0 auto;
  }
  .lab {
    font-size: var(--font-size-small);
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--color-muted);
  }
  .hint {
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  input[type='number'],
  select {
    font: inherit;
    padding: var(--space-1) var(--space-2);
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: var(--color-ink);
  }
  input[type='number'] {
    width: 4.5rem;
  }
  .check {
    display: flex;
    align-items: center;
    gap: var(--space-1);
  }
  .small {
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  .blocks {
    list-style: none;
    margin: var(--space-4) 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  .block {
    border: 1px solid var(--color-line);
    border-radius: var(--radius);
    background: var(--color-card);
    padding: var(--space-2) var(--space-3);
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  .block.hidden {
    border-style: dashed;
  }
  .row-head {
    display: flex;
    align-items: center;
    gap: var(--space-3);
  }
  .type {
    font-weight: 700;
    color: var(--color-accent);
  }
  .moves {
    margin-left: auto;
    display: flex;
    gap: var(--space-1);
  }
  .icon {
    font: inherit;
    border: 1px solid var(--color-line);
    background: none;
    color: var(--color-ink);
    border-radius: var(--radius-small);
    width: 2rem;
    height: 2rem;
    cursor: pointer;
  }
  .icon:disabled {
    opacity: 0.35;
    cursor: default;
  }
  .stats,
  .adds,
  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2) var(--space-3);
  }
  .actions {
    margin: var(--space-4) 0;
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
  .primary:disabled {
    opacity: 0.5;
    cursor: default;
  }
  .secondary {
    background: var(--color-card);
    color: var(--color-accent);
  }
  .adds .secondary {
    padding: var(--space-1) var(--space-2);
  }
  .danger {
    margin-left: auto;
  }
  /* Headings in ink with a brown rule; brown is for things to tap (step 10.6). */
  h2 {
    color: var(--color-ink);
    border-bottom: 1px solid var(--color-accent);
  }
</style>
