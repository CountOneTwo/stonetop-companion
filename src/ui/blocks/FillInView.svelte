<!--
  A free text field from the book: name, look, notes. Saved as you type (after a short pause), when you
  leave the field, and when the screen or app closes (review 2026-12-09, finding 2).
  Every text field looks the same (decided 2026-12-06, corrected the same day): a framed box, as the
  introduction answers had first. A longer answer (multiline) is a box of three lines that can be
  made taller.
-->
<script lang="ts">
  import { saveWhileTyping } from '../pendingSaves'
  import { textIn, type FillInBlock } from '../../core/model'
  import { valueReference } from '../../core/sheet'
  import { bookLanguage } from '../../texts/language.svelte'
  import BookText from './BookText.svelte'
  import { useSheet } from './sheetContext'

  let { block, entryId, prefix = '' }: { block: FillInBlock; entryId: string; prefix?: string } = $props()
  const sheet = useSheet()
  const reference = $derived(valueReference(entryId, block.id, prefix))
  const value = $derived(sheet.values[reference])
  const text = $derived(typeof value === 'string' ? value : '')
  const name = $derived(textIn(block.label, bookLanguage()))

  function save(to: string) {
    sheet.set(reference, to.trim() ? to : undefined)
  }
</script>

<label class="fill-in" class:multiline={block.multiline}>
  <span class="label"><BookText text={block.label} /></span>
  {#if block.multiline}
    <textarea rows="3" aria-label={name} value={text} disabled={sheet.readonly} use:saveWhileTyping={save}></textarea>
  {:else}
    <input type="text" aria-label={name} value={text} disabled={sheet.readonly} use:saveWhileTyping={save} />
  {/if}
</label>

<style>
  .fill-in {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-2);
    margin: var(--space-2) 0;
  }
  .multiline {
    flex-direction: column;
    align-items: stretch;
  }
  .label {
    font-weight: 600;
  }
  input,
  textarea {
    flex: 1;
    min-width: 10rem;
    font: inherit;
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-card);
    padding: var(--space-1);
  }
  textarea {
    resize: vertical;
  }
  input:focus,
  textarea:focus {
    outline: none;
    border-color: var(--color-accent);
  }
</style>
