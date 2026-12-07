<!--
  Notes linked to an entry (step 6.8, INTERFACE.md C1, decided 2026-12-05): a small 🗒 icon with each
  linked note's title wherever the entry appears; hovering (PC) or tapping (phone) shows the note's text
  in a small popup with "Open note". "+ Note" links a new note or one you already have. Only the notes
  in reach of this screen: a player's own on their character, the GM's in a campaign they run.
  On entry cards (`hoverAdd`, decided 2026-12-07, the user) they sit at the bottom of the card and
  "+ Note" shows only while the card is hovered or focused (on touch screens: always).
  `entryId` is a link key (core/notes.ts): an entry, a character, a board card or a note.
-->
<script lang="ts">
  import { noteTitle } from '../../../core/notes'
  import type { Note } from '../../../core/model'
  import { t } from '../../../texts/texts'
  import { notes } from '../../notes.svelte'

  let { entryId, add = true, hoverAdd = false }: { entryId: string; add?: boolean; hoverAdd?: boolean } = $props()

  const linked = $derived(notes.scope ? notes.linkedTo(entryId) : [])
  const others = $derived(notes.sorted.filter((n) => !n.linkedEntryIds.includes(entryId)))
  let popup: string | undefined = $state()
  let pinned = $state(false)
  let menu = $state(false)

  function hover(note: Note | undefined) {
    if (!pinned) popup = note?.id
  }
  function tap(note: Note) {
    if (popup === note.id && pinned) {
      popup = undefined
      pinned = false
    } else {
      popup = note.id
      pinned = true
    }
  }
  function close() {
    popup = undefined
    pinned = false
  }
  async function newNote() {
    menu = false
    const note = await notes.create()
    if (!note) return
    await notes.link(note.id, entryId)
    notes.openNote(note.id)
  }
  async function linkTo(note: Note) {
    menu = false
    await notes.link(note.id, entryId)
  }
  const shownNote = $derived(notes.get(popup))
</script>

{#if notes.scope && (linked.length || add)}
  <div class="links" class:hover-add={hoverAdd} class:only-add={hoverAdd && !linked.length}>
    {#each linked as note (note.id)}
      <span class="holder" role="presentation" onpointerenter={(e) => e.pointerType === 'mouse' && hover(note)} onpointerleave={(e) => e.pointerType === 'mouse' && hover(undefined)}>
        <button type="button" class="icon compact" aria-expanded={popup === note.id} title={noteTitle(note)} onclick={() => tap(note)}>🗒 <span class="title">{noteTitle(note)}</span></button>
        {#if popup === note.id && shownNote}
          <div class="popup" role="dialog" aria-label={noteTitle(shownNote)}>
            <p class="head"><strong>{noteTitle(shownNote)}</strong> <span class="muted">{shownNote.sessionDate}</span></p>
            {#if shownNote.text.trim()}<p class="text">{shownNote.text}</p>{/if}
            <p class="tools">
              <button type="button" class="quiet" onclick={() => { close(); notes.openNote(note.id) }}>{t('notes.open')}</button>
              <button type="button" class="quiet" onclick={() => { close(); notes.unlink(note.id, entryId) }}>{t('notes.unlink')}</button>
              {#if pinned}<button type="button" class="quiet" onclick={close}>✕</button>{/if}
            </p>
          </div>
        {/if}
      </span>
    {/each}
    {#if add}
      <span class="holder add-holder">
        <button type="button" class="add compact" aria-expanded={menu} title={t('notes.linkNote')} onclick={() => (menu = !menu)}>+ {t('notes.note')}</button>
        {#if menu}
          <div class="popup menu" role="menu">
            <button type="button" role="menuitem" onclick={newNote}>+ {t('notes.newLinked')}</button>
            {#each others.slice(0, 12) as note (note.id)}
              <button type="button" role="menuitem" onclick={() => linkTo(note)}>🗒 {noteTitle(note)}</button>
            {/each}
          </div>
        {/if}
      </span>
    {/if}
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
  .add[aria-expanded="true"] {
    opacity: 1;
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
