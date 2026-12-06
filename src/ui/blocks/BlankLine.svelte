<!--
  A blank line (___) printed in a box or option, to write on. Saved when you leave the field.
  Framed like every other text field (FillInView).
-->
<script lang="ts">
  import { useSheet } from './sheetContext'

  let { reference, label }: { reference: string; label: string } = $props()
  const sheet = useSheet()
  const value = $derived(sheet.values[reference])
</script>

<input
  class="blank"
  type="text"
  aria-label={label}
  value={typeof value === 'string' ? value : ''}
  disabled={sheet.readonly}
  onchange={(event) => sheet.set(reference, event.currentTarget.value || undefined)}
/>

<style>
  .blank {
    font: inherit;
    border: 1px solid var(--color-line);
    border-radius: var(--radius-small);
    background: var(--color-card);
    min-width: 6rem;
    flex: 1;
    padding: 0 var(--space-1);
  }
  .blank:focus {
    outline: none;
    border-color: var(--color-accent);
  }
</style>
