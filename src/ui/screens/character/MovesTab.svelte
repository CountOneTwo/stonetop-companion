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
  import RuleWarnings from '../../blocks/RuleWarnings.svelte'
  import { moveCountWarnings } from '../../../core/levelUp'
  import { backgroundOf } from '../../../core/creation'
  import { normalize, textsOf } from '../../../core/finder'
  import BlockList from '../../blocks/BlockList.svelte'
  import ArcanumMoves from './ArcanumMoves.svelte'
  import { arcanumMoves } from '../../../core/arcana'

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
  /** More of the playbook's moves than the level allows (step 4.3). */
  const countWarnings = $derived.by(() => {
    const playbook = getEntry(character.playbookId)
    return playbook && character.creationStep === undefined ? moveCountWarnings(playbook, sheet.values, sheet.entry) : []
  })
  /** The background picked, with its text (drawn as on the Playbook tab). */
  const background = $derived.by(() => {
    const playbook = getEntry(character.playbookId)
    const choice = playbook?.blocks.find((b): b is ChoiceBlock => b.type === 'choice' && b.id === 'background')
    const id = playbook ? backgroundOf(playbook, sheet.values) : undefined
    const option = choice?.options.find((o) => o.id === id)
    return playbook && option?.details?.length ? { playbook, option, details: option.details } : undefined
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
  function split(category: MoveCategory): { taken: Entry[]; rest: Entry[]; rules?: Entry } {
    const entries = category.entryIds.map(getEntry).filter((e) => e !== undefined).filter((e) => matchesSearch(e, search, bookLanguage()))
    if (!category.own) return { taken: [], rest: entries }
    const held = category.arcanum
    const rules = held ? arcanumMoves(held.entry, !!held.item.revealed, getEntry).rules : undefined
    return {
      taken: entries.filter(isTaken),
      rest: takenOnly ? [] : entries.filter((e) => !isTaken(e)),
      ...(rules && matchesSearch(rules, search, bookLanguage()) ? { rules } : {}),
    }
  }
</script>

<div class="filters" role="group" aria-label={t('moves.show')}>
  {#if background}
    <label class:off={hidden.includes('background')}>
      <input type="checkbox" checked={!hidden.includes('background')} onchange={() => toggle('background')} />
      {t('moves.fromBackground')}
    </label>
  {/if}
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
<RuleWarnings warnings={countWarnings} />

{#if background && backgroundShown}
  <section>
    <h3>
      {t('moves.fromBackground')}: {textIn(background.option.label, bookLanguage())}
      {#if hidden.includes('background')}
        <span class="hidden-note">{t('moves.hiddenCategory')}</span>
        <button type="button" class="show" onclick={() => toggle('background')}>{t('moves.showCategory')}</button>
      {/if}
    </h3>
    <div class="background"><BlockList blocks={background.details} entryId={background.playbook.id} owner={background.option.label.en} /></div>
  </section>
{/if}

{#each listed as category (category.id)}
  {@const { taken, rest, rules } = split(category)}
  {#if taken.length || rest.length || rules || (category.arcanum && !search.trim())}
  <section>
    <h3>
      {titleOf(category)}
      {#if hidden.includes(category.id)}
        <span class="hidden-note">{t('moves.hiddenCategory')}</span>
        <button type="button" class="show" onclick={() => toggle(category.id)}>{t('moves.showCategory')}</button>
      {/if}
    </h3>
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
  </section>
  {/if}
{/each}

{#if search.trim() && !backgroundShown && listed.every((c) => { const { taken, rest, rules } = split(c); return !taken.length && !rest.length && !rules })}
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
  .background {
    background: var(--color-card);
    border: 1px solid var(--color-line);
    border-radius: var(--radius);
    padding: var(--space-1) var(--space-3);
  }
  .list {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
</style>
