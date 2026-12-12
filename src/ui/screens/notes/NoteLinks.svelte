<!--
  Notes linked to something (step 6.8, INTERFACE.md C1, decided 2026-12-05): a small 🗒 with each
  linked note's title wherever it appears; hovering (PC) shows the note's text in a small preview with
  "Open note"; a click or tap opens it in the note pop-up to read and change (step 8.5d). "+ Note" links a new note or one you already have. Only the notes in
  reach of this screen: a player's own on their character, the GM's in a campaign they run.
  `entryId` is a link key (core/notes.ts): an entry, a part of one, a character, a board card, a note,
  a sheet zone, a follower, a steading section. `also`: more keys whose notes are shown (not added to).
  `rail` (step 8.5c, decided 2026-12-07, the user): the strip down a card's right edge (RailCard): a
  faint 🗒+ that is always there, then one 🗒 per note stacked downward; the first words of each title
  show when the card is wide enough. Otherwise a row, as on the notes list. `rail` with `row` (step 8.5f):
  the same borderless icons side by side, for a strip lying in a header line.
-->
<script lang="ts">
  import { noteTitle } from '../../../core/notes'
  import type { Note } from '../../../core/model'
  import { t } from '../../../texts/texts'
  import { notes } from '../../notes.svelte'

  let { entryId, also = [], add = true, rail = false, row = false }: { entryId: string; also?: string[]; add?: boolean; rail?: boolean; row?: boolean } = $props()

  /** Each linked note with the key it's linked by (so Unlink takes off the right link). */
  const linked = $derived.by(() => {
    if (!notes.scope) return []
    const seen = new Set<string>()
    const list: { note: Note; key: string }[] = []
    for (const key of [entryId, ...also]) {
      for (const note of notes.linkedTo(key)) {
        if (seen.has(note.id)) continue
        seen.add(note.id)
        list.push({ note, key })
      }
    }
    return list
  })
  const others = $derived(notes.sorted.filter((n) => !n.linkedEntryIds.includes(entryId)))
  let popup: string | undefined = $state()
  let pinned = $state(false)
  let menu = $state(false)
  /** The first word or two of a title, for the strip. */
  const short = (title: string) => {
    const words = title.trim().split(/\s+/)
    return words.slice(0, 2).join(' ') + (words.length > 2 ? '…' : '')
  }

  function hover(note: Note | undefined) {
    if (!pinned) popup = note?.id
  }
  /** A click or tap: the note in the pop-up, to read and change (step 8.5d). */
  function tap(note: Note, event: MouseEvent) {
    close()
    notes.edit(note.id, event.currentTarget as Element)
  }
  function close() {
    popup = undefined
    pinned = false
  }
  let addButtonElement: HTMLElement | undefined = $state()
  /** A new note, linked here, opened in the pop-up where 🗒+ was clicked (step 8.5d). */
  async function newNote() {
    menu = false
    const note = await notes.create()
    if (!note) return
    await notes.link(note.id, entryId)
    notes.edit(note.id, addButtonElement, true)
  }
  async function linkTo(note: Note) {
    menu = false
    await notes.link(note.id, entryId)
  }
  const shownNote = $derived(notes.get(popup))
  /** The strip shows at most this many notes; the rest sit behind "🗒 +n" (2026-12-12: many notes overlapped the card). */
  const railMax = 2
  const shown = $derived(rail && linked.length > railMax + 1 ? linked.slice(0, railMax) : linked)
  const hidden = $derived(linked.slice(shown.length))
  let more = $state(false)
  let moreButton: HTMLElement | undefined = $state()
</script>

