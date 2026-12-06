<!--
  A free text field from the book: name, look, notes. Saved when you leave the field.
  Every text field looks the same (decided 2026-12-06): the label, then an underlined line to write
  on, as for the Storm-marked line. A longer answer (multiline) wraps onto more lines as you write.
-->
<script lang="ts">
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

  /** A multiline field grows with its text (where the browser can't do it with CSS alone). */
  function grow(area: HTMLTextAreaElement) {
    area.style.height = 'auto'
    area.style.height = `${area.scrollHeight}px`
  }
  function save(to: string) {
    sheet.set(reference, to.trim() ? to : undefined)
  }
</script>

<label class="fill-in" class:multiline={block.multiline}>
  <span class="label"><BookText text={block.label} /></span>
  {#if block.multiline}
    <textarea rows="1" aria-label={name} value={text} disabled={sheet.readonly} {@attach grow} oninput={(event) => grow(event.currentTarget)} onchange={(event) => save(event.currentTarget.value)}></textarea>
  {:else}
    <input type="text" aria-label={name} value={text} disabled={sheet.readonly} onchange={(event) => save(event.currentTarget.value)} />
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
    gap: 0;
  }
  .label {
    font-weight: 600;
  }
  input,
  textarea {
    flex: 1;
    min-width: 10rem;
    font: inherit;
    border: none;
    border-bottom: 1px solid var(--color-muted);
    background: transparent;
    padding: var(--space-1);
  }
  textarea {
    resize: none;
    overflow: hidden;
    line-height: inherit;
  }
  input:focus,
  textarea:focus {
    outline: none;
    border-color: var(--color-accent);
  }
</style>
