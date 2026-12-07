<!--
  Session notes (step 6.7, INTERFACE.md A2c and B2, decided 2026-12-06, the user): dated notes, newest
  first; "+ New session note" starts today's. Each note: a title (the date until you give one), the
  session date, and plain text with line breaks; saved as you type. On the Story tab they are the
  player's own (never in the character file); on the campaign screen's Notes tab the GM's (never in a
  file for players), where a note can also be pinned to a board as a card.
-->
<script lang="ts">
  import { tick } from 'svelte'
  import { noteTitle } from '../../../core/notes'
  import type { Note } from '../../../core/model'
  import NoteEditor from './NoteEditor.svelte'
  import { t } from '../../../texts/texts'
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
        <NoteEditor {note} {gm} />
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
  .primary {
    font: inherit;
    padding: var(--space-2) var(--space-4);
    border-radius: var(--radius-small);
    border: 1px solid var(--color-accent);
    background: var(--color-accent);
    color: var(--color-on-accent);
    cursor: pointer;
  }
</style>