{#snippet addButton()}
  <span class="holder add-holder">
    <button bind:this={addButtonElement} type="button" class="add compact" aria-expanded={menu} aria-label={t('notes.linkNote')} title={t('notes.linkNote')} onclick={() => (menu = !menu)}>{rail ? '🗒+' : `+ ${t('notes.note')}`}</button>
    {#if menu}
      <div class="popup menu" role="menu">
        <button type="button" role="menuitem" onclick={newNote}>+ {t('notes.newLinked')}</button>
        {#each others.slice(0, 12) as note (note.id)}
          <button type="button" role="menuitem" onclick={() => linkTo(note)}>🗒 {noteTitle(note)}</button>
        {/each}
      </div>
    {/if}
  </span>
{/snippet}

{#if notes.scope && (linked.length || add)}
  <div class="links" class:rail class:row>
    {#if rail && add}{@render addButton()}{/if}
    {#each shown as { note, key } (note.id)}
      <span class="holder" role="presentation" onpointerenter={(e) => e.pointerType === 'mouse' && hover(note)} onpointerleave={(e) => e.pointerType === 'mouse' && hover(undefined)}>
        <button type="button" class="icon compact" aria-expanded={popup === note.id} aria-label={noteTitle(note)} title={noteTitle(note)} onclick={(event) => tap(note, event)}>🗒<span class="title">{rail ? short(noteTitle(note)) : noteTitle(note)}</span></button>
        {#if popup === note.id && shownNote}
          <div class="popup" role="dialog" aria-label={noteTitle(shownNote)}>
            <p class="head"><strong>{noteTitle(shownNote)}</strong> <span class="muted">{shownNote.sessionDate}</span></p>
            {#if shownNote.text.trim()}<p class="text">{shownNote.text}</p>{/if}
            <p class="tools">
              <button type="button" class="quiet" onclick={() => { close(); notes.openNote(note.id) }}>{t('notes.open')}</button>
              <button type="button" class="quiet" onclick={() => { close(); notes.unlink(note.id, key) }}>{t('notes.unlink')}</button>
              {#if pinned}<button type="button" class="quiet" onclick={close}>✕</button>{/if}
            </p>
          </div>
        {/if}
      </span>
    {/each}
    {#if hidden.length}
      <span class="holder">
        <button bind:this={moreButton} type="button" class="icon compact more" aria-expanded={more} title={t('notes.more', { count: hidden.length })} aria-label={t('notes.more', { count: hidden.length })} onclick={() => (more = !more)}>🗒 +{hidden.length}</button>
        {#if more}
          <div class="popup menu" role="menu">
            {#each hidden as { note } (note.id)}
              <button type="button" role="menuitem" onclick={() => { more = false; close(); notes.edit(note.id, moreButton) }}>🗒 {noteTitle(note)}</button>
            {/each}
          </div>
        {/if}
      </span>
    {/if}
    {#if !rail && add}{@render addButton()}{/if}
  </div>
{/if}

<style>
  .links {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
    margin: var(--space-1) 0;
    font-size: var(--font-size-small);
  }
  .holder {
    position: relative;
  }
  .icon,
  .add {
    font: inherit;
    font-size: var(--font-size-small);
    border: 1px solid var(--color-line);
    border-radius: 999px;
    background: var(--color-card);
    color: var(--color-ink);
    cursor: pointer;
    padding: 0 var(--space-2);
    max-width: 14rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .icon .title {
    margin-left: 0.3em;
  }
  .add {
    color: var(--color-muted);
    border-style: dashed;
    opacity: 0.55;
  }
  /* Touch screens: a pill you can hit, but not a full-height button under every entry's name (step 7.1). */
  @media (pointer: coarse) {
    .add,
    .icon {
      min-height: 2.25rem;
    }
  }
  .add:hover,
  .add:focus-visible,
  .add[aria-expanded='true'] {
    opacity: 1;
  }
  /* The strip down a card's edge: stacked, borderless; titles only where the card is wide (RailCard). */
  .rail {
    flex-direction: column;
    flex-wrap: nowrap;
    align-items: flex-end;
    gap: 2px;
    margin: 0;
  }
  .rail.row {
    flex-direction: row-reverse;
    flex-wrap: wrap;
    align-items: center;
  }
  .rail .icon,
  .rail .add {
    border: none;
    background: none;
    padding: 2px 4px;
    border-radius: var(--radius-small);
  }
  .rail .icon:hover,
  .rail .add:hover {
    background: var(--color-paper);
  }
  .rail .add {
    opacity: 0.4;
  }
  .rail .icon .title {
    display: none;
    max-width: 7rem;
    overflow: hidden;
    text-overflow: ellipsis;
    vertical-align: bottom;
    color: var(--color-muted);
  }
  @container railcard (min-width: 30rem) {
    .rail .icon .title {
      display: inline-block;
    }
  }
  .rail .popup {
    left: auto;
    right: 0;
  }
  .popup {
    position: absolute;
    z-index: 20;
    top: calc(100% + 4px);
    left: 0;
    width: min(18rem, 80vw);
    max-height: 16rem;
    overflow: auto;
    background: var(--color-card);
    border: 1px solid var(--color-accent);
    border-radius: var(--radius-small);
    box-shadow: 0 4px 12px rgb(0 0 0 / 0.3);
    padding: var(--space-2);
    text-align: left;
    white-space: normal;
  }
  .popup p {
    margin: 0 0 var(--space-1);
  }
  .text {
    white-space: pre-wrap;
  }
  .muted {
    color: var(--color-muted);
  }
  .tools {
    display: flex;
    gap: var(--space-3);
  }
  .menu {
    display: flex;
    flex-direction: column;
  }
  .menu button {
    font: inherit;
    text-align: left;
    border: none;
    background: none;
    color: var(--color-ink);
    padding: var(--space-1);
    cursor: pointer;
  }
  .menu button:hover {
    background: var(--color-line);
  }
  .quiet {
    border: none;
    background: none;
    color: var(--color-accent);
    text-decoration: underline;
    cursor: pointer;
    padding: 0;
    font: inherit;
  }
</style>
