<!--
  Session notes (step 6.7, INTERFACE.md A2c and B2, decided 2026-12-06, the user): dated notes, newest
  first; "+ New session note" starts today's. Each note: a title (the date until you give one), the
  session date, and plain text with line breaks; saved as you type. On the Story tab they are the
  player's own (never in the character file); on the campaign screen's Notes tab the GM's (never in a
  file for players), where a note can also be pinned to a board as a card.
-->
<script lang="ts">
  import { onDestroy, tick } from 'svelte'
  import { shownName } from '../../../core/arcana'
  import { textIn } from '../../../core/model'
  import { getEntry } from '../../../content/library'
  import { bookLanguage } from '../../../texts/language.svelte'
  import { finder } from '../../finderState.svelte'
  import { linkKey, linkTarget, noteTitle, type LinkTarget } from '../../../core/notes'
  import type { Character, Note } from '../../../core/model'
  import type { BoardCard } from '../../../core/boards'
  import { listCharacters } from '../../../storage/characterStore'
  import { database } from '../../database'
  import { go } from '../../router.svelte'
  import { fight } from '../../fight.svelte'
  import NoteLinks from './NoteLinks.svelte'
  import { t } from '../../../texts/texts'
  import { boards } from '../../boards.svelte'
  import { notes } from '../../notes.svelte'

  let { gm = false, hint = '' }: { gm?: boolean; hint?: string } = $props()

  /** Which notes are unfolded: the newest by default, and any just made. */
  let openIds: string[] = $state([])
  let touched = $state(false)
  const shown = $derived(notes.sorted)
  const isOpen = (note: Note) => openIds.includes(note.id) || (!touched && note.id === shown[0]?.id)
  function toggle(note: Note) {
    if (!touched) {
      // From now on only what is in the list is open (the newest was open by default).
      touched = true
      if (shown[0]) openIds = [shown[0].id]
    }
    openIds = openIds.includes(note.id) ? openIds.filter((id) => id !== note.id) : [...openIds, note.id]
  }

  async function create() {
    const note = await notes.create()
    if (note) {
      touched = true
      openIds = [...openIds, note.id]
    }
  }

  // Typing saves after a short pause (and when leaving).
  const timers = new Map<string, ReturnType<typeof setTimeout>>()
  const pending = new Map<string, Partial<Pick<Note, 'title' | 'sessionDate' | 'text'>>>()
  function write(id: string, update: Partial<Pick<Note, 'title' | 'sessionDate' | 'text'>>) {
    pending.set(id, { ...pending.get(id), ...update })
    clearTimeout(timers.get(id))
    timers.set(id, setTimeout(() => flush(id), 400))
  }
  function flush(id: string) {
    const update = pending.get(id)
    pending.delete(id)
    clearTimeout(timers.get(id))
    if (update) void notes.change(id, update)
  }
  onDestroy(() => {
    for (const id of [...pending.keys()]) flush(id)
  })

  // "Open note" from an entry (step 6.8): unfold it and scroll to it.
  $effect(() => {
    const id = notes.focus
    if (!id || !notes.get(id)) return
    if (!touched) {
      touched = true
      if (shown[0]) openIds = [shown[0].id]
    }
    if (!openIds.includes(id)) openIds = [...openIds, id]
    notes.focus = undefined
    tick().then(() => document.getElementById(`note-${id}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }))
  })

  // Linked entries (step 6.8): a player sees an arcanum by its unknown side's name.
  const entryName = (id: string) => {
    const entry = getEntry(id)
    return entry ? textIn(gm ? entry.name : shownName(entry, false), bookLanguage()) : t('boards.gone')
  }

  // Characters, board cards and other notes can be linked too (decided 2026-12-07, the user).
  let characters: Character[] = $state.raw([])
  $effect(() => {
    const campaignId = notes.scope?.campaignId
    if (!campaignId) return
    listCharacters(database, campaignId).then((list) => (characters = list)).catch(() => {})
  })
  const characterName = (c: Character | undefined) => (c ? c.name || t('character.unnamed') : t('boards.gone'))
  function cardName(card: BoardCard): string {
    if (card.kind === 'text') return card.title || t('boards.untitled')
    if (card.kind === 'entry') return card.ref ? entryName(card.ref) : t('boards.gone')
    if (card.kind === 'opponent') {
      const o = fight.opponents.find((x) => x.id === card.ref)
      return o ? `${textIn(o.name, bookLanguage())}${o.number ? ` ${o.number}` : ''}` : t('boards.gone')
    }
    if (card.kind === 'note') return noteTitle(notes.get(card.ref) ?? { title: '', sessionDate: '?' })
    return characterName(characters.find((c) => c.id === card.ref))
  }
  const findCard = (boardId: string, cardId: string) => {
    const board = boards.all.find((b) => b.id === boardId)
    return { board, card: board?.cards.find((c) => c.id === cardId) }
  }
  /** A part of an entry: the entry's name and the heading, box or choice it is (step 8.5c). */
  const blockName = (entryId: string, blockId: string) => {
    const entry = getEntry(entryId)
    const block = entry?.blocks.find((b) => b.id === blockId.replace(/^.*\]\//, ''))
    const label = block && 'label' in block && block.label ? block.label : block && block.type === 'text' ? block.text : undefined
    const part = label ? textIn(label, bookLanguage()).replace(/<[^>]+>/g, '') : ''
    return part ? `${entryName(entryId)} · ${part}` : entryName(entryId)
  }
  function linkName(key: string): string {
    const target = linkTarget(key)
    if (target.kind === 'entry') return entryName(target.id)
    if (target.kind === 'block') return blockName(target.entryId, target.blockId)
    if (target.kind === 'follower') return entryName(target.entryId)
    if (target.kind === 'zone') return `▤ ${t(`sheet.zone.${target.id}`)}`
    if (target.kind === 'steading') return `🏘 ${t('steading.title')}: ${t(target.id === 'stats' ? 'steading.title' : `steading.${target.id}`)}`
    if (target.kind === 'opponent') {
      const o = fight.opponents.find((x) => x.id === target.id)
      return `⚔ ${o ? textIn(o.name, bookLanguage()) : t('boards.gone')}`
    }
    if (target.kind === 'character') return `♥ ${characterName(characters.find((c) => c.id === target.id))}`
    if (target.kind === 'note') {
      const other = notes.get(target.id)
      return `🗒 ${other ? noteTitle(other) : t('boards.gone')}`
    }
    const { board, card } = findCard(target.boardId, target.cardId)
    return board && card ? `▦ ${board.name}: ${cardName(card)}` : t('boards.gone')
  }
  function openLink(key: string) {
    const target = linkTarget(key)
    if (target.kind === 'entry') return openEntry(target.id)
    if (target.kind === 'block' || target.kind === 'follower') return openEntry(target.entryId)
    if (target.kind === 'zone' || target.kind === 'steading' || target.kind === 'opponent') return
    if (target.kind === 'character') return characters.some((c) => c.id === target.id) && go({ screen: 'character', characterId: target.id })
    if (target.kind === 'note') return notes.get(target.id) && notes.openNote(target.id)
    if (findCard(target.boardId, target.cardId).card) boards.show(target.boardId)
  }

  /** The "+ Link" menu of a note: what can be linked, by kind. */
  let linking: string | undefined = $state()
  let linkKind: 'character' | 'card' | 'note' | undefined = $state()
  function openLinkMenu(note: Note) {
    flush(note.id)
    linkKind = undefined
    linking = linking === note.id ? undefined : note.id
  }
  async function linkTo(note: Note, target: LinkTarget) {
    linking = undefined
    await notes.link(note.id, linkKey(target))
  }
  function linkEntry(note: Note) {
    flush(note.id)
    finder.linkTo = note.id
    finder.open = true
  }
  function openEntry(id: string) {
    if (!getEntry(id)) return
    finder.show = id
    finder.open = true
  }

  async function remove(note: Note) {
    if (confirm(t('notes.deleteConfirm', { title: noteTitle(note) }))) await notes.remove(note.id)
  }

  let pinnedId = $state('')
  async function pin(note: Note) {
    flush(note.id)
    const board = await boards.pinNote(note.id, t('boards.firstName'))
    if (board) pinnedId = note.id
  }
</script>

<section class="notes">
  <header>
    <button type="button" class="primary" onclick={create}>+ {t('notes.new')}</button>
    {#if hint}<p class="hint">{hint}</p>{/if}
  </header>
  {#each shown as note (note.id)}
    <article class="note" id={`note-${note.id}`}>
      <button type="button" class="head" aria-expanded={isOpen(note)} onclick={() => toggle(note)}>
        <span class="fold" aria-hidden="true">{isOpen(note) ? '▾' : '▸'}</span>
        <span class="title">{noteTitle(note)}</span>
        {#if note.title.trim()}<span class="date">{note.sessionDate}</span>{/if}
      </button>
      {#if isOpen(note)}
        <div class="fields">
          <div class="row">
            <label class="field grow">{t('notes.title')} <input type="text" value={note.title} placeholder={note.sessionDate} oninput={(e) => write(note.id, { title: e.currentTarget.value })} /></label>
            <label class="field">{t('notes.date')} <input type="date" value={note.sessionDate} onchange={(e) => e.currentTarget.value && write(note.id, { sessionDate: e.currentTarget.value })} /></label>
          </div>
          <label class="field">{t('notes.text')} <textarea rows="6" value={note.text} oninput={(e) => write(note.id, { text: e.currentTarget.value })}></textarea></label>
          <div class="linked">
            <span class="muted">{t('notes.linked')}</span>
            {#each note.linkedEntryIds as id (id)}
              <span class="chip"><button type="button" class="chip-name" onclick={() => openLink(id)}>{linkName(id)}</button><button type="button" class="chip-x" aria-label={t('notes.unlinkEntry', { name: linkName(id) })} title={t('notes.unlinkEntry', { name: linkName(id) })} onclick={() => notes.unlink(note.id, id)}>✕</button></span>
            {/each}
            <span class="link-wrap">
              <button type="button" class="quiet" aria-expanded={linking === note.id} onclick={() => openLinkMenu(note)}>+ {t('notes.link')}</button>
              {#if linking === note.id}
                <div class="link-menu" role="menu">
                  {#if !linkKind}
                    <button type="button" role="menuitem" onclick={() => { linking = undefined; linkEntry(note) }}>📖 {t('notes.linkKind.entry')}</button>
                    <button type="button" role="menuitem" onclick={() => (linkKind = 'character')}>♥ {t('notes.linkKind.character')} ›</button>
                    {#if gm}<button type="button" role="menuitem" onclick={() => (linkKind = 'card')}>▦ {t('notes.linkKind.card')} ›</button>{/if}
                    <button type="button" role="menuitem" onclick={() => (linkKind = 'note')}>🗒 {t('notes.linkKind.note')} ›</button>
                  {:else}
                    <button type="button" role="menuitem" class="back" onclick={() => (linkKind = undefined)}>‹ {t(`notes.linkKind.${linkKind}`)}</button>
                    {#if linkKind === 'character'}
                      {#each characters as c (c.id)}
                        <button type="button" role="menuitem" disabled={note.linkedEntryIds.includes(linkKey({ kind: 'character', id: c.id }))} onclick={() => linkTo(note, { kind: 'character', id: c.id })}>{characterName(c)}</button>
                      {:else}<p class="muted">{t('campaign.noPlayers')}</p>{/each}
                    {:else if linkKind === 'card'}
                      {#each boards.all as board (board.id)}
                        <p class="group">{board.name}</p>
                        {#each board.cards as card (card.id)}
                          <button type="button" role="menuitem" disabled={note.linkedEntryIds.includes(linkKey({ kind: 'card', boardId: board.id, cardId: card.id }))} onclick={() => linkTo(note, { kind: 'card', boardId: board.id, cardId: card.id })}>{cardName(card)}</button>
                        {:else}<p class="muted">{t('boards.emptyBoard')}</p>{/each}
                      {:else}<p class="muted">{t('boards.none')}</p>{/each}
                    {:else}
                      {#each shown.filter((n) => n.id !== note.id) as other (other.id)}
                        <button type="button" role="menuitem" disabled={note.linkedEntryIds.includes(linkKey({ kind: 'note', id: other.id }))} onclick={() => linkTo(note, { kind: 'note', id: other.id })}>{noteTitle(other)}</button>
                      {:else}<p class="muted">{t('notes.none')}</p>{/each}
                    {/if}
                  {/if}
                </div>
              {/if}
            </span>
          </div>
          <NoteLinks entryId={linkKey({ kind: 'note', id: note.id })} add={false} />
          <div class="tools">
            {#if gm}
              <button type="button" class="quiet" onclick={() => pin(note)}>📌 {t('notes.pin')}</button>
              {#if pinnedId === note.id}<span class="muted" role="status">{t('boards.pinned')}</span>{/if}
            {/if}
            <button type="button" class="quiet" onclick={() => remove(note)}>{t('notes.delete')}</button>
          </div>
        </div>
      {:else if note.text.trim()}
        <p class="first">{note.text.trim().split('\n')[0]}</p>
      {/if}
    </article>
  {:else}
    <p class="muted">{t('notes.none')}</p>
  {/each}
</section>

<style>
  .notes {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2) var(--space-3);
  }
  .hint,
  .muted {
    color: var(--color-muted);
    font-size: var(--font-size-small);
    margin: 0;
  }
  .link-wrap {
    position: relative;
  }
  .link-menu {
    position: absolute;
    z-index: 20;
    top: calc(100% + 4px);
    left: 0;
    display: flex;
    flex-direction: column;
    min-width: 14rem;
    max-height: 18rem;
    overflow-y: auto;
    padding: var(--space-1);
    background: var(--color-card);
    border: 1px solid var(--color-accent);
    border-radius: var(--radius-small);
    box-shadow: 0 4px 12px rgb(0 0 0 / 0.3);
  }
  .link-menu button {
    font: inherit;
    text-align: left;
    border: none;
    background: none;
    color: var(--color-ink);
    padding: var(--space-1);
    cursor: pointer;
  }
  .link-menu button:hover:not(:disabled) {
    background: var(--color-line);
  }
  .link-menu button:disabled {
    opacity: 0.4;
    cursor: default;
  }
  .link-menu .group {
    margin: var(--space-1) 0 0;
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  .note {
    background: var(--color-card);
    border: 1px solid var(--color-line);
    border-radius: var(--radius);
    padding: var(--space-1) var(--space-3) var(--space-2);
  }
  .head {
    display: flex;
    align-items: baseline;
    gap: var(--space-2);
    width: 100%;
    border: none;
    background: none;
    color: var(--color-ink);
    font: inherit;
    text-align: left;
    cursor: pointer;
    padding: var(--space-1) 0;
  }
  .title {
    font-weight: 700;
    flex: 1;
  }
  .date,
  .fold {
    color: var(--color-muted);
    font-size: var(--font-size-small);
  }
  .first {
    margin: 0;
    color: var(--color-muted);
    font-size: var(--font-size-small);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .fields {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  .grow {
    flex: 1;
    min-width: 10rem;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: var(--font-size-small);
    color: var(--color-muted);
  }
  .field input,
  .field textarea {
    font: inherit;
    font-size: var(--font-size-normal);
    padding: var(--space-1) var(--space-2);
    color: var(--color-ink);
    background: var(--color-background, var(--color-card));
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
  }
  .field textarea {
    resize: vertical;
  }
  .linked {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-1) var(--space-2);
    font-size: var(--font-size-small);
  }
  .chip {
    display: inline-flex;
    align-items: center;
    border: 1px solid var(--color-line);
    border-radius: 999px;
    overflow: hidden;
  }
  .chip-name,
  .chip-x {
    font: inherit;
    border: none;
    background: none;
    color: var(--color-ink);
    cursor: pointer;
    padding: 0 var(--space-2);
  }
  .chip-x {
    color: var(--color-muted);
    border-left: 1px solid var(--color-line);
  }
  .tools {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    align-items: center;
  }
  .primary {
    font: inherit;
    padding: var(--space-2) var(--space-4);
    border-radius: var(--radius-small);
    border: 1px solid var(--color-accent);
    background: var(--color-accent);
    color: var(--color-on-accent);
    cursor: pointer;
  }
  .quiet {
    border: none;
    background: none;
    color: var(--color-muted);
    text-decoration: underline;
    cursor: pointer;
    padding: 0;
    font: inherit;
    font-size: var(--font-size-small);
  }
</style>
