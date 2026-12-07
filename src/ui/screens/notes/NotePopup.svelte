<!--
  The note pop-up (step 8.5d, decided 2026-12-07, the user): 🗒+ on a card (a new note) or a tap on a
  linked 🗒 opens the note right where you clicked, like the dice pop-up, instead of sending you to the
  notes. Title, date, text and links (NoteEditor), saved as you type; "Open in notes" for the full list.
  Closes on ✕, Esc or a tap outside; a new note left empty is thrown away.
-->
<script lang="ts">
  import { tick } from 'svelte'
  import { noteTitle } from '../../../core/notes'
  import { t } from '../../../texts/texts'
  import { notes } from '../../notes.svelte'
  import NoteEditor from './NoteEditor.svelte'

  let panel: HTMLElement | undefined = $state()
  const popup = $derived(notes.popup)
  const note = $derived(notes.get(popup?.id))

  // Where it was opened, kept whole on the screen.
  $effect(() => {
    const at = popup
    if (!panel || !at) return
    const element = panel
    tick().then(() => {
      const { width, height } = element.getBoundingClientRect()
      const margin = 8
      element.style.left = `${Math.min(Math.max(at.x - width / 2, margin), Math.max(margin, window.innerWidth - width - margin))}px`
      element.style.top = `${Math.min(Math.max(at.y, margin), Math.max(margin, window.innerHeight - height - margin))}px`
    })
  })

  function close() {
    const was = notes.popup
    notes.popup = undefined
    // After the editor has saved what was typed: a new note left empty goes away.
    if (was?.fresh)
      setTimeout(() => {
        const left = notes.get(was.id)
        if (left && !left.title.trim() && !left.text.trim()) void notes.remove(was.id)
      }, 0)
  }
  function openInNotes() {
    const id = notes.popup?.id
    close()
    if (id) notes.openNote(id)
  }

  // A tap outside closes it (not the tap that opened it, nor one inside a dialog it opened, the finder).
  $effect(() => {
    if (!popup) return
    const opened = Date.now()
    const down = (event: PointerEvent) => {
      if (Date.now() - opened < 300 || !panel) return
      const target = event.target as Element
      if (panel.contains(target) || target.closest('dialog')) return
      close()
    }
    const key = (event: KeyboardEvent) => event.key === 'Escape' && !document.querySelector('dialog[open]') && close()
    window.addEventListener('pointerdown', down, true)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('pointerdown', down, true)
      window.removeEventListener('keydown', key)
    }
  })
  // The note gone (deleted, or the screen closed): no pop-up.
  $effect(() => {
    if (popup && !note && !notes.scope) notes.popup = undefined
  })
</script>

{#if popup && note}
  <div class="note-popup" bind:this={panel} role="dialog" aria-label={noteTitle(note)}>
    <div class="bar">
      <span class="what">🗒 {noteTitle(note)}</span>
      <button type="button" class="link" onclick={openInNotes}>{t('notes.openInNotes')}</button>
      <button type="button" class="close" aria-label={t('dice.close')} title={t('dice.close')} onclick={close}>✕</button>
    </div>
    {#key note.id}<NoteEditor {note} gm={notes.scope?.owner.type === 'gm'} rows={5} autofocus={popup.fresh} onremoved={() => (notes.popup = undefined)} />{/key}
  </div>
{/if}

<style>
  .note-popup {
    position: fixed;
    left: 50%;
    top: 20%;
    z-index: 60;
    width: min(26rem, calc(100vw - 16px));
    max-height: calc(100vh - 16px);
    overflow-y: auto;
    box-sizing: border-box;
    background: var(--color-card);
    border: 1px solid var(--color-accent);
    border-radius: var(--radius);
    box-shadow: 0 6px 20px rgb(0 0 0 / 0.4);
    padding: var(--space-2) var(--space-3) var(--space-3);
  }
  .bar {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    margin-bottom: var(--space-2);
  }
  .what {
    flex: 1;
    min-width: 0;
    font-weight: 700;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .link,
  .close {
    font: inherit;
    border: none;
    background: none;
    cursor: pointer;
    color: var(--color-muted);
    padding: 2px 4px;
  }
  .link {
    font-size: var(--font-size-small);
    text-decoration: underline;
  }
</style>
