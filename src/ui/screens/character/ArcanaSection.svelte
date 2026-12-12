<!--
  The arcana the character holds, on the Gear tab (step 5.3, decided 2026-12-06, the user):
  each as a card (ArcanumCard), then "+ Arcanum": a search over the Book II arcana not held yet,
  minor and major, by the name of the side you see first. When adding: only its unknown side, or
  already unlocked (the Seeker's mastered one), and kept on you or stored away.
  2026-12-12 (the user): the artifacts and treasures found in Book II's chapters are carried here too
  ("+ Arcanum or artifact", the kinds Artifact and Treasure), and so is an item the GM gave.
-->
<script lang="ts">
  import SearchBox from '../../blocks/SearchBox.svelte'
  import { addInventoryItem } from '../../../core/characters'
  import { arcanaToAdd, isMajorArcanum, shownName, thingsHeld } from '../../../core/arcana'
  import { textIn, type Entry } from '../../../core/model'
  import { entriesOfKind, getEntry } from '../../../content/library'
  import { bookLanguage } from '../../../texts/language.svelte'
  import { t } from '../../../texts/texts'
  import Dialog from '../../blocks/Dialog.svelte'
  import BookText from '../../blocks/BookText.svelte'
  import type { CharacterSession } from '../../characterSession.svelte'
  import ArcanumCard from './ArcanumCard.svelte'
  import { customLibrary } from '../../customLibrary.svelte'

  let { session }: { session: CharacterSession } = $props()
  const held = $derived(thingsHeld(session.character.inventory, getEntry))
  // The books' arcana and your library's (step 5.4), and the artifacts and treasures, again when the library changes.
  const all = $derived((customLibrary.version, [...entriesOfKind('arcanum'), ...entriesOfKind('item')]))
  type Kind = 'all' | 'minor' | 'major' | 'artifact' | 'treasure'
  const kindOf = (e: Entry): Exclude<Kind, 'all'> => (e.kind === 'item' ? (e.tags.includes('artifact') ? 'artifact' : 'treasure') : isMajorArcanum(e) ? 'major' : 'minor')
  const kindLabel = (k: Exclude<Kind, 'all'>) => t(`arcana.kind.${k}`)

  let open = $state(false)
  let search = $state('')
  let kind: Kind = $state('all')
  let chosen: Entry | undefined = $state()
  let unlocked = $state(false)
  let kept = $state(true)

  const name = (e: Entry) => textIn(shownName(e, false), bookLanguage())
  const offered = $derived(
    arcanaToAdd(all, session.character.inventory, bookLanguage()).filter((e) => {
      if (kind !== 'all' && kindOf(e) !== kind) return false
      const words = search.toLowerCase().trim().split(/\s+/).filter(Boolean)
      return words.every((w) => name(e).toLowerCase().includes(w))
    }),
  )

  function start() {
    search = ''
    kind = 'all'
    chosen = undefined
    unlocked = false
    kept = true
    open = true
  }
  function add() {
    if (!chosen) return
    const portable = chosen.blocks.some((b) => b.type === 'item')
    session.apply(addInventoryItem(session.character, chosen.id, { equipped: portable && kept, ...(unlocked ? { revealed: true } : {}) }))
    open = false
  }
</script>

<section class="arcana">
  <h3>{t('arcana.title')}</h3>
  {#each held as { item, entry } (item.id)}
    <ArcanumCard {session} {item} {entry} />
  {:else}
    <p class="empty">{t('arcana.none')}</p>
  {/each}
  <button type="button" class="action" onclick={start}>+ {t('arcana.add')}</button>
</section>

{#if open}
  <Dialog title={t('arcana.addTitle')} bind:open wide confirmLabel={t('arcana.addConfirm')} confirmDisabled={!chosen} onconfirm={add}>
    <div class="picker">
      <SearchBox bind:value={search} label={t('arcana.search')} />
      <div class="kinds" role="radiogroup" aria-label={t('arcana.kind')}>
        {#each ['all', 'minor', 'major', 'artifact', 'treasure'] as const as k (k)}
          <label><input type="radio" bind:group={kind} value={k} /> {t(`arcana.kind.${k}`)}</label>
        {/each}
      </div>
      <ul class="list">
        {#each offered as entry (entry.id)}
          <li>
            <button type="button" class:picked={chosen?.id === entry.id} onclick={() => (chosen = entry)}>
              <span class="name"><BookText text={shownName(entry, false)} /></span>
              <span class="meta">{kindLabel(kindOf(entry))}</span>
            </button>
          </li>
        {:else}
          <li class="empty">{t('arcana.noMatch')}</li>
        {/each}
      </ul>
      {#if chosen}
        {#if chosen.kind === 'arcanum'}<label class="option"><input type="checkbox" bind:checked={unlocked} /> {t('arcana.startUnlocked')}</label>{/if}
        {#if chosen.blocks.some((b) => b.type === 'item')}
          <label class="option"><input type="checkbox" bind:checked={kept} /> {t('arcana.kept')}</label>
        {/if}
      {/if}
    </div>
  </Dialog>
{/if}

<style>
  .arcana {
    margin-top: var(--space-4);
  }
  .empty {
    color: var(--color-muted);
  }
  /* The app's button look, as on "+ Follower" (RepeatView): brown outline; quiet ones grey. */
  .action {
    font: inherit;
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--color-accent);
    border-radius: var(--radius-small);
    background: var(--color-card);
    color: var(--color-accent);
    cursor: pointer;
  }
    .picker {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    min-width: 0;
  }
  .kinds {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-3);
  }
  .kinds label,
  .option {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: var(--space-1);
  }
  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    max-height: 18rem;
    overflow-y: auto;
    border: 1px solid var(--color-line);
    border-radius: var(--radius);
  }
  .list button {
    font: inherit;
    display: flex;
    justify-content: space-between;
    gap: var(--space-2);
    width: 100%;
    text-align: left;
    border: none;
    border-bottom: 1px solid var(--color-line);
    border-radius: 0;
    background: none;
    color: var(--color-ink);
    padding: var(--space-1) var(--space-2);
    cursor: pointer;
  }
  .list button.picked {
    background: var(--color-accent);
    color: var(--color-on-accent);
  }
  .meta {
    color: inherit;
    opacity: 0.7;
    font-size: 0.85rem;
  }
  .list .empty {
    padding: var(--space-2);
  }
</style>
