<!--
  One note's fields (steps 6.7–6.8, split out in step 8.5d): title (the date until you give one), the
  session date, plain text with line breaks, saved as you type; the links as chips (tap: open, ✕: unlink)
  with "+ Link" (an entry from the finder, a character, a board card, another note); the GM's 📌 Pin to
  board; Delete. Used by the notes list and by the note pop-up (NotePopup).
-->
<script lang="ts">
  import { onDestroy } from 'svelte'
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
  import { holdPendingSave } from '../../pendingSaves'

  let { note, gm = false, rows = 6, autofocus = false, onremoved }: { note: Note; gm?: boolean; rows?: number; autofocus?: boolean; onremoved?: () => void } = $props()
  const shown = $derived(notes.sorted)
  let titleInput: HTMLInputElement | undefined = $state()
  $effect(() => {
    if (autofocus && titleInput) titleInput.focus()
  })

  // Typing saves after a short pause (and when leaving).
  const timers = new Map<string, ReturnType<typeof setTimeout>>()
  const pending = new Map<string, Partial<Pick<Note, 'title' | 'sessionDate' | 'text'>>>()
  function write(id: string, update: Partial<Pick<Note, 'title' | 'sessionDate' | 'text'>>) {
    pending.set(id, { ...pending.get(id), ...update })
    clearTimeout(timers.get(id))
    timers.set(id, setTimeout(() => flush(id), 400))
    // Saved at once if the page is hidden or closed before the pause (review 2026-12-09, finding 2).
    releaseHold ??= holdPendingSave(flushAll)
  }
  let releaseHold: (() => void) | undefined
  function flushAll() {
    for (const id of [...pending.keys()]) flush(id)
  }
  function flush(id: string) {
    const update = pending.get(id)
    pending.delete(id)
    clearTimeout(timers.get(id))
    if (update) void notes.change(id, update)
    if (!pending.size) {
      releaseHold?.()
      releaseHold = undefined
    }
  }
  onDestroy(flushAll)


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
    if (!confirm(t('notes.deleteConfirm', { title: noteTitle(note) }))) return
    await notes.remove(note.id)
    onremoved?.()
  }

  let pinnedId = $state('')
  async function pin(note: Note) {
    flush(note.id)
    const board = await boards.pinNote(note.id, t('boards.firstName'))
    if (board) pinnedId = note.id
  }
</script>

<div class="fields">
  <div class="row">
    <label class="field grow">{t('notes.title')} <input bind:this={titleInput} type="text" value={note.title} placeholder={note.sessionDate} oninput={(e) => write(note.id, { title: e.currentTarget.value })} /></label>
    <label class="field">{t('notes.date')} <input type="date" value={note.sessionDate} onchange={(e) => e.currentTarget.value && write(note.id, { sessionDate: e.currentTarget.value })} /></label>
  </div>
  <label class="field">{t('notes.text')} <textarea {rows} value={note.text} oninput={(e) => write(note.id, { text: e.currentTarget.value })}></textarea></label>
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

<style>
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
